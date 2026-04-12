import {
  installWhisperCpp,
  downloadWhisperModel,
  transcribe,
} from "@remotion/install-whisper-cpp";
import path from "node:path";
import fs from "node:fs";

/**
 * A single word with frame-level timing, compatible with SubtitleOverlay.
 */
export interface WordTimestamp {
  text: string;
  startFrame: number;
  endFrame: number;
}

/**
 * Options for transcription.
 */
export interface TranscribeOptions {
  /** Frames per second for timestamp conversion (default 30) */
  fps?: number;
  /** Language hint for Whisper (default "zh" for Chinese) */
  language?: string;
}

/** Default Whisper.cpp version to install */
const WHISPER_CPP_VERSION = "1.7.6";

/**
 * Whisper.cpp transcription wrapper that extracts word-level timestamps
 * and converts them to frame numbers for Remotion subtitle sync.
 *
 * Output format matches SubtitleOverlay's SubtitleWord interface:
 * { text: string, startFrame: number, endFrame: number }
 */
export class WhisperTranscriber {
  private modelDir: string;
  private modelName: string;
  private installed = false;

  constructor(options?: { modelDir?: string; modelName?: string }) {
    this.modelDir = options?.modelDir ?? path.join(process.cwd(), ".whisper");
    this.modelName = options?.modelName ?? "base";
  }

  /**
   * Ensure Whisper binary and model are installed (idempotent).
   */
  private async ensureInstalled(): Promise<void> {
    if (this.installed) return;

    if (!fs.existsSync(this.modelDir)) {
      fs.mkdirSync(this.modelDir, { recursive: true });
    }

    await installWhisperCpp({
      version: WHISPER_CPP_VERSION,
      to: this.modelDir,
    });
    await downloadWhisperModel({
      model: this.modelName as "base",
      folder: this.modelDir,
    });
    this.installed = true;
  }

  /**
   * Transcribe an audio file and return word-level timestamps as frame numbers.
   *
   * @param audioPath - Path to the audio file (WAV/MP3)
   * @param options - Transcription options (fps, language)
   * @returns Array of WordTimestamp with frame numbers
   * @throws Error if path contains traversal sequences or Whisper fails
   */
  async transcribe(
    audioPath: string,
    options?: TranscribeOptions,
  ): Promise<WordTimestamp[]> {
    if (audioPath.includes("..")) {
      throw new Error(
        "Path traversal detected in audioPath. Audio paths must not contain '..' sequences.",
      );
    }

    await this.ensureInstalled();

    const fps = options?.fps ?? 30;
    const absoluteAudioPath = path.resolve(audioPath);

    const result = await transcribe({
      inputPath: absoluteAudioPath,
      whisperPath: this.modelDir,
      whisperCppVersion: WHISPER_CPP_VERSION,
      model: this.modelName as "base",
      modelFolder: this.modelDir,
      tokenLevelTimestamps: true,
      language: (options?.language ?? "zh") as "zh",
      printOutput: false,
    });

    // result.transcription is TranscriptionItemWithTimestamp[]
    // Each item has tokens[] with WordLevelToken { text, timestamps: { from, to } }
    const items = result.transcription as Array<{
      text: string;
      tokens: Array<{
        text: string;
        timestamps: { from: string; to: string };
      }>;
    }>;

    return items
      .flatMap((item) => item.tokens ?? [])
      .filter((token) => token.text.trim().length > 0)
      .map((token) => ({
        text: token.text.trim(),
        startFrame: Math.round(parseFloat(token.timestamps.from) * fps),
        endFrame: Math.round(parseFloat(token.timestamps.to) * fps),
      }));
  }
}
