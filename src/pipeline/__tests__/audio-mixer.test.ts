import { describe, it, expect, vi, beforeEach } from "vitest";
import { AudioMixer } from "../AudioMixer";

// Mock child_process.execFile
const mockExecFile = vi.fn();
vi.mock("node:child_process", () => ({
  execFile: (...args: unknown[]) => mockExecFile(...args),
}));

// Mock fs
const mockExistsSync = vi.fn().mockReturnValue(true);
const mockMkdirSync = vi.fn();
const mockStatSync = vi.fn();
const mockReadFileSync = vi.fn();

vi.mock("node:fs", () => ({
  default: {
    existsSync: (...args: unknown[]) => mockExistsSync(...args),
    mkdirSync: (...args: unknown[]) => mockMkdirSync(...args),
    statSync: (...args: unknown[]) => mockStatSync(...args),
    readFileSync: (...args: unknown[]) => mockReadFileSync(...args),
  },
  existsSync: (...args: unknown[]) => mockExistsSync(...args),
  mkdirSync: (...args: unknown[]) => mockMkdirSync(...args),
  statSync: (...args: unknown[]) => mockStatSync(...args),
  readFileSync: (...args: unknown[]) => mockReadFileSync(...args),
}));

describe("AudioMixer", () => {
  let mixer: AudioMixer;

  beforeEach(() => {
    vi.clearAllMocks();
    mockExistsSync.mockReturnValue(true);
    mixer = new AudioMixer();
  });

  describe("mix with voiceover only", () => {
    it("normalizes voiceover to 48kHz stereo WAV without BGM", async () => {
      // Mock execFile to simulate FFmpeg success
      mockExecFile.mockImplementationOnce(
        (
          _cmd: string,
          _args: string[],
          _opts: unknown,
          callback: (err: null | Error) => void,
        ) => {
          callback(null);
        },
      );

      // Mock WAV file for duration estimation
      const fakeWav = Buffer.alloc(44 + 96000); // ~1 second of 48kHz mono 16-bit
      fakeWav.write("RIFF", 0);
      fakeWav.write("WAVE", 8);
      fakeWav.write("fmt ", 12);
      fakeWav.writeUInt32LE(16, 16); // fmt chunk size
      fakeWav.writeUInt16LE(1, 20); // PCM
      fakeWav.writeUInt16LE(1, 22); // mono
      fakeWav.writeUInt32LE(48000, 24); // sample rate
      fakeWav.writeUInt16LE(2, 32); // block align
      fakeWav.writeUInt16LE(16, 34); // bits per sample
      fakeWav.write("data", 36);
      fakeWav.writeUInt32LE(96000, 40); // data size
      mockReadFileSync.mockReturnValue(fakeWav);

      const result = await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        outputPath: "/tmp/output.wav",
        fadeInDuration: 0,
        fadeOutDuration: 0,
      });

      // Should call execFile with ffmpeg
      expect(mockExecFile).toHaveBeenCalledTimes(1);
      const callArgs = mockExecFile.mock.calls[0];
      expect(callArgs[0]).toBe("ffmpeg");

      // Should include -ar 48000 -ac 2
      const args: string[] = callArgs[1];
      expect(args).toContain("-ar");
      expect(args).toContain("48000");
      expect(args).toContain("-ac");
      expect(args).toContain("2");

      expect(result.outputPath).toBe("/tmp/output.wav");
      expect(result.durationSeconds).toBeGreaterThan(0);
    });
  });

  describe("mix with voiceover + BGM", () => {
    it("builds sidechaincompress filter for ducking", async () => {
      mockExecFile.mockImplementationOnce(
        (
          _cmd: string,
          args: string[],
          _opts: unknown,
          callback: (err: null | Error) => void,
        ) => {
          callback(null);
        },
      );

      const fakeWav = Buffer.alloc(44 + 96000);
      fakeWav.write("RIFF", 0);
      fakeWav.write("WAVE", 8);
      fakeWav.write("fmt ", 12);
      fakeWav.writeUInt32LE(16, 16);
      fakeWav.writeUInt16LE(1, 20);
      fakeWav.writeUInt16LE(1, 22);
      fakeWav.writeUInt32LE(48000, 24);
      fakeWav.writeUInt16LE(2, 32);
      fakeWav.writeUInt16LE(16, 34);
      fakeWav.write("data", 36);
      fakeWav.writeUInt32LE(96000, 40);
      mockReadFileSync.mockReturnValue(fakeWav);

      await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        bgmPath: "/tmp/bgm.mp3",
        outputPath: "/tmp/output.wav",
        fadeInDuration: 0,
        fadeOutDuration: 0,
      });

      const args: string[] = mockExecFile.mock.calls[0][1];
      const filterComplex = args[args.indexOf("-filter_complex") + 1];

      // Should contain sidechaincompress for ducking
      expect(filterComplex).toContain("sidechaincompress");
      expect(filterComplex).toContain("volume=0.3");
    });
  });

  describe("mix with voiceover + BGM + SFX", () => {
    it("builds amix filter for SFX inputs", async () => {
      mockExecFile.mockImplementationOnce(
        (
          _cmd: string,
          args: string[],
          _opts: unknown,
          callback: (err: null | Error) => void,
        ) => {
          callback(null);
        },
      );

      const fakeWav = Buffer.alloc(44 + 96000);
      fakeWav.write("RIFF", 0);
      fakeWav.write("WAVE", 8);
      fakeWav.write("fmt ", 12);
      fakeWav.writeUInt32LE(16, 16);
      fakeWav.writeUInt16LE(1, 20);
      fakeWav.writeUInt16LE(1, 22);
      fakeWav.writeUInt32LE(48000, 24);
      fakeWav.writeUInt16LE(2, 32);
      fakeWav.writeUInt16LE(16, 34);
      fakeWav.write("data", 36);
      fakeWav.writeUInt32LE(96000, 40);
      mockReadFileSync.mockReturnValue(fakeWav);

      await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        bgmPath: "/tmp/bgm.mp3",
        sfxPaths: ["/tmp/whoosh.wav"],
        outputPath: "/tmp/output.wav",
        fadeInDuration: 0,
        fadeOutDuration: 0,
      });

      const args: string[] = mockExecFile.mock.calls[0][1];
      const filterComplex = args[args.indexOf("-filter_complex") + 1];

      // Should contain amix for SFX
      expect(filterComplex).toContain("amix");
    });
  });

  describe("error handling", () => {
    it("throws error when voiceover file is missing", async () => {
      mockExistsSync.mockReturnValue(false);

      await expect(
        mixer.mix({
          voiceoverPath: "/tmp/missing.wav",
          outputPath: "/tmp/output.wav",
        }),
      ).rejects.toThrow("Voiceover file not found");
    });

    it("throws error when BGM file is missing", async () => {
      mockExistsSync
        .mockReturnValueOnce(true) // voiceover exists
        .mockReturnValueOnce(false); // BGM missing

      await expect(
        mixer.mix({
          voiceoverPath: "/tmp/voiceover.wav",
          bgmPath: "/tmp/missing-bgm.mp3",
          outputPath: "/tmp/output.wav",
        }),
      ).rejects.toThrow("BGM file not found");
    });

    it("throws error for path traversal in outputPath", async () => {
      await expect(
        mixer.mix({
          voiceoverPath: "/tmp/voiceover.wav",
          outputPath: "/tmp/../../etc/output.wav",
        }),
      ).rejects.toThrow("Path traversal detected");
    });

    it("throws error when FFmpeg fails", async () => {
      mockExecFile.mockImplementationOnce(
        (
          _cmd: string,
          _args: string[],
          _opts: unknown,
          callback: (err: Error) => void,
        ) => {
          callback(new Error("FFmpeg exited with code 1"));
        },
      );

      await expect(
        mixer.mix({
          voiceoverPath: "/tmp/voiceover.wav",
          outputPath: "/tmp/output.wav",
        }),
      ).rejects.toThrow("FFmpeg failed");
    });
  });

  describe("custom ducking config", () => {
    it("overrides default ducking parameters", async () => {
      mockExecFile.mockImplementationOnce(
        (
          _cmd: string,
          args: string[],
          _opts: unknown,
          callback: (err: null | Error) => void,
        ) => {
          callback(null);
        },
      );

      const fakeWav = Buffer.alloc(44 + 96000);
      fakeWav.write("RIFF", 0);
      fakeWav.write("WAVE", 8);
      fakeWav.write("fmt ", 12);
      fakeWav.writeUInt32LE(16, 16);
      fakeWav.writeUInt16LE(1, 20);
      fakeWav.writeUInt16LE(1, 22);
      fakeWav.writeUInt32LE(48000, 24);
      fakeWav.writeUInt16LE(2, 32);
      fakeWav.writeUInt16LE(16, 34);
      fakeWav.write("data", 36);
      fakeWav.writeUInt32LE(96000, 40);
      mockReadFileSync.mockReturnValue(fakeWav);

      await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        bgmPath: "/tmp/bgm.mp3",
        outputPath: "/tmp/output.wav",
        ducking: { bgmVolume: 0.2, threshold: "-30dB", ratio: 8 },
        fadeInDuration: 0,
        fadeOutDuration: 0,
      });

      const args: string[] = mockExecFile.mock.calls[0][1];
      const filterComplex = args[args.indexOf("-filter_complex") + 1];

      expect(filterComplex).toContain("volume=0.2");
      expect(filterComplex).toContain("threshold=-30dB");
      expect(filterComplex).toContain("ratio=8");
    });
  });

  describe("fade-in/fade-out transitions", () => {
    function setupFakeWav(durationSeconds = 2) {
      // 2 seconds of 48kHz mono 16-bit audio
      const dataSize = 48000 * durationSeconds * 2;
      const fakeWav = Buffer.alloc(44 + dataSize);
      fakeWav.write("RIFF", 0);
      fakeWav.write("WAVE", 8);
      fakeWav.write("fmt ", 12);
      fakeWav.writeUInt32LE(16, 16);
      fakeWav.writeUInt16LE(1, 20); // PCM
      fakeWav.writeUInt16LE(1, 22); // mono
      fakeWav.writeUInt32LE(48000, 24); // sample rate
      fakeWav.writeUInt16LE(2, 32); // block align
      fakeWav.writeUInt16LE(16, 34); // bits per sample
      fakeWav.write("data", 36);
      fakeWav.writeUInt32LE(dataSize, 40);
      mockReadFileSync.mockReturnValue(fakeWav);
    }

    function setupExecFileSuccess() {
      mockExecFile.mockImplementationOnce(
        (
          _cmd: string,
          _args: string[],
          _opts: unknown,
          callback: (err: null | Error) => void,
        ) => {
          callback(null);
        },
      );
    }

    function getFilterComplex(): string {
      const args: string[] = mockExecFile.mock.calls[0][1];
      return args[args.indexOf("-filter_complex") + 1];
    }

    it("applies afade filter for fade-in and fade-out by default (0.3s each)", async () => {
      setupFakeWav();
      setupExecFileSuccess();

      await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        outputPath: "/tmp/output.wav",
      });

      const filter = getFilterComplex();
      expect(filter).toContain("afade=t=in:st=0:d=0.3");
      expect(filter).toContain("afade=t=out");
    });

    it("skips fade-in when fadeInDuration is 0", async () => {
      setupFakeWav();
      setupExecFileSuccess();

      await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        outputPath: "/tmp/output.wav",
        fadeInDuration: 0,
      });

      const filter = getFilterComplex();
      expect(filter).not.toContain("afade=t=in");
      expect(filter).toContain("afade=t=out");
    });

    it("skips fade-out when fadeOutDuration is 0", async () => {
      setupFakeWav();
      setupExecFileSuccess();

      await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        outputPath: "/tmp/output.wav",
        fadeOutDuration: 0,
      });

      const filter = getFilterComplex();
      expect(filter).toContain("afade=t=in");
      expect(filter).not.toContain("afade=t=out");
    });

    it("skips all fade when both durations are 0", async () => {
      setupFakeWav();
      setupExecFileSuccess();

      await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        outputPath: "/tmp/output.wav",
        fadeInDuration: 0,
        fadeOutDuration: 0,
      });

      const filter = getFilterComplex();
      expect(filter).not.toContain("afade");
    });

    it("uses custom fade durations when specified", async () => {
      setupFakeWav();
      setupExecFileSuccess();

      await mixer.mix({
        voiceoverPath: "/tmp/voiceover.wav",
        outputPath: "/tmp/output.wav",
        fadeInDuration: 0.5,
        fadeOutDuration: 1.0,
      });

      const filter = getFilterComplex();
      expect(filter).toContain("d=0.5");
      expect(filter).toContain("d=1");
    });
  });
});
