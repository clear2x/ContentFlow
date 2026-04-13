import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  TimelineBuilder,
  SceneConfigSchema,
  type SceneConfig,
} from "../TimelineBuilder";

describe("TimelineBuilder", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    // Default: no WAV reader (simulates browser context)
    TimelineBuilder.readWavDurationFn = null;
  });

  describe("build()", () => {
    it("returns frames based on minDuration when all audioPath are null", async () => {
      const configs: SceneConfig[] = [
        { id: "hero", audioPath: null, minDuration: 3, maxDuration: 10 },
        { id: "features", audioPath: null, minDuration: 4, maxDuration: 15 },
      ];

      const result = await TimelineBuilder.build(configs, 30);

      expect(result.scenes).toHaveLength(2);
      expect(result.scenes[0].durationInFrames).toBe(Math.ceil(3 * 30)); // 90
      expect(result.scenes[0].audioDurationSeconds).toBeNull();
      expect(result.scenes[1].durationInFrames).toBe(Math.ceil(4 * 30)); // 120
      expect(result.scenes[1].audioDurationSeconds).toBeNull();
    });

    it("uses pre-computed durationSeconds when provided", async () => {
      const configs: SceneConfig[] = [
        { id: "hero", audioPath: "hero.wav", durationSeconds: 2.5, minDuration: 1, maxDuration: 10 },
        { id: "features", audioPath: "features.wav", durationSeconds: 5.1, minDuration: 1, maxDuration: 15 },
      ];

      const result = await TimelineBuilder.build(configs, 30);

      expect(result.scenes[0].durationInFrames).toBe(Math.ceil(2.5 * 30)); // 75
      expect(result.scenes[0].audioDurationSeconds).toBe(2.5);
      expect(result.scenes[1].durationInFrames).toBe(Math.ceil(5.1 * 30)); // 153
      expect(result.scenes[1].audioDurationSeconds).toBe(5.1);
    });

    it("uses injected readWavDurationFn when durationSeconds not provided", async () => {
      TimelineBuilder.readWavDurationFn = vi.fn().mockReturnValue(3.5);

      const configs: SceneConfig[] = [
        { id: "test", audioPath: "test.wav", minDuration: 0.5, maxDuration: 10 },
      ];

      const result = await TimelineBuilder.build(configs, 30);

      expect(TimelineBuilder.readWavDurationFn).toHaveBeenCalledWith("test.wav");
      expect(result.scenes[0].durationInFrames).toBe(Math.ceil(3.5 * 30)); // 105
      expect(result.scenes[0].audioDurationSeconds).toBe(3.5);
    });

    it("falls back to minDuration when readWavDurationFn is null", async () => {
      const configs: SceneConfig[] = [
        { id: "test", audioPath: "test.wav", minDuration: 2, maxDuration: 10 },
      ];

      const result = await TimelineBuilder.build(configs, 30);

      // No reader → durationSeconds = 0 → falls back to minDuration
      expect(result.scenes[0].durationInFrames).toBe(Math.ceil(2 * 30)); // 60
      expect(result.scenes[0].audioDurationSeconds).toBeNull();
    });

    it("clamps audio duration to min/max bounds", async () => {
      const configs: SceneConfig[] = [
        { id: "short", audioPath: "short.wav", durationSeconds: 0.3, minDuration: 2, maxDuration: 10 },
        { id: "long", audioPath: "long.wav", durationSeconds: 20, minDuration: 2, maxDuration: 10 },
      ];

      const result = await TimelineBuilder.build(configs, 30);

      expect(result.scenes[0].durationInFrames).toBe(Math.ceil(2 * 30)); // 60 (min)
      expect(result.scenes[1].durationInFrames).toBe(Math.ceil(10 * 30)); // 300 (max)
    });

    it("falls back to minDuration when durationSeconds is 0 and audio file missing", async () => {
      const configs: SceneConfig[] = [
        {
          id: "missing",
          audioPath: "nonexistent.wav",
          durationSeconds: 0,
          minDuration: 3,
          maxDuration: 10,
        },
      ];

      const result = await TimelineBuilder.build(configs, 30);

      expect(result.scenes).toHaveLength(1);
      expect(result.scenes[0].durationInFrames).toBe(Math.ceil(3 * 30)); // 90 (fallback)
      expect(result.scenes[0].audioDurationSeconds).toBeNull();
    });

    it("subtracts transition overlap from totalFrames", async () => {
      const configs: SceneConfig[] = [
        { id: "a", audioPath: null, minDuration: 3, maxDuration: 10 },
        { id: "b", audioPath: null, minDuration: 3, maxDuration: 10 },
        { id: "c", audioPath: null, minDuration: 3, maxDuration: 10 },
      ];

      const result = await TimelineBuilder.build(configs, 30, 30); // 30 frame transitions

      // 3 scenes * 90 frames = 270, minus 2 transitions * 30 frames = 210
      expect(result.scenes[0].durationInFrames).toBe(90);
      expect(result.scenes[1].durationInFrames).toBe(90);
      expect(result.scenes[2].durationInFrames).toBe(90);
      expect(result.totalFrames).toBe(210);
    });
  });

  describe("totalFrames consistency", () => {
    it("totalFrames equals sum of all scene durationInFrames minus transition overlap", async () => {
      const configs: SceneConfig[] = [
        { id: "a", audioPath: "a.wav", durationSeconds: 4, minDuration: 1, maxDuration: 10 },
        { id: "b", audioPath: "b.wav", durationSeconds: 5, minDuration: 1, maxDuration: 10 },
      ];

      const result = await TimelineBuilder.build(configs, 30, 0);

      const expectedSum = result.scenes.reduce(
        (sum, s) => sum + s.durationInFrames,
        0,
      );
      expect(result.totalFrames).toBe(expectedSum);
    });
  });

  describe("Zod schema validation", () => {
    it('rejects audioPath containing ".." (path traversal prevention)', () => {
      const malicious = {
        id: "attack",
        audioPath: "../../../etc/passwd",
        minDuration: 3,
        maxDuration: 10,
      };

      const result = SceneConfigSchema.safeParse(malicious);
      expect(result.success).toBe(false);
    });

    it("rejects minDuration > maxDuration", () => {
      const invalid = {
        id: "bad",
        audioPath: null,
        minDuration: 10,
        maxDuration: 3,
      };

      const result = SceneConfigSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it("validates correct types for SceneConfig fields", () => {
      // id must be string
      expect(
        SceneConfigSchema.safeParse({
          id: "",
          audioPath: null,
          minDuration: 3,
          maxDuration: 10,
        }).success,
      ).toBe(false);
      // minDuration must be positive
      expect(
        SceneConfigSchema.safeParse({
          id: "ok",
          audioPath: null,
          minDuration: 0,
          maxDuration: 10,
        }).success,
      ).toBe(false);
      // maxDuration must be positive
      expect(
        SceneConfigSchema.safeParse({
          id: "ok",
          audioPath: null,
          minDuration: 3,
          maxDuration: -1,
        }).success,
      ).toBe(false);
      // valid config passes
      expect(
        SceneConfigSchema.safeParse({
          id: "ok",
          audioPath: null,
          minDuration: 3,
          maxDuration: 10,
        }).success,
      ).toBe(true);
      // config with durationSeconds passes
      expect(
        SceneConfigSchema.safeParse({
          id: "ok",
          audioPath: null,
          durationSeconds: 5,
          minDuration: 3,
          maxDuration: 10,
        }).success,
      ).toBe(true);
    });
  });
});
