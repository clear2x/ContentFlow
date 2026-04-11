// CreatorOS Project Configuration
// Centralized config for pipeline stages, rendering, and output settings

export interface RenderConfig {
  width: number;
  height: number;
  fps: number;
  codec: 'h264' | 'h265' | 'vp8' | 'vp9';
  crf: number;
  audioCodec: 'aac' | 'mp3' | 'wav';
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

export interface TTSConfig {
  /** TTS backend: 'ollama' for local, 'edge' for cloud fallback */
  backend: 'ollama' | 'edge';
  /** Ollama API base URL */
  ollamaBaseUrl: string;
  /** TTS model name for Ollama */
  model: string;
  /** Default voice ID */
  voice: string;
}

export interface ProjectConfig {
  project: {
    name: string;
    version: string;
  };
  render: RenderConfig;
  pipeline: PipelineConfig;
  tts: TTSConfig;
}

export const defaultConfig: ProjectConfig = {
  project: {
    name: 'CreatorOS',
    version: '1.0.0',
  },
  render: {
    width: 1920,
    height: 1080,
    fps: 30,
    codec: 'h264',
    crf: 18,
    audioCodec: 'aac',
    audioBitrate: '320k',
  },
  pipeline: {
    outputDir: 'projects',
    audioDir: 'public/assets/audio',
    videoDir: 'output',
  },
  tts: {
    backend: 'ollama',
    ollamaBaseUrl: 'http://localhost:11434',
    model: 'kokoro',
    voice: 'default',
  },
};
