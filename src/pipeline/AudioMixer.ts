import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/**
 * Configuration for audio ducking (BGM volume reduction during speech).
 */
export interface DuckingConfig {
  /** Sidechain compression threshold (e.g. "-20dB") */
  threshold: string;
  /** Compression ratio */
  ratio: number;
  /** Attack time in milliseconds */
  attack: number;
  /** Release time in milliseconds */
  release: number;
  /** BGM base volume (0-1) */
  bgmVolume: number;
}

/**
 * Configuration for a mix operation.
 */
export interface MixConfig {
  /** Path to the primary voiceover WAV file */
  voiceoverPath: string;
  /** Optional path to background music file */
  bgmPath?: string;
  /** Optional paths to sound effect files */
  sfxPaths?: string[];
  /** Output path for the mixed WAV file */
  outputPath: string;
  /** Optional ducking configuration overrides */
  ducking?: Partial<DuckingConfig>;
  /** Fade-in duration in seconds (0 = no fade, default 0.3) */
  fadeInDuration?: number;
  /** Fade-out duration in seconds (0 = no fade, default 0.3) */
  fadeOutDuration?: number;
}

/**
 * Result of a mix operation.
 */
export interface MixResult {
  /** Path to the output mixed WAV file */
  outputPath: string;
  /** Duration of the mixed audio in seconds */
  durationSeconds: number;
}

const DEFAULT_DUCKING: DuckingConfig = {
  threshold: "-20dB",
  ratio: 4,
  attack: 200,
  release: 500,
  bgmVolume: 0.3,
};

/**
 * FFmpeg-based audio mixer that combines voiceover, background music,
 * and sound effects into a single mixed WAV file with automatic ducking.
 *
 * Uses child_process.execFile (not exec) to avoid shell injection.
 * Output is always 48kHz stereo WAV.
 */
export class AudioMixer {
  private readonly ffmpegPath: string;

  constructor(options?: { ffmpegPath?: string }) {
    this.ffmpegPath = options?.ffmpegPath ?? "ffmpeg";
  }

  /**
   * Mix voiceover with optional BGM and SFX into a single WAV file.
   *
   * @param config - Mix configuration
   * @returns MixResult with output path and duration
   * @throws Error if inputs are missing, path traversal detected, or FFmpeg fails
   */
  async mix(config: MixConfig): Promise<MixResult> {
    // Validate inputs
    if (!fs.existsSync(config.voiceoverPath)) {
      throw new Error(`Voiceover file not found: ${config.voiceoverPath}`);
    }

    if (config.outputPath.includes("..")) {
      throw new Error(
        "Path traversal detected in outputPath. Output paths must not contain '..' sequences.",
      );
    }

    if (config.bgmPath && !fs.existsSync(config.bgmPath)) {
      throw new Error(`BGM file not found: ${config.bgmPath}`);
    }

    for (const sfxPath of config.sfxPaths ?? []) {
      if (!fs.existsSync(sfxPath)) {
        throw new Error(`SFX file not found: ${sfxPath}`);
      }
    }

    const duck = { ...DEFAULT_DUCKING, ...config.ducking };
    const inputs: string[] = [config.voiceoverPath];
    const filterParts: string[] = [];
    let currentLabel = "0:a";

    if (config.bgmPath) {
      inputs.push(config.bgmPath);

      // [1:a]volume=bgmVolume[bgm]
      filterParts.push(`[1:a]volume=${duck.bgmVolume}[bgm]`);

      // [0:a][bgm]sidechaincompress=threshold:ratio:attack:release[mixed]
      filterParts.push(
        `[0:a][bgm]sidechaincompress=threshold=${duck.threshold}:ratio=${duck.ratio}:attack=${duck.attack}:release=${duck.release}[mixed]`,
      );

      currentLabel = "mixed";
    }

    if (config.sfxPaths && config.sfxPaths.length > 0) {
      for (const sfxPath of config.sfxPaths) {
        inputs.push(sfxPath);
      }

      const bgmOffset = config.bgmPath ? 1 : 0;
      const sfxLabels = config.sfxPaths
        .map((_, i) => `[${1 + bgmOffset + i}:a]`)
        .join("");

      const totalInputs = (config.bgmPath ? 2 : 1) + config.sfxPaths.length;

      filterParts.push(
        `[${currentLabel}]${sfxLabels}amix=inputs=${totalInputs}:duration=first[out]`,
      );

      currentLabel = "out";
    }

    // Apply fade-in/fade-out transitions
    const fadeIn = config.fadeInDuration ?? 0.3;
    const fadeOut = config.fadeOutDuration ?? 0.3;

    if (fadeIn > 0) {
      filterParts.push(`[${currentLabel}]afade=t=in:st=0:d=${fadeIn}[faded_in]`);
      currentLabel = "faded_in";
    }

    if (fadeOut > 0) {
      const voiceDuration = this.estimateWavDuration(config.voiceoverPath);
      const fadeOutStart = Math.max(0, voiceDuration - fadeOut);
      filterParts.push(`[${currentLabel}]afade=t=out:st=${fadeOutStart}:d=${fadeOut}[faded_out]`);
      currentLabel = "faded_out";
    }

    // Build FFmpeg command arguments
    const args: string[] = [];
    for (const input of inputs) {
      args.push("-i", input);
    }

    if (filterParts.length > 0) {
      args.push("-filter_complex", filterParts.join("; "));
    }

    args.push("-map", `[${currentLabel}]`);
    args.push("-ar", "48000", "-ac", "2", "-y", config.outputPath);

    // Ensure output directory exists
    fs.mkdirSync(path.dirname(config.outputPath), { recursive: true });

    // Execute FFmpeg
    await new Promise<void>((resolve, reject) => {
      execFile(
        this.ffmpegPath,
        args,
        { maxBuffer: 10 * 1024 * 1024 },
        (error) => {
          if (error) {
            reject(new Error(`FFmpeg failed: ${error.message}`));
          } else {
            resolve();
          }
        },
      );
    });

    // Calculate duration from WAV header
    const durationSeconds = this.estimateWavDuration(config.outputPath);

    return { outputPath: config.outputPath, durationSeconds };
  }

  /**
   * Estimate WAV duration by parsing the RIFF header.
   * Works for standard PCM WAV files.
   */
  private estimateWavDuration(filePath: string): number {
    const buf = fs.readFileSync(filePath);
    if (buf.length < 44) return 0;

    const sampleRate = buf.readUInt32LE(24);
    const channels = buf.readUInt16LE(22);
    const bitsPerSample = buf.readUInt16LE(34);
    const bytesPerSample = bitsPerSample / 8;

    if (sampleRate === 0 || channels === 0 || bytesPerSample === 0) return 0;

    // Search for "data" chunk — FFmpeg may insert LIST/metadata chunks
    // between fmt and data, so data is not always at offset 40
    let offset = 12; // skip RIFF header
    while (offset < buf.length - 8) {
      const chunkId = buf.toString("ascii", offset, offset + 4);
      const chunkSize = buf.readUInt32LE(offset + 4);
      if (chunkId === "data") {
        return chunkSize / (sampleRate * channels * bytesPerSample);
      }
      // Move to next chunk (chunks are word-aligned)
      offset += 8 + chunkSize;
      if (offset % 2 !== 0) offset++;
    }

    return 0;
  }
}
