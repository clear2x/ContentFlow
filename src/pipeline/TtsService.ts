import type { TTSConfig } from "../config";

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
}

/**
 * Re-export TTSConfig for consumer convenience.
 */
export type TtsBackendConfig = TTSConfig;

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
    // Config is used by synthesize() and healthCheck() implementations (Task 1)
    void this.config;
  }

  /**
   * Synthesize text to speech and write the result as a WAV file.
   *
   * @param text - The text to synthesize
   * @param options - Optional synthesis parameters (voice, speed, outputPath)
   * @returns Promise resolving to TtsResult with audio path and duration
   * @throws Error if backend is unsupported or server is unreachable
   */
  async synthesize(_text: string, _options?: TtsOptions): Promise<TtsResult> {
    // Placeholder implementation — full logic in Task 1
    throw new Error("Not implemented");
  }

  /**
   * Check if the configured TTS backend is healthy and reachable.
   *
   * @returns Promise resolving to true if the server responds
   */
  async healthCheck(): Promise<boolean> {
    throw new Error("Not implemented");
  }
}
