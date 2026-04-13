import { describe, it, expect, vi, beforeEach } from "vitest";
import { WhisperTranscriber } from "../WhisperTranscriber";

// Mock @remotion/install-whisper-cpp
const mockInstall = vi.fn().mockResolvedValue({ alreadyExisted: true });
const mockDownload = vi.fn().mockResolvedValue({ alreadyExisted: true });
const mockTranscribe = vi.fn();

vi.mock("@remotion/install-whisper-cpp", () => ({
  installWhisperCpp: (...args: unknown[]) => mockInstall(...args),
  downloadWhisperModel: (...args: unknown[]) => mockDownload(...args),
  transcribe: (...args: unknown[]) => mockTranscribe(...args),
}));

/**
 * Helper to create mock Whisper output matching the real TranscriptionJson format.
 * transcription[].tokens[].timestamps.from/to are strings (seconds as "0.00" format).
 */
function mockTranscriptionResult(
  items: Array<{
    text: string;
    tokens: Array<{ text: string; timestamps: { from: string; to: string } }>;
  }>,
) {
  return {
    systeminfo: "test",
    model: {
      type: "test",
      multilingual: true,
      vocab: 51864,
      audio: { ctx: 0, state: 0, head: 0, layer: 0 },
      text: { ctx: 0, state: 0, head: 0, layer: 0 },
      mels: 0,
      ftype: 0,
    },
    params: { model: "base", language: "zh", translate: false },
    result: { language: "zh" },
    transcription: items,
  };
}

describe("WhisperTranscriber", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("transcribe", () => {
    it("converts word timestamps from seconds to frame numbers at 30fps", async () => {
      mockTranscribe.mockResolvedValueOnce(
        mockTranscriptionResult([
          {
            text: "hello world",
            tokens: [
              { text: "hello", timestamps: { from: "1.00", to: "1.50" } },
              { text: "world", timestamps: { from: "1.60", to: "2.00" } },
            ],
          },
        ]),
      );

      const transcriber = new WhisperTranscriber();
      const result = await transcriber.transcribe("/tmp/test.wav", { fps: 30 });

      expect(result).toEqual([
        { text: "hello", startFrame: 30, endFrame: 45 },
        { text: "world", startFrame: 48, endFrame: 60 },
      ]);
    });

    it("uses default fps of 30 when not specified", async () => {
      mockTranscribe.mockResolvedValueOnce(
        mockTranscriptionResult([
          {
            text: "test",
            tokens: [
              { text: "test", timestamps: { from: "0.50", to: "1.00" } },
            ],
          },
        ]),
      );

      const transcriber = new WhisperTranscriber();
      const result = await transcriber.transcribe("/tmp/test.wav");

      expect(result).toEqual([{ text: "test", startFrame: 15, endFrame: 30 }]);
    });

    it("filters out empty words from Whisper output", async () => {
      mockTranscribe.mockResolvedValueOnce(
        mockTranscriptionResult([
          {
            text: "a b",
            tokens: [
              { text: "hello", timestamps: { from: "0.00", to: "0.50" } },
              { text: "", timestamps: { from: "0.50", to: "0.60" } },
              { text: "  ", timestamps: { from: "0.60", to: "0.70" } },
              { text: "world", timestamps: { from: "0.80", to: "1.20" } },
            ],
          },
        ]),
      );

      const transcriber = new WhisperTranscriber();
      const result = await transcriber.transcribe("/tmp/test.wav", { fps: 30 });

      expect(result).toHaveLength(2);
      expect(result[0].text).toBe("hello");
      expect(result[1].text).toBe("world");
    });

    it("rejects path traversal in audioPath", async () => {
      const transcriber = new WhisperTranscriber();

      await expect(transcriber.transcribe("../../etc/passwd")).rejects.toThrow(
        "Path traversal detected",
      );

      await expect(
        transcriber.transcribe("/tmp/../secret.wav"),
      ).rejects.toThrow("Path traversal detected");
    });

    it("calls install and download on first use (idempotent)", async () => {
      const mockResult = mockTranscriptionResult([
        {
          text: "ok",
          tokens: [{ text: "ok", timestamps: { from: "0.00", to: "0.30" } }],
        },
      ]);
      mockTranscribe.mockResolvedValueOnce(mockResult);
      mockTranscribe.mockResolvedValueOnce(mockResult);

      const transcriber = new WhisperTranscriber();

      await transcriber.transcribe("/tmp/test.wav");
      expect(mockInstall).toHaveBeenCalledTimes(1);
      expect(mockDownload).toHaveBeenCalledTimes(1);

      await transcriber.transcribe("/tmp/test2.wav");
      expect(mockInstall).toHaveBeenCalledTimes(1);
      expect(mockDownload).toHaveBeenCalledTimes(1);
    });

    it("flattens tokens from multiple transcription items", async () => {
      mockTranscribe.mockResolvedValueOnce(
        mockTranscriptionResult([
          {
            text: "first",
            tokens: [
              { text: "first", timestamps: { from: "0.00", to: "0.50" } },
            ],
          },
          {
            text: "second",
            tokens: [
              { text: "second", timestamps: { from: "0.60", to: "1.00" } },
            ],
          },
        ]),
      );

      const transcriber = new WhisperTranscriber();
      const result = await transcriber.transcribe("/tmp/test.wav", { fps: 30 });

      expect(result).toHaveLength(2);
      expect(result[0].text).toBe("first");
      expect(result[1].text).toBe("second");
    });

    it("handles items with no tokens gracefully", async () => {
      mockTranscribe.mockResolvedValueOnce(
        mockTranscriptionResult([
          { text: "unclear", tokens: undefined as unknown as [] },
          {
            text: "clear",
            tokens: [
              { text: "clear", timestamps: { from: "0.00", to: "0.30" } },
            ],
          },
        ]),
      );

      const transcriber = new WhisperTranscriber();
      const result = await transcriber.transcribe("/tmp/test.wav", { fps: 30 });

      expect(result).toHaveLength(1);
      expect(result[0].text).toBe("clear");
    });
  });
});
