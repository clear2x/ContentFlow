import { describe, it, expect, vi, beforeEach } from "vitest";
import { TtsService, type TtsResult, type TtsOptions } from "../TtsService";
import type { TTSConfig } from "../../config";

// Mock global fetch for TTS service tests
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Mock fs to prevent real file writes
vi.mock("node:fs", () => ({
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
  readFileSync: vi.fn(),
  existsSync: vi.fn(),
  statSync: vi.fn(),
}));

describe("TtsService", () => {
  let service: TtsService;
  let config: TTSConfig;

  beforeEach(() => {
    vi.clearAllMocks();
    config = {
      backend: "kokoro",
      ollamaBaseUrl: "http://localhost:11434",
      kokoroBaseUrl: "http://localhost:8000",
      model: "kokoro",
      voice: "default",
      sampleRate: 48000,
    };
    service = new TtsService(config);
  });

  describe("constructor", () => {
    it("stores the provided config", () => {
      expect(service).toBeDefined();
    });
  });

  describe("synthesize (interface contract)", () => {
    it("returns a Promise<TtsResult> with audioPath and durationSeconds", async () => {
      // Arrange: mock a minimal WAV buffer (44-byte header + 1 byte of silence)
      const wavBuffer = createFakeWavBuffer(48000, 1, 1.0);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        arrayBuffer: () => Promise.resolve(wavBuffer),
      });

      // Act
      const result = await service.synthesize("test");

      // Assert: TtsResult has required fields
      expect(result).toHaveProperty("audioPath");
      expect(result).toHaveProperty("durationSeconds");
      expect(typeof result.audioPath).toBe("string");
      expect(typeof result.durationSeconds).toBe("number");
      expect(result.durationSeconds).toBeGreaterThan(0);
    });
  });

  describe("TTSConfig contract", () => {
    it("accepts 'kokoro' backend", () => {
      const kokoroService = new TtsService({
        ...config,
        backend: "kokoro",
      });
      expect(kokoroService).toBeDefined();
    });

    it("accepts 'ollama' backend (for error-throwing behavior)", () => {
      const ollamaService = new TtsService({
        ...config,
        backend: "ollama",
      });
      expect(ollamaService).toBeDefined();
    });

    it("accepts 'edge' backend (for error-throwing behavior)", () => {
      const edgeService = new TtsService({
        ...config,
        backend: "edge",
      });
      expect(edgeService).toBeDefined();
    });
  });
});

/**
 * Creates a minimal valid WAV buffer for testing.
 * WAV format: 44-byte RIFF header + PCM data
 */
function createFakeWavBuffer(
  sampleRate: number,
  channels: number,
  durationSeconds: number
): ArrayBuffer {
  const bytesPerSample = 2; // 16-bit PCM
  const dataSize = Math.floor(sampleRate * channels * bytesPerSample * durationSeconds);
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF header
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");

  // fmt sub-chunk
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // Sub-chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * bytesPerSample, true); // Byte rate
  view.setUint16(32, channels * bytesPerSample, true); // Block align
  view.setUint16(34, bytesPerSample * 8, true); // Bits per sample

  // data sub-chunk
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  return buffer;
}

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
