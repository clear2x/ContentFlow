import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { TTSConfig } from "../config";

const execFileAsync = promisify(execFile);

/**
 * Result of a TTS synthesis operation.
 */
export interface TtsResult {
  /** File system path to the generated WAV audio file */
  audioPath: string;
  /** Duration of the generated audio in seconds */
  durationSeconds: number;
}

/**
 * Options for a single TTS synthesis call.
 */
export interface TtsOptions {
  /** Voice ID to use for synthesis (overrides config default) */
  voice?: string;
  /** Speech speed multiplier (1.0 = normal) */
  speed?: number;
  /** Output file path for the WAV file (auto-generated if omitted) */
  outputPath?: string;
  /** Voice design description for VoxCPM2 (e.g. "warm female voice") */
  control?: string;
}

/**
 * Re-export TTSConfig for consumer convenience.
 */
export type TtsBackendConfig = TTSConfig;

/**
 * WAV RIFF header parser for extracting duration without external dependencies.
 */
function parseWavDuration(
  buffer: ArrayBuffer,
  fallbackSampleRate: number,
): number {
  const view = new DataView(buffer);

  // Validate RIFF header
  const riff = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  );
  if (riff !== "RIFF") {
    throw new Error("Invalid WAV file: missing RIFF header");
  }

  // Find the "fmt " sub-chunk to extract audio format info
  const fmtSignature = "fmt ";
  let offset = 12; // Skip RIFF header (12 bytes)

  while (offset < buffer.byteLength - 8) {
    const chunkId = String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3),
    );
    const chunkSize = view.getUint32(offset + 4, true);

    if (chunkId === fmtSignature) {
      const audioFormat = view.getUint16(offset + 8, true);
      const channels = view.getUint16(offset + 10, true);
      const sampleRate = view.getUint32(offset + 12, true);
      const bitsPerSample = view.getUint16(offset + 22, true);

      if (audioFormat !== 1) {
        // Not PCM — use fallback calculation
        break;
      }

      // Find the "data" chunk to get the actual data size
      let dataOffset = offset + 8 + chunkSize;
      while (dataOffset < buffer.byteLength - 8) {
        const dataChunkId = String.fromCharCode(
          view.getUint8(dataOffset),
          view.getUint8(dataOffset + 1),
          view.getUint8(dataOffset + 2),
          view.getUint8(dataOffset + 3),
        );
        const dataChunkSize = view.getUint32(dataOffset + 4, true);

        if (dataChunkId === "data") {
          const bytesPerSample = bitsPerSample / 8;
          const totalSamples = dataChunkSize / (channels * bytesPerSample);
          return totalSamples / sampleRate;
        }

        dataOffset += 8 + dataChunkSize;
      }

      break;
    }

    offset += 8 + chunkSize;
  }

  // Fallback: estimate duration from total buffer size
  return buffer.byteLength / (fallbackSampleRate * 2);
}

/**
 * Validate that an output path does not contain path traversal sequences.
 */
function validateOutputPath(outputPath: string): void {
  if (outputPath.includes("..")) {
    throw new Error(
      `Path traversal detected in output path: "${outputPath}". ` +
        "Output paths must not contain '..' sequences.",
    );
  }
}

/**
 * TTS service abstraction layer with pluggable backend support.
 *
 * Currently supports Kokoro FastAPI backend. Ollama and Edge backends
 * are defined in the type union but throw errors when used, since
 * Ollama has no TTS audio API (GitHub #11021) and Edge is online-only.
 */
export class TtsService {
  private readonly config: TTSConfig;

  constructor(config: TTSConfig) {
    this.config = config;
  }

  /**
   * Synthesize text to speech and write the result as a WAV file.
   *
   * @param text - The text to synthesize
   * @param options - Optional synthesis parameters (voice, speed, outputPath)
   * @returns Promise resolving to TtsResult with audio path and duration
   * @throws Error if backend is unsupported, server is unreachable, or path is invalid
   */
  async synthesize(text: string, options?: TtsOptions): Promise<TtsResult> {
    if (this.config.backend === "ollama") {
      throw new Error(
        "Ollama does not support TTS audio output (GitHub issue #11021). " +
          "Set tts.backend to 'kokoro' in your configuration.",
      );
    }

    if (this.config.backend === "edge") {
      return this.synthesizeEdge(text, options);
    }

    if (this.config.backend === "voxcpm") {
      return this.synthesizeVoxCPM(text, options);
    }

    const outputPath =
      options?.outputPath ?? `projects/${Date.now()}_voiceover.wav`;

    validateOutputPath(outputPath);

    // Ensure parent directory exists
    const parentDir = path.dirname(outputPath);
    fs.mkdirSync(parentDir, { recursive: true });

    // Build request
    const url = `${this.config.kokoroBaseUrl}/tts`;
    const body = JSON.stringify({
      text,
      voice: options?.voice ?? this.config.voice,
      speed: options?.speed ?? 1.0,
    });

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown network error";
      throw new Error(
        `TTS service unavailable at ${this.config.kokoroBaseUrl}: ${message}`,
      );
    }

    if (!response.ok) {
      throw new Error(
        `TTS synthesis failed: server returned ${response.status} ${response.statusText}`,
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Write WAV to disk
    fs.writeFileSync(outputPath, buffer);

    // Calculate duration from WAV header
    const durationSeconds = parseWavDuration(
      arrayBuffer,
      this.config.sampleRate,
    );

    return { audioPath: outputPath, durationSeconds };
  }

  /**
   * Synthesize using Edge TTS (Microsoft online neural voices).
   * Produces broadcast-quality standard Mandarin Chinese.
   */
  private async synthesizeEdge(
    text: string,
    options?: TtsOptions,
  ): Promise<TtsResult> {
    const outputPath =
      options?.outputPath ?? `projects/${Date.now()}_voiceover.wav`;

    validateOutputPath(outputPath);

    const parentDir = path.dirname(outputPath);
    fs.mkdirSync(parentDir, { recursive: true });

    // Edge TTS outputs mp3, then we convert to WAV via ffmpeg
    const mp3Path = outputPath.replace(/\.wav$/, ".mp3");
    const voice = options?.voice ?? this.config.voice;

    await execFileAsync("python3", [
      "-m", "edge_tts",
      "--text", text,
      "--voice", voice,
      "--write-media", mp3Path,
    ], { timeout: 60_000 });

    // Convert mp3 to wav using ffmpeg
    await execFileAsync("ffmpeg", [
      "-y", "-i", mp3Path,
      "-ar", String(this.config.sampleRate),
      "-ac", "1",
      "-acodec", "pcm_s16le",
      outputPath,
    ], { timeout: 30_000 });

    // Clean up mp3
    try { fs.unlinkSync(mp3Path); } catch { /* ignore */ }

    // Parse WAV duration
    const buffer = fs.readFileSync(outputPath);
    const durationSeconds = parseWavDuration(
      buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
      this.config.sampleRate,
    );

    return { audioPath: outputPath, durationSeconds };
  }

  /**
   * Synthesize using VoxCPM2 local CLI (Voice Design mode).
   * Uses text description to design voice characteristics.
   * Supports 30 languages with 48kHz output. Runs on Apple Silicon (CPU/MPS).
   */
  private async synthesizeVoxCPM(
    text: string,
    options?: TtsOptions,
  ): Promise<TtsResult> {
    const outputPath =
      options?.outputPath ?? `projects/${Date.now()}_voiceover.wav`;

    validateOutputPath(outputPath);

    const parentDir = path.dirname(outputPath);
    fs.mkdirSync(parentDir, { recursive: true });

    const args = [
      "design",
      "--text", text,
      "--output", outputPath,
      "--device", this.config.voxcpmDevice ?? "auto",
    ];

    // Voice design control description
    const control = options?.control ?? options?.voice;
    if (control) {
      args.push("--control", control);
    }

    // Inference parameters
    const steps = this.config.voxcpmInferenceSteps ?? 10;
    if (steps !== 10) {
      args.push("--inference-timesteps", String(steps));
    }

    const cfgValue = this.config.voxcpmCfgValue ?? 2.0;
    if (cfgValue !== 2.0) {
      args.push("--cfg-value", String(cfgValue));
    }

    try {
      await execFileAsync("voxcpm", args, { timeout: 120_000 });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      if (message.includes("ENOENT") || message.includes("not found")) {
        throw new Error(
          "VoxCPM2 CLI not found. Install with: pip install voxcpm",
        );
      }
      throw new Error(`VoxCPM2 synthesis failed: ${message}`);
    }

    // Parse WAV duration
    const buffer = fs.readFileSync(outputPath);
    const durationSeconds = parseWavDuration(
      buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
      this.config.sampleRate,
    );

    return { audioPath: outputPath, durationSeconds };
  }

  /**
   * Check if the configured TTS backend is healthy and reachable.
   *
   * @returns Promise resolving to true if the server responds with OK
   */
  async healthCheck(): Promise<boolean> {
    if (this.config.backend === "voxcpm") {
      try {
        await execFileAsync("voxcpm", ["--version"], { timeout: 10_000 });
        return true;
      } catch {
        return false;
      }
    }

    if (this.config.backend !== "kokoro") {
      return false;
    }

    try {
      const response = await fetch(`${this.config.kokoroBaseUrl}/health`);
      return response.ok;
    } catch {
      return false;
    }
  }
}
