import { z } from "zod";
import fs from "node:fs";

// --- Zod Schemas ---

export const SceneConfigSchema = z
  .object({
    id: z.string().min(1),
    audioPath: z.string().nullable(),
    /** Pre-computed audio duration in seconds (from AudioMixer). Used when available to avoid redundant file reads. */
    durationSeconds: z.number().optional(),
    minDuration: z.number().min(0.5),
    maxDuration: z.number().min(0.5),
  })
  .refine((config) => config.minDuration <= config.maxDuration, {
    message: "minDuration must be less than or equal to maxDuration",
    path: ["minDuration"],
  })
  .refine(
    (config) => config.audioPath === null || !config.audioPath.includes(".."),
    {
      message: 'audioPath must not contain path traversal sequences ("..")',
      path: ["audioPath"],
    },
  );

export const SceneAllocationSchema = z.object({
  id: z.string(),
  durationInFrames: z.number().int().positive(),
  audioDurationSeconds: z.number().nullable(),
});

export const FrameAllocationResultSchema = z.object({
  scenes: z.array(SceneAllocationSchema),
  totalFrames: z.number().int().positive(),
  totalDurationSeconds: z.number().positive(),
});

// --- Type exports ---

export type SceneConfig = z.infer<typeof SceneConfigSchema>;
export type SceneAllocation = z.infer<typeof SceneAllocationSchema>;
export type FrameAllocationResult = z.infer<typeof FrameAllocationResultSchema>;

// --- TimelineBuilder ---

export class TimelineBuilder {
  /**
   * Build frame allocations for a list of scene configs.
   *
   * Uses pre-computed durationSeconds when available (from AudioMixer),
   * otherwise reads WAV headers directly. Clamps to min/max bounds
   * and converts to frame counts using Math.ceil().
   * Falls back to minDuration when audio is null or unreadable.
   *
   * @param configs - Validated scene configurations
   * @param fps - Frames per second (e.g. 30)
   * @param transitionDurationInFrames - Duration of each transition in frames (default 0)
   * @returns Frame allocation result with per-scene frame counts and totals
   */
  static async build(
    configs: SceneConfig[],
    fps: number,
    transitionDurationInFrames: number = 0,
  ): Promise<FrameAllocationResult> {
    // Step 1: Validate input configs
    const validatedConfigs = z.array(SceneConfigSchema).parse(configs);

    // Step 2: Read audio durations for each scene (immutable — never mutate input)
    const scenesWithAudio = await Promise.all(
      validatedConfigs.map(async (config) => {
        if (config.audioPath === null) {
          return { ...config, audioSeconds: null as number | null };
        }

        // Use pre-computed duration when available (from AudioMixer output)
        if (config.durationSeconds !== undefined && config.durationSeconds > 0) {
          return { ...config, audioSeconds: config.durationSeconds };
        }

        try {
          const seconds = readWavDuration(config.audioPath);
          return { ...config, audioSeconds: seconds };
        } catch {
          // Fallback to minDuration when audio file is unreadable (T-02-02)
          return { ...config, audioSeconds: null as number | null };
        }
      }),
    );

    // Step 3: Clamp to min/max, fallback to minDuration when no audio
    const clamped = scenesWithAudio.map((item) => {
      const effectiveSeconds = Math.max(
        item.minDuration,
        Math.min(item.maxDuration, item.audioSeconds ?? item.minDuration),
      );
      return { ...item, effectiveSeconds };
    });

    // Step 4: Convert to frames (ceiling to prevent audio truncation)
    const scenes: SceneAllocation[] = clamped.map((item) => ({
      id: item.id,
      durationInFrames: Math.ceil(item.effectiveSeconds * fps),
      audioDurationSeconds: item.audioSeconds,
    }));

    // Step 5: Calculate totalFrames with transition overlap subtraction
    const rawTotalFrames = scenes.reduce(
      (sum, s) => sum + s.durationInFrames,
      0,
    );
    const transitionOverlap =
      scenes.length > 1 ? (scenes.length - 1) * transitionDurationInFrames : 0;
    const totalFrames = Math.max(1, rawTotalFrames - transitionOverlap);

    // Step 6: Validate and return
    return FrameAllocationResultSchema.parse({
      scenes,
      totalFrames,
      totalDurationSeconds: totalFrames / fps,
    });
  }
}

/**
 * Read WAV duration by parsing RIFF/WAVE headers.
 * Searches for the "data" chunk to handle files with metadata chunks.
 * Works in Node.js (unlike @remotion/media-utils which is browser-only).
 */
function readWavDuration(filePath: string): number {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 44) return 0;

  const sampleRate = buf.readUInt32LE(24);
  const channels = buf.readUInt16LE(22);
  const bitsPerSample = buf.readUInt16LE(34);
  const bytesPerSample = bitsPerSample / 8;

  if (sampleRate === 0 || channels === 0 || bytesPerSample === 0) return 0;

  // Search for "data" chunk — FFmpeg may insert LIST/metadata chunks
  let offset = 12;
  while (offset < buf.length - 8) {
    const chunkId = buf.toString("ascii", offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === "data") {
      return chunkSize / (sampleRate * channels * bytesPerSample);
    }
    offset += 8 + chunkSize;
    if (offset % 2 !== 0) offset++;
  }

  return 0;
}
