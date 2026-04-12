import { describe, it, expect, vi, beforeEach } from "vitest";
import { ComponentSelector } from "../ComponentSelector";
import { LlmClient } from "../LlmClient";
import type { VideoScript } from "../schemas/VideoScriptSchema";
import { SceneListSchema } from "../schemas/SceneListSchema";
import { toJSONSchema } from "zod";

// ---------------------------------------------------------------------------
// Mock setup - hoisted so they're available during module evaluation
// ---------------------------------------------------------------------------

const mocks = vi.hoisted(() => ({
  chat: vi.fn(),
  healthCheck: vi.fn(),
  catalogToPromptText: vi.fn(),
  getCatalogEntry: vi.fn(),
}));

// Mock LlmClient entirely
vi.mock("../LlmClient", () => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- constructor mock
    LlmClient: function (this: any) {
      this.chat = mocks.chat;
      this.healthCheck = mocks.healthCheck;
    },
  };
});

// Mock componentCatalog functions (not the whole module, just the two we use)
vi.mock("../../components/new/componentCatalog", () => ({
  get componentCatalog() {
    return [];
  },
  catalogToPromptText: mocks.catalogToPromptText,
  getCatalogEntry: mocks.getCatalogEntry,
}));

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

const sampleScript: VideoScript = {
  title: "Ollama Guide",
  topic: "Ollama 本地部署指南",
  segments: [
    {
      narration: "欢迎来到 Ollama 教程",
      visualDescription: "Opening title with project name",
      durationHint: 5,
      segmentType: "intro",
    },
    {
      narration: "安装非常简单，只需一行命令",
      visualDescription: "Terminal showing npm install command",
      durationHint: 8,
      segmentType: "code",
    },
    {
      narration: "Ollama 支持 99% 的准确率",
      visualDescription: "Large accuracy metric",
      durationHint: 5,
      segmentType: "metric",
    },
  ],
};

// Valid SceneList JSON matching the sample script (3 segments)
const validSceneListJson = {
  scenes: [
    {
      segmentIndex: 0,
      componentName: "HeroTitle",
      props: { title: "Ollama Guide", subtitle: "本地部署指南" },
      // eslint-disable-next-line @remotion/non-pure-animation -- false positive: test data field
      transition: "fade",
    },
    {
      segmentIndex: 1,
      componentName: "CodeTerminal",
      props: { code: "npm install -g ollama", language: "bash" },
      // eslint-disable-next-line @remotion/non-pure-animation -- false positive: test data field
      transition: "slide",
    },
    {
      segmentIndex: 2,
      componentName: "MetricCard",
      props: { value: 99, suffix: "%", label: "Accuracy" },
    },
  ],
};

// FeatureCard catalog entry mock (the fallback component)
const featureCardEntry = {
  componentName: "FeatureCard",
  description: "Single feature showcase card",
  contentTypes: ["feature"],
  propsSchema: {
    parse: vi.fn((props: Record<string, unknown>) => props),
  },
  requiredProps: ["icon", "title", "description"],
  optionalProps: { delay: 0 },
  example: { icon: "zap", title: "Fast", description: "Quick" },
  isFallback: true,
};

// MetricCard catalog entry mock with strict props
const metricCardEntry = {
  componentName: "MetricCard",
  description: "Data metric display",
  contentTypes: ["metric"],
  propsSchema: {
    parse: vi.fn(),
  },
  requiredProps: ["value", "label"],
  optionalProps: { suffix: "", prefix: "", description: "", delay: 0 },
  example: { value: 99.9, suffix: "%", label: "Accuracy" },
  isFallback: false,
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("ComponentSelector", () => {
  let selector: ComponentSelector;

  beforeEach(() => {
    vi.clearAllMocks();

    const MockedLlmClient = vi.mocked(LlmClient);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- constructor mock
    const instance = new (MockedLlmClient as any)({
      baseUrl: "http://localhost:11434",
      model: "qwen3:30b",
      temperature: 0.3,
      maxRetries: 1,
    });
    selector = new ComponentSelector(instance);

    // Default: catalogToPromptText returns a predictable string
    mocks.catalogToPromptText.mockReturnValue("MOCK_CATALOG");

    // Default: getCatalogEntry returns a valid entry that passes props validation
    const defaultEntry = {
      componentName: "Default",
      propsSchema: { parse: vi.fn((p: unknown) => p) },
      example: {},
    };
    mocks.getCatalogEntry.mockReturnValue(defaultEntry);
  });

  // -------------------------------------------------------------------------
  // Core functionality
  // -------------------------------------------------------------------------

  it("select returns SceneList with correct segment count", async () => {
    mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));

    const result = await selector.select(sampleScript);

    expect(result.scenes).toHaveLength(3);
    expect(result.scenes[0].componentName).toBe("HeroTitle");
    expect(result.scenes[1].componentName).toBe("CodeTerminal");
    expect(result.scenes[2].componentName).toBe("MetricCard");
  });

  it("select passes catalogToPromptText in system prompt", async () => {
    mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));

    await selector.select(sampleScript);

    // Verify catalogToPromptText was called
    expect(mocks.catalogToPromptText).toHaveBeenCalled();

    // Verify system message contains catalog text
    const chatCall = mocks.chat.mock.calls[0];
    const messages = chatCall[0].messages;
    const systemMessage = messages.find(
      (m: { role: string }) => m.role === "system",
    );
    expect(systemMessage).toBeDefined();
    expect(systemMessage.content).toContain("MOCK_CATALOG");
  });

  it("select passes VideoScript JSON in user prompt", async () => {
    mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));

    await selector.select(sampleScript);

    const chatCall = mocks.chat.mock.calls[0];
    const messages = chatCall[0].messages;
    const userMessage = messages.find(
      (m: { role: string }) => m.role === "user",
    );
    expect(userMessage).toBeDefined();
    expect(userMessage.content).toContain("Ollama Guide");
    expect(userMessage.content).toContain("segments");
  });

  it("select passes z.toJSONSchema(SceneListSchema) as format", async () => {
    mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));

    await selector.select(sampleScript);

    const chatCall = mocks.chat.mock.calls[0];
    const formatArg = chatCall[0].format;
    const expectedSchema = toJSONSchema(SceneListSchema);
    expect(formatArg).toEqual(expectedSchema);
  });

  // -------------------------------------------------------------------------
  // Retry behavior
  // -------------------------------------------------------------------------

  it("select retries once on Zod validation failure", async () => {
    const invalidJson = { scenes: [] }; // fails .min(1)
    mocks.chat
      .mockResolvedValueOnce(JSON.stringify(invalidJson))
      .mockResolvedValueOnce(JSON.stringify(validSceneListJson));

    const result = await selector.select(sampleScript);

    expect(mocks.chat).toHaveBeenCalledTimes(2);
    expect(result.scenes).toHaveLength(3);

    // Verify second call includes error feedback
    const secondCallMessages = mocks.chat.mock.calls[1][0].messages;
    expect(secondCallMessages.length).toBeGreaterThan(2);
    const lastUserMessage =
      secondCallMessages[secondCallMessages.length - 1];
    expect(lastUserMessage.role).toBe("user");
    expect(lastUserMessage.content).toContain("validation");
  });

  it("select throws after max retries", async () => {
    const invalidJson = { scenes: [] };
    mocks.chat
      .mockResolvedValueOnce(JSON.stringify(invalidJson))
      .mockResolvedValueOnce(JSON.stringify(invalidJson));

    await expect(selector.select(sampleScript)).rejects.toThrow(
      "failed validation",
    );
  });

  // -------------------------------------------------------------------------
  // Fallback: invalid componentName -> FeatureCard
  // -------------------------------------------------------------------------

  it("fallback to FeatureCard when componentName not in catalog", async () => {
    const sceneListWithInvalidComponent = {
      scenes: [
        {
          segmentIndex: 0,
          componentName: "NonExistentComponent",
          props: { foo: "bar" },
        },
        {
          segmentIndex: 1,
          componentName: "AnotherBadComponent",
          props: { baz: 42 },
        },
        {
          segmentIndex: 2,
          componentName: "YetAnotherBad",
          props: { qux: true },
        },
      ],
    };

    mocks.chat.mockResolvedValueOnce(
      JSON.stringify(sceneListWithInvalidComponent),
    );

    // getCatalogEntry returns undefined for invalid names, FeatureCard entry for "FeatureCard"
    mocks.getCatalogEntry.mockImplementation((name: string) => {
      if (name === "FeatureCard") return featureCardEntry;
      return undefined;
    });

    const result = await selector.select(sampleScript);

    // All scenes should fall back to FeatureCard
    for (const scene of result.scenes) {
      expect(scene.componentName).toBe("FeatureCard");
      expect(scene.props).toHaveProperty("icon", "zap");
      expect(scene.props).toHaveProperty("title");
      expect(scene.props).toHaveProperty("description");
    }

    // First scene's title should be from narration
    expect(result.scenes[0].props.title).toBe(
      sampleScript.segments[0].narration.slice(0, 30),
    );
  });

  // -------------------------------------------------------------------------
  // Fallback: invalid props -> example props
  // -------------------------------------------------------------------------

  it("fallback to example props when props fail validation", async () => {
    const sceneListWithBadProps = {
      scenes: [
        {
          segmentIndex: 0,
          componentName: "MetricCard",
          props: { value: "not-a-number", label: "" },
        },
        {
          segmentIndex: 1,
          componentName: "MetricCard",
          props: { value: 50, label: "Speed" },
        },
        {
          segmentIndex: 2,
          componentName: "MetricCard",
          props: { value: 75, label: "Score" },
        },
      ],
    };

    mocks.chat.mockResolvedValueOnce(
      JSON.stringify(sceneListWithBadProps),
    );

    // MetricCard entry: first parse throws, others succeed
    let callCount = 0;
    const mockPropsSchema = {
      parse: vi.fn(() => {
        callCount++;
        if (callCount === 1) {
          throw new Error("Invalid props: value must be number");
        }
        return { value: 50, label: "Speed" };
      }),
    };
    const metricEntryWithStrictSchema = {
      ...metricCardEntry,
      propsSchema: mockPropsSchema,
    };

    mocks.getCatalogEntry.mockImplementation((name: string) => {
      if (name === "MetricCard") return metricEntryWithStrictSchema;
      return undefined;
    });

    const result = await selector.select(sampleScript);

    // First scene should have fallback example props
    expect(result.scenes[0].props).toEqual(metricEntryWithStrictSchema.example);
    // Second and third scenes keep their valid props
    expect(result.scenes[1].props).toEqual({ value: 50, label: "Speed" });
  });

  // -------------------------------------------------------------------------
  // Transition handling
  // -------------------------------------------------------------------------

  it("valid transition values pass through", async () => {
    mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));
    mocks.getCatalogEntry.mockImplementation(() => ({
      componentName: "Any",
      propsSchema: { parse: vi.fn((p: unknown) => p) },
      example: {},
    }));

    const result = await selector.select(sampleScript);

    expect(result.scenes[0].transition).toBe("fade");
    expect(result.scenes[1].transition).toBe("slide");
  });

  it("transition field is optional", async () => {
    mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));
    mocks.getCatalogEntry.mockImplementation(() => ({
      componentName: "Any",
      propsSchema: { parse: vi.fn((p: unknown) => p) },
      example: {},
    }));

    const result = await selector.select(sampleScript);

    // Third scene has no transition field
    expect(result.scenes[2].transition).toBeUndefined();
  });
});
