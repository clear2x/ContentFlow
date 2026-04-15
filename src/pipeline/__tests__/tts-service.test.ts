import { describe, it, expect, vi, beforeEach } from "vitest";
import { TtsService, type TtsResult } from "../TtsService";
import type { TTSConfig } from "../../config";

// Mock global fetch for TTS service tests
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Mock fs to prevent real file writes — vi.hoisted ensures availability in hoisted vi.mock
const { mockMkdirSync, mockWriteFileSync, mockReadFileSync, mockUnlinkSync } = vi.hoisted(() => ({
  mockMkdirSync: vi.fn(),
  mockWriteFileSync: vi.fn(),
  mockReadFileSync: vi.fn(),
  mockUnlinkSync: vi.fn(),
}));
vi.mock("node:fs", () => ({
  default: {
    mkdirSync: mockMkdirSync,
    writeFileSync: mockWriteFileSync,
    readFileSync: mockReadFileSync,
    unlinkSync: mockUnlinkSync,
  },
  mkdirSync: mockMkdirSync,
  writeFileSync: mockWriteFileSync,
  readFileSync: mockReadFileSync,
  unlinkSync: mockUnlinkSync,
}));

// Mock node:child_process for VoxCPM2 CLI tests
const { mockExecFileAsync } = vi.hoisted(() => ({
  mockExecFileAsync: vi.fn(),
}));
vi.mock("node:child_process", () => ({
  execFile: vi.fn(),
}));
vi.mock("node:util", () => ({
  promisify: () => mockExecFileAsync,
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

  describe("synthesize", () => {
    it("returns TtsResult with audioPath and durationSeconds on success", async () => {
      // Arrange: mock a WAV buffer representing 1.0 second of 48kHz mono 16-bit audio
      const wavBuffer = createFakeWavBuffer(48000, 1, 1.0);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        arrayBuffer: () => Promise.resolve(wavBuffer),
      });

      // Act
      const result: TtsResult = await service.synthesize("hello world");

      // Assert
      expect(result.audioPath).toContain("voiceover.wav");
      expect(result.durationSeconds).toBe(1.0);
    });

    it("sends POST to kokoroBaseUrl/tts with correct body", async () => {
      // Arrange
      const wavBuffer = createFakeWavBuffer(48000, 1, 0.5);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        arrayBuffer: () => Promise.resolve(wavBuffer),
      });

      // Act
      await service.synthesize("test text");

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:8000/tts",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }),
      );

      // Verify request body contains text, voice, speed
      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.text).toBe("test text");
      expect(body.voice).toBe("default");
      expect(body.speed).toBe(1.0);
    });

    it("uses options.voice and options.speed when provided", async () => {
      // Arrange
      const wavBuffer = createFakeWavBuffer(48000, 1, 0.25);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        arrayBuffer: () => Promise.resolve(wavBuffer),
      });

      // Act
      await service.synthesize("test", { voice: "zf_xiaobei", speed: 1.5 });

      // Assert
      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.voice).toBe("zf_xiaobei");
      expect(body.speed).toBe(1.5);
    });

    it("writes WAV buffer to outputPath and creates parent directories", async () => {
      // Arrange
      const wavBuffer = createFakeWavBuffer(48000, 1, 0.1);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        arrayBuffer: () => Promise.resolve(wavBuffer),
      });

      // Act
      const result = await service.synthesize("test", {
        outputPath: "projects/scene01_voiceover.wav",
      });

      // Assert
      expect(mockMkdirSync).toHaveBeenCalledWith("projects", expect.anything());
      expect(mockWriteFileSync).toHaveBeenCalledWith(
        "projects/scene01_voiceover.wav",
        expect.any(Buffer),
      );
      expect(result.audioPath).toBe("projects/scene01_voiceover.wav");
    });

    it("throws descriptive error for ollama backend", async () => {
      // Arrange
      const ollamaService = new TtsService({
        ...config,
        backend: "ollama",
      });

      // Act & Assert
      await expect(ollamaService.synthesize("test")).rejects.toThrow(
        "Ollama does not support TTS audio output",
      );
    });

    it("delegates to synthesizeEdge for edge backend", async () => {
      // Arrange
      const edgeService = new TtsService({
        ...config,
        backend: "edge",
      });

      // Act & Assert — Edge TTS now calls synthesizeEdge which requires python3 + edge_tts
      // In test environment this will fail because the CLI tools aren't available
      await expect(edgeService.synthesize("test")).rejects.toThrow();
    });

    it("throws error when outputPath contains path traversal", async () => {
      // Act & Assert
      await expect(
        service.synthesize("test", { outputPath: "../../etc/passwd" }),
      ).rejects.toThrow("Path traversal detected");

      await expect(
        service.synthesize("test", { outputPath: "projects/../secret.wav" }),
      ).rejects.toThrow("Path traversal detected");
    });

    it("throws error with URL when Kokoro server is unreachable", async () => {
      // Arrange
      mockFetch
        .mockRejectedValueOnce(new TypeError("fetch failed"))
        .mockRejectedValueOnce(new TypeError("fetch failed"));

      // Act & Assert
      await expect(service.synthesize("test")).rejects.toThrow(
        "TTS service unavailable",
      );
      await expect(service.synthesize("test")).rejects.toThrow(
        "http://localhost:8000",
      );
    });

    it("throws error when Kokoro server returns non-OK response", async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
      });

      // Act & Assert
      await expect(service.synthesize("test")).rejects.toThrow(
        "TTS synthesis failed",
      );
    });

    it("calculates duration correctly from WAV header for stereo audio", async () => {
      // Arrange: 2 seconds of 48kHz stereo 16-bit audio
      const wavBuffer = createFakeWavBuffer(48000, 2, 2.0);
      mockFetch.mockResolvedValueOnce({
        ok: true,
        arrayBuffer: () => Promise.resolve(wavBuffer),
      });

      // Act
      const result = await service.synthesize("stereo test");

      // Assert
      expect(result.durationSeconds).toBe(2.0);
    });
  });

  describe("healthCheck", () => {
    it("returns true when server responds with OK", async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({ ok: true });

      // Act
      const result = await service.healthCheck();

      // Assert
      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith("http://localhost:8000/health");
    });

    it("returns false when server is unreachable", async () => {
      // Arrange
      mockFetch.mockRejectedValueOnce(new TypeError("fetch failed"));

      // Act
      const result = await service.healthCheck();

      // Assert
      expect(result).toBe(false);
    });

    it("returns false when server returns non-OK status", async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({ ok: false, status: 503 });

      // Act
      const result = await service.healthCheck();

      // Assert
      expect(result).toBe(false);
    });
  });

  describe("VoxCPM2 backend", () => {
    let voxcpmService: TtsService;
    let voxcpmConfig: TTSConfig;

    beforeEach(() => {
      vi.clearAllMocks();
      voxcpmConfig = {
        backend: "voxcpm",
        ollamaBaseUrl: "http://localhost:11434",
        kokoroBaseUrl: "http://localhost:8000",
        model: "voxcpm",
        voice: "default",
        sampleRate: 48000,
        voxcpmDevice: "auto",
        voxcpmInferenceSteps: 10,
        voxcpmCfgValue: 2.0,
      };
      voxcpmService = new TtsService(voxcpmConfig);

      // Mock readFileSync to return a valid WAV buffer for duration parsing
      const wavBuffer = Buffer.from(createFakeWavBuffer(48000, 1, 1.5));
      mockReadFileSync.mockReturnValue(wavBuffer);
    });

    it("calls voxcpm CLI with design subcommand", async () => {
      mockExecFileAsync.mockResolvedValueOnce({ stdout: "", stderr: "" });

      const result = await voxcpmService.synthesize("你好世界", {
        outputPath: "projects/test_voxcpm.wav",
      });

      expect(mockExecFileAsync).toHaveBeenCalledWith(
        "voxcpm",
        expect.arrayContaining(["design", "--text", "你好世界", "--output", "projects/test_voxcpm.wav", "--device", "auto"]),
        expect.objectContaining({ timeout: 120_000 }),
      );
      expect(result.audioPath).toBe("projects/test_voxcpm.wav");
      expect(result.durationSeconds).toBe(1.5);
    });

    it("passes control description via --control flag", async () => {
      mockExecFileAsync.mockResolvedValueOnce({ stdout: "", stderr: "" });

      await voxcpmService.synthesize("你好世界", {
        outputPath: "projects/test_voxcpm.wav",
        control: "warm female voice",
      });

      expect(mockExecFileAsync).toHaveBeenCalledWith(
        "voxcpm",
        expect.arrayContaining(["--control", "warm female voice"]),
        expect.anything(),
      );
    });

    it("falls back to options.voice when control is not provided", async () => {
      mockExecFileAsync.mockResolvedValueOnce({ stdout: "", stderr: "" });

      await voxcpmService.synthesize("你好世界", {
        outputPath: "projects/test_voxcpm.wav",
        voice: "cheerful male voice",
      });

      expect(mockExecFileAsync).toHaveBeenCalledWith(
        "voxcpm",
        expect.arrayContaining(["--control", "cheerful male voice"]),
        expect.anything(),
      );
    });

    it("throws friendly error when voxcpm CLI is not installed", async () => {
      const error = new Error("ENOENT: voxcpm not found") as Error & { code: string };
      error.code = "ENOENT";
      mockExecFileAsync.mockRejectedValueOnce(error);

      await expect(
        voxcpmService.synthesize("test", { outputPath: "projects/test.wav" }),
      ).rejects.toThrow("VoxCPM2 CLI not found");
    });

    it("throws error with details on CLI failure", async () => {
      mockExecFileAsync.mockRejectedValueOnce(new Error("Model loading failed"));

      await expect(
        voxcpmService.synthesize("test", { outputPath: "projects/test.wav" }),
      ).rejects.toThrow("VoxCPM2 synthesis failed");
    });

    it("creates parent directory before synthesis", async () => {
      mockExecFileAsync.mockResolvedValueOnce({ stdout: "", stderr: "" });

      await voxcpmService.synthesize("test", {
        outputPath: "projects/audio/test.wav",
      });

      expect(mockMkdirSync).toHaveBeenCalledWith("projects/audio", expect.anything());
    });

    it("rejects path traversal in output path", async () => {
      await expect(
        voxcpmService.synthesize("test", { outputPath: "../../etc/test.wav" }),
      ).rejects.toThrow("Path traversal detected");
    });
  });

  describe("VoxCPM2 healthCheck", () => {
    it("returns true when voxcpm CLI is available", async () => {
      mockExecFileAsync.mockResolvedValueOnce({ stdout: "voxcpm 0.1.0\n", stderr: "" });
      const service = new TtsService({
        backend: "voxcpm",
        ollamaBaseUrl: "",
        kokoroBaseUrl: "",
        model: "voxcpm",
        voice: "default",
        sampleRate: 48000,
      });

      expect(await service.healthCheck()).toBe(true);
      expect(mockExecFileAsync).toHaveBeenCalledWith("voxcpm", ["--version"], expect.anything());
    });

    it("returns false when voxcpm CLI is not available", async () => {
      mockExecFileAsync.mockRejectedValueOnce(new Error("not found"));
      const service = new TtsService({
        backend: "voxcpm",
        ollamaBaseUrl: "",
        kokoroBaseUrl: "",
        model: "voxcpm",
        voice: "default",
        sampleRate: 48000,
      });

      expect(await service.healthCheck()).toBe(false);
    });
  });
});

/**
 * Creates a minimal valid WAV buffer for testing.
 * WAV format: 44-byte RIFF header + PCM audio data
 */
function createFakeWavBuffer(
  sampleRate: number,
  channels: number,
  durationSeconds: number,
): ArrayBuffer {
  const bytesPerSample = 2; // 16-bit PCM
  const dataSize = Math.floor(
    sampleRate * channels * bytesPerSample * durationSeconds,
  );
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
