import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { generateProjectId, VideoPipeline } from "../VideoPipeline";
import type { ProjectConfig } from "../../config";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

// Mock @remotion/bundler
vi.mock("@remotion/bundler", () => ({
  bundle: vi.fn().mockResolvedValue("/tmp/mock-bundle"),
}));

// Mock @remotion/renderer
vi.mock("@remotion/renderer", () => ({
  renderMedia: vi.fn().mockResolvedValue(undefined),
}));

// Mock @remotion/media-utils
vi.mock("@remotion/media-utils", () => ({
  getAudioDurationInSeconds: vi.fn().mockResolvedValue(5),
}));

// Mock remotion staticFile
vi.mock("remotion", () => ({
  staticFile: (p: string) => p,
}));

// Mock LlmClient as a class
vi.mock("../LlmClient", () => {
  return {
    LlmClient: class {
      chat = vi.fn().mockResolvedValue(
        '{"title":"Test","topic":"test","segments":[{"narration":"Hello","visualDescription":"A scene","durationHint":5,"segmentType":"intro"}]}',
      );
      healthCheck = vi.fn().mockResolvedValue(true);
    },
  };
});

// Mock TtsService as a class
vi.mock("../TtsService", () => {
  return {
    TtsService: class {
      synthesize = vi.fn().mockResolvedValue({
        audioPath: "/tmp/test-audio.wav",
        durationSeconds: 5.0,
      });
      healthCheck = vi.fn().mockResolvedValue(true);
    },
  };
});

// Mock WhisperTranscriber as a class
vi.mock("../WhisperTranscriber", () => {
  return {
    WhisperTranscriber: class {
      transcribe = vi.fn().mockResolvedValue([
        { text: "Hello", startFrame: 0, endFrame: 15 },
        { text: "World", startFrame: 15, endFrame: 30 },
      ]);
    },
  };
});

// Mock AudioMixer as a class
vi.mock("../AudioMixer", () => {
  return {
    AudioMixer: class {
      mix = vi.fn().mockResolvedValue({
        outputPath: "/tmp/mixed.wav",
        durationSeconds: 5.0,
      });
    },
  };
});

// Mock ScriptGenerator as a class
vi.mock("../ScriptGenerator", () => {
  return {
    ScriptGenerator: class {
      generate = vi.fn().mockResolvedValue({
        title: "Test Topic",
        topic: "test-topic",
        segments: [
          { narration: "Intro segment", visualDescription: "A hero scene", durationHint: 5, segmentType: "intro" },
          { narration: "Feature segment", visualDescription: "A feature card", durationHint: 8, segmentType: "feature" },
        ],
      });
    },
  };
});

// Mock ComponentSelector as a class
vi.mock("../ComponentSelector", () => {
  return {
    ComponentSelector: class {
      select = vi.fn().mockResolvedValue({
        scenes: [
          { segmentIndex: 0, componentName: "HeroTitle", props: { title: "Test" } },
          { segmentIndex: 1, componentName: "FeatureCard", props: { icon: "zap", title: "Feature", description: "A feature" } },
        ],
      });
    },
  };
});

// Mock styles with a registry that has "apple-tech"
vi.mock("../../styles", () => {
  const registry = {
    resolve: vi.fn().mockReturnValue({
      name: "apple-tech",
      displayName: "Apple Tech",
      description: "Apple-style design",
      tokens: { colors: { primary: "#007AFF" } },
    }),
    list: vi.fn().mockReturnValue([
      { name: "apple-tech", displayName: "Apple Tech", description: "Apple-style" },
    ]),
  };
  return {
    defaultStyleRegistry: registry,
  };
});

vi.mock("../../styles/registry", () => {
  return {
    StyleRegistry: class {
      resolve = vi.fn().mockReturnValue({
        name: "apple-tech",
        displayName: "Apple Tech",
        tokens: { colors: { primary: "#007AFF" } },
      });
      list = vi.fn().mockReturnValue([]);
    },
  };
});

// ---------------------------------------------------------------------------
// Test config
// ---------------------------------------------------------------------------

function createTestConfig(overrides?: Partial<ProjectConfig>): ProjectConfig {
  return {
    project: { name: "test", version: "1.0.0" },
    render: { width: 1920, height: 1080, fps: 30, codec: "h264" as const, crf: 18, audioCodec: "aac" as const, audioBitrate: "320k" },
    pipeline: { outputDir: "projects", audioDir: "public/assets/audio", videoDir: "output" },
    tts: { backend: "kokoro" as const, ollamaBaseUrl: "http://localhost:11434", kokoroBaseUrl: "http://localhost:8000", model: "kokoro", voice: "default", sampleRate: 48000 },
    llm: { baseUrl: "http://localhost:11434", model: "qwen3:8b", temperature: 0.3, maxRetries: 1 },
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("generateProjectId", () => {
  it("produces YYYY-MM-DD-topic-slug format", () => {
    const id = generateProjectId("Ollama Guide");
    // Should start with a date
    expect(id).toMatch(/^\d{4}-\d{2}-\d{2}-/);
    // Should contain a slug from the topic
    expect(id).toContain("ollama-guide");
  });

  it("lowercases the topic", () => {
    const id = generateProjectId("My BIG Topic");
    expect(id).toContain("my-big-topic");
  });

  it("converts spaces to hyphens", () => {
    const id = generateProjectId("hello world test");
    expect(id).toContain("hello-world-test");
  });

  it("removes special characters", () => {
    const id = generateProjectId("Test@#$%Topic!");
    expect(id).toMatch(/^\d{4}-\d{2}-\d{2}-testtopic$/);
  });

  it("truncates long topics to 40 chars in slug", () => {
    const longTopic = "a".repeat(100);
    const id = generateProjectId(longTopic);
    // date is 10 chars + hyphen = 11 chars, slug max 40 = total max 51
    const slugPart = id.split("-").slice(3).join("-");
    expect(slugPart.length).toBeLessThanOrEqual(40);
  });

  it("handles single word topics", () => {
    const id = generateProjectId("TypeScript");
    expect(id).toMatch(/^\d{4}-\d{2}-\d{2}-typescript$/);
  });
});

describe("VideoPipeline", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pipeline-test-"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    // Clean up temp dir
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("skips stage when artifact already exists (resume detection)", async () => {
    const config = createTestConfig({
      pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
    });

    const pipeline = new VideoPipeline(config);

    // Pre-create script.json to test resume
    const projectDir = path.join(tmpDir, generateProjectId("test-resume"));
    fs.mkdirSync(projectDir, { recursive: true });
    const scriptPath = path.join(projectDir, "script.json");
    fs.writeFileSync(scriptPath, JSON.stringify({
      title: "Existing Script",
      topic: "test-resume",
      segments: [
        { narration: "Existing segment", visualDescription: "Existing visual", durationHint: 5, segmentType: "intro" },
      ],
    }), "utf-8");

    const result = await pipeline.run({
      topic: "test-resume",
      projectDir,
    });

    // Stage 1 (Script) should be skipped
    expect(result.stages[0].name).toBe("Script Generation");
    expect(result.stages[0].status).toBe("skipped");
  });

  it("includes stage name in error when a stage fails", async () => {
    const config = createTestConfig({
      pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
    });

    const pipeline = new VideoPipeline(config);

    // Create a pre-existing script.json so Stage 1 is skipped
    const projectDir = path.join(tmpDir, "failing-project");
    fs.mkdirSync(path.join(projectDir, "audio"), { recursive: true });
    fs.writeFileSync(path.join(projectDir, "script.json"), JSON.stringify({
      title: "Failing Test",
      topic: "failing-test",
      segments: [
        { narration: "Test segment", visualDescription: "A scene", durationHint: 5, segmentType: "intro" },
      ],
    }), "utf-8");

    // Override the TtsService instance method on the pipeline to simulate failure
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pipelineAny = pipeline as any;
    pipelineAny.ttsService.synthesize = vi.fn().mockRejectedValue(new Error("TTS server unavailable"));

    await expect(
      pipeline.run({ topic: "failing-test", projectDir }),
    ).rejects.toThrow('Pipeline failed at stage "TTS Synthesis"');
  });

  it("re-runs all stages with forceRestart", async () => {
    const config = createTestConfig({
      pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
    });

    const pipeline = new VideoPipeline(config);

    // Pre-create artifacts
    const projectDir = path.join(tmpDir, "forced-project");
    fs.mkdirSync(projectDir, { recursive: true });
    fs.writeFileSync(path.join(projectDir, "script.json"), "{}", "utf-8");

    const result = await pipeline.run({
      topic: "force-test",
      projectDir,
      forceRestart: true,
    });

    // Stage 1 should NOT be skipped since forceRestart is true
    expect(result.stages[0].status).toBe("completed");
  });

  it("generates correct artifact paths", async () => {
    const config = createTestConfig({
      pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
    });

    const pipeline = new VideoPipeline(config);

    const result = await pipeline.run({
      topic: "artifact-test",
    });

    // Check that artifact paths are set for completed/skipped stages
    expect(result.stages[0].artifactPath).toContain("script.json");
    // The project dir should contain the topic slug
    expect(result.projectDir).toContain("artifact-test");
  });

  it("calls progress callback for each stage", async () => {
    const config = createTestConfig({
      pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
    });

    const pipeline = new VideoPipeline(config);
    const progressMessages: string[] = [];

    await pipeline.run(
      { topic: "progress-test" },
      (stage, total, name, message) => {
        progressMessages.push(`[${stage}/${total}] ${name}: ${message}`);
      },
    );

    // Should have at least one progress message per stage
    expect(progressMessages.length).toBeGreaterThan(0);
    // First message should mention Stage 1
    expect(progressMessages[0]).toContain("[1/8]");
  });

  // -------------------------------------------------------------------------
  // Multi-format / render profile tests
  // -------------------------------------------------------------------------

  describe("multi-format export", () => {
    it("accepts renderProfile in PipelineRunConfig and passes dimensions to renderMedia", async () => {
      const config = createTestConfig({
        pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
      });

      const pipeline = new VideoPipeline(config);
      const { renderMedia } = await import("@remotion/renderer");

      // Clear any accumulated calls from previous tests
      (renderMedia as ReturnType<typeof vi.fn>).mockClear();

      const profile = {
        name: "1080p-portrait",
        displayName: "1080p Portrait",
        width: 1080,
        height: 1920,
        fps: 30,
        codec: "h264" as const,
        crf: 18,
        audioCodec: "aac" as const,
        audioBitrate: "320k",
        format: "mp4" as const,
      };

      await pipeline.run({
        topic: "profile-test",
        projectDir: path.join(tmpDir, "profile-project"),
        renderProfile: profile,
      });

      // renderMedia should have been called with portrait dimensions
      expect(renderMedia).toHaveBeenCalled();
      const callArgs = (renderMedia as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(callArgs.composition.width).toBe(1080);
      expect(callArgs.composition.height).toBe(1920);
    });

    it("uses vp9 codec when WebM profile is selected", async () => {
      const config = createTestConfig({
        pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
      });

      const pipeline = new VideoPipeline(config);
      const { renderMedia } = await import("@remotion/renderer");

      // Clear any accumulated calls from previous tests
      (renderMedia as ReturnType<typeof vi.fn>).mockClear();

      const webmProfile = {
        name: "webm-1080p",
        displayName: "WebM 1080p",
        width: 1920,
        height: 1080,
        fps: 30,
        codec: "vp9" as const,
        crf: 28,
        audioCodec: "aac" as const,
        audioBitrate: "320k",
        format: "webm" as const,
      };

      await pipeline.run({
        topic: "webm-test",
        projectDir: path.join(tmpDir, "webm-project"),
        renderProfile: webmProfile,
      });

      expect(renderMedia).toHaveBeenCalled();
      const callArgs = (renderMedia as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(callArgs.codec).toBe("vp9");
    });

    it("outputs outputPath with correct extension based on format", async () => {
      const config = createTestConfig({
        pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
      });

      const pipeline = new VideoPipeline(config);

      const webmProfile = {
        name: "webm-1080p",
        displayName: "WebM 1080p",
        width: 1920,
        height: 1080,
        fps: 30,
        codec: "vp9" as const,
        crf: 28,
        audioCodec: "aac" as const,
        audioBitrate: "320k",
        format: "webm" as const,
      };

      const result = await pipeline.run({
        topic: "format-ext-test",
        projectDir: path.join(tmpDir, "format-ext-project"),
        renderProfile: webmProfile,
      });

      expect(result.outputPath).toMatch(/\.webm$/);
    });

    it("defaults to 1080p-landscape profile when none specified", async () => {
      const config = createTestConfig({
        pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
      });

      const pipeline = new VideoPipeline(config);
      const { renderMedia } = await import("@remotion/renderer");

      // Clear accumulated calls from previous tests
      (renderMedia as ReturnType<typeof vi.fn>).mockClear();

      await pipeline.run({
        topic: "default-profile-test",
        projectDir: path.join(tmpDir, "default-profile-project"),
      });

      expect(renderMedia).toHaveBeenCalled();
      const callArgs = (renderMedia as ReturnType<typeof vi.fn>).mock.calls[0][0];
      // Default should be 1920x1080
      expect(callArgs.composition.width).toBe(1920);
      expect(callArgs.composition.height).toBe(1080);
      expect(callArgs.codec).toBe("h264");
    });

    it("outputs .mp4 extension when no profile is specified", async () => {
      const config = createTestConfig({
        pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
      });

      const pipeline = new VideoPipeline(config);

      const result = await pipeline.run({
        topic: "default-ext-test",
        projectDir: path.join(tmpDir, "default-ext-project"),
      });

      expect(result.outputPath).toMatch(/\.mp4$/);
    });
  });

  // -------------------------------------------------------------------------
  // Audio Mixing stage tests
  // -------------------------------------------------------------------------

  it("Audio Mix stage is called when bgmPath is provided", async () => {
    const config = createTestConfig({
      pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
    });

    const pipeline = new VideoPipeline(config);

    await pipeline.run({
      topic: "bgm-test",
      projectDir: path.join(tmpDir, "bgm-project"),
      bgmPath: "/tmp/bgm.mp3",
    });

    // Verify the Audio Mix stage completed
    const audioMixStage = (await pipeline.run({
      topic: "bgm-test-2",
      projectDir: path.join(tmpDir, "bgm-project-2"),
      bgmPath: "/tmp/bgm.mp3",
    })).stages[3];

    expect(audioMixStage.name).toBe("Audio Mixing");
    expect(audioMixStage.status).toBe("completed");
  });

  it("Audio Mix stage produces mixed.json artifact", async () => {
    const config = createTestConfig({
      pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
    });

    const pipeline = new VideoPipeline(config);

    const result = await pipeline.run({
      topic: "mix-artifact-test",
      projectDir: path.join(tmpDir, "mix-artifact-project"),
    });

    // Audio Mix stage should have completed and produced mixed.json
    const audioMixStage = result.stages[3];
    expect(audioMixStage.name).toBe("Audio Mixing");
    expect(audioMixStage.status).toBe("completed");
    expect(audioMixStage.artifactPath).toContain("mixed.json");

    // mixed.json should exist on disk
    expect(fs.existsSync(audioMixStage.artifactPath!)).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Speaker-based voice routing tests
  // -------------------------------------------------------------------------

  describe("speaker-based voice routing", () => {
    it("handles script with host_male speaker without errors", async () => {
      const projectDir = path.join(tmpDir, "male-speaker-test");
      fs.mkdirSync(path.join(projectDir, "audio"), { recursive: true });
      fs.writeFileSync(path.join(projectDir, "script.json"), JSON.stringify({
        title: "Male Speaker Test",
        topic: "male-speaker-test",
        segments: [
          { narration: "Hello from male host", visualDescription: "Scene", durationHint: 5, segmentType: "intro", speaker: "host_male" },
          { narration: "More from male", visualDescription: "Scene 2", durationHint: 5, segmentType: "code", speaker: "host_male" },
        ],
      }), "utf-8");

      const config = createTestConfig({
        pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
      });
      const pipeline = new VideoPipeline(config);
      const result = await pipeline.run({ topic: "male-speaker-test", projectDir });

      expect(result.stages[1].name).toBe("TTS Synthesis");
      expect(result.stages[1].status).toBe("completed");
    });

    it("handles script with alternating speakers without errors", async () => {
      const projectDir = path.join(tmpDir, "alt-speaker-test");
      fs.mkdirSync(path.join(projectDir, "audio"), { recursive: true });
      fs.writeFileSync(path.join(projectDir, "script.json"), JSON.stringify({
        title: "Alternating Speaker Test",
        topic: "alt-speaker-test",
        segments: [
          { narration: "Male opening", visualDescription: "Scene", durationHint: 5, segmentType: "intro", speaker: "host_male" },
          { narration: "Female response", visualDescription: "Scene 2", durationHint: 5, segmentType: "code", speaker: "host_female" },
          { narration: "Male closing", visualDescription: "Scene 3", durationHint: 5, segmentType: "summary", speaker: "host_male" },
        ],
      }), "utf-8");

      const config = createTestConfig({
        pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
      });
      const pipeline = new VideoPipeline(config);
      const result = await pipeline.run({ topic: "alt-speaker-test", projectDir });

      expect(result.stages[1].status).toBe("completed");
    });

    it("handles script without speaker field (backward compatibility)", async () => {
      const projectDir = path.join(tmpDir, "no-speaker-test");
      fs.mkdirSync(path.join(projectDir, "audio"), { recursive: true });
      fs.writeFileSync(path.join(projectDir, "script.json"), JSON.stringify({
        title: "No Speaker Test",
        topic: "no-speaker-test",
        segments: [
          { narration: "Standard narration", visualDescription: "Scene", durationHint: 5, segmentType: "intro" },
        ],
      }), "utf-8");

      const config = createTestConfig({
        pipeline: { outputDir: tmpDir, audioDir: path.join(tmpDir, "audio"), videoDir: tmpDir },
      });
      const pipeline = new VideoPipeline(config);
      const result = await pipeline.run({ topic: "no-speaker-test", projectDir });

      expect(result.stages[1].status).toBe("completed");
    });
  });
});
