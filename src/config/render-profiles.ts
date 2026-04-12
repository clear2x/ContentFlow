// Render profiles: pre-defined resolution + format + quality combinations.
// Each profile encapsulates width, height, codec, CRF, audio settings, and output format.

import { z } from "zod";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Supported output container formats */
export type OutputFormat = "mp4" | "webm" | "gif";

/** A complete render profile that specifies all parameters for rendering */
export interface RenderProfile {
  /** Machine-readable profile name (e.g. "1080p-landscape") */
  name: string;
  /** Human-readable display name (e.g. "1080p Landscape (16:9)") */
  displayName: string;
  /** Composition width in pixels */
  width: number;
  /** Composition height in pixels */
  height: number;
  /** Frames per second */
  fps: number;
  /** Video codec */
  codec: "h264" | "h265" | "vp8" | "vp9";
  /** Constant Rate Factor (quality, lower = better) */
  crf: number;
  /** Audio codec */
  audioCodec: "aac" | "mp3" | "wav";
  /** Audio bitrate (e.g. "320k") */
  audioBitrate: string;
  /** Output container format */
  format: OutputFormat;
}

// ---------------------------------------------------------------------------
// Zod Schema
// ---------------------------------------------------------------------------

export const RenderProfileSchema = z.object({
  name: z.string().min(1),
  displayName: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  fps: z.number().int().positive(),
  codec: z.enum(["h264", "h265", "vp8", "vp9"]),
  crf: z.number().int().min(0).max(51),
  audioCodec: z.enum(["aac", "mp3", "wav"]),
  audioBitrate: z.string().min(1),
  format: z.enum(["mp4", "webm", "gif"]),
});

// ---------------------------------------------------------------------------
// Preset Profiles
// ---------------------------------------------------------------------------

export const RENDER_PROFILES: Record<string, RenderProfile> = {
  "1080p-landscape": {
    name: "1080p-landscape",
    displayName: "1080p Landscape (16:9)",
    width: 1920,
    height: 1080,
    fps: 30,
    codec: "h264",
    crf: 18,
    audioCodec: "aac",
    audioBitrate: "320k",
    format: "mp4",
  },
  "1080p-portrait": {
    name: "1080p-portrait",
    displayName: "1080p Portrait (9:16)",
    width: 1080,
    height: 1920,
    fps: 30,
    codec: "h264",
    crf: 18,
    audioCodec: "aac",
    audioBitrate: "320k",
    format: "mp4",
  },
  "4k-landscape": {
    name: "4k-landscape",
    displayName: "4K Landscape (16:9)",
    width: 3840,
    height: 2160,
    fps: 30,
    codec: "h264",
    crf: 18,
    audioCodec: "aac",
    audioBitrate: "320k",
    format: "mp4",
  },
  "webm-1080p": {
    name: "webm-1080p",
    displayName: "1080p WebM (VP9)",
    width: 1920,
    height: 1080,
    fps: 30,
    codec: "vp9",
    crf: 28,
    audioCodec: "aac",
    audioBitrate: "320k",
    format: "webm",
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Look up a render profile by name.
 *
 * Throws a descriptive error listing all available profile names
 * if the requested profile is not found.
 */
export function getProfile(name: string): RenderProfile {
  const profile = RENDER_PROFILES[name];
  if (!profile) {
    const available = Object.keys(RENDER_PROFILES).join(", ");
    throw new Error(
      `Unknown render profile "${name}". Available profiles: ${available}`,
    );
  }
  return profile;
}

/**
 * List all available profiles with name and displayName.
 * Useful for CLI help output.
 */
export function listProfiles(): Array<{ name: string; displayName: string }> {
  return Object.values(RENDER_PROFILES).map((p) => ({
    name: p.name,
    displayName: p.displayName,
  }));
}
