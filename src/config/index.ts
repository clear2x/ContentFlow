// CreatorOS Project Configuration
// Centralized config for pipeline stages, rendering, and output settings

export interface RenderConfig {
  width: number;
  height: number;
  fps: number;
  codec: "h264" | "h265" | "vp8" | "vp9";
  crf: number;
  audioCodec: "aac" | "mp3" | "wav";
  audioBitrate: string;
}

export interface PipelineConfig {
  /** Directory for generated project artifacts (relative to project root) */
  outputDir: string;
  /** Directory for audio files */
  audioDir: string;
  /** Directory for rendered videos */
  videoDir: string;
}

export interface LLMConfig {
  /** Ollama API base URL */
  baseUrl: string;
  /** LLM model name (e.g. "qwen3:30b") */
  model: string;
  /** Default temperature for generation (0.0 - 2.0) */
  temperature: number;
  /** Maximum number of retries on validation failure */
  maxRetries: number;
}

export interface TTSConfig {
  /** TTS backend: 'edge' for Microsoft Edge TTS, 'kokoro' for local FastAPI, 'voxcpm' for VoxCPM2 local CLI */
  backend: "kokoro" | "ollama" | "edge" | "voxcpm";
  /** Ollama API base URL (kept for backward compatibility) */
  ollamaBaseUrl: string;
  /** Kokoro FastAPI server base URL */
  kokoroBaseUrl: string;
  /** TTS model name */
  model: string;
  /** Default voice ID (Edge TTS voice name or voice design description for VoxCPM) */
  voice: string;
  /** Audio sample rate for output WAV files */
  sampleRate: number;
  /** VoxCPM2 device: 'auto' | 'cpu' | 'mps' | 'cuda' */
  voxcpmDevice?: string;
  /** VoxCPM2 diffusion inference steps (4-30, higher = better quality, slower) */
  voxcpmInferenceSteps?: number;
  /** VoxCPM2 classifier-free guidance scale (1.0-3.0) */
  voxcpmCfgValue?: number;
}

export interface ProjectConfig {
  project: {
    name: string;
    version: string;
  };
  render: RenderConfig;
  pipeline: PipelineConfig;
  tts: TTSConfig;
  llm: LLMConfig;
}

export const defaultConfig: ProjectConfig = {
  project: {
    name: "CreatorOS",
    version: "1.0.0",
  },
  render: {
    width: 1920,
    height: 1080,
    fps: 30,
    codec: "h264",
    crf: 18,
    audioCodec: "aac",
    audioBitrate: "320k",
  },
  pipeline: {
    outputDir: "projects",
    audioDir: "public/assets/audio",
    videoDir: "output",
  },
  tts: {
    backend: "voxcpm",
    ollamaBaseUrl: "http://localhost:11434",
    kokoroBaseUrl: "http://localhost:8000",
    model: "voxcpm",
    voice: "deep mature male voice, magnetic and resonant, authoritative yet warm, like a knowledgeable professor",
    sampleRate: 48000,
    voxcpmDevice: "auto",
    voxcpmInferenceSteps: 10,
    voxcpmCfgValue: 2.0,
  },
  llm: {
    baseUrl: "http://127.0.0.1:11434",
    model: "qwen3:30b",
    temperature: 0.3,
    maxRetries: 1,
  },
};
