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
      visualData: { kind: "metric", label: "Accuracy", value: 99, suffix: "%" },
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

    // All scenes should fall back to FeatureCard or AnimatedList (diversity enforcement)
    const validComponents = ["FeatureCard", "AnimatedList"];
    for (const scene of result.scenes) {
      expect(validComponents).toContain(scene.componentName);
    }
    // First scene is FeatureCard (no consecutive constraint for the first)
    expect(result.scenes[0].componentName).toBe("FeatureCard");
    expect(result.scenes[0].props).toHaveProperty("icon", "zap");
    expect(result.scenes[0].props).toHaveProperty("title");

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

    // First scene should have fallback props from segment content (no visualData on segment 0)
    // New fallback extracts a number from narration or uses a plausible default (85)
    expect(result.scenes[0].props).toHaveProperty("value");
    expect(result.scenes[0].props).toHaveProperty("suffix");
    expect(result.scenes[0].props).toHaveProperty("label");
    expect(typeof (result.scenes[0].props as Record<string, unknown>).value).toBe("number");
    expect((result.scenes[0].props as Record<string, unknown>).value).not.toBe(0);
    // Second scene: was MetricCard with valid props, but diversity enforcement
    // converts it to MetricRow since consecutive MetricCards are not allowed
    expect(result.scenes[1].componentName).toBe("MetricRow");
    expect(result.scenes[1].props).toHaveProperty("metrics");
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

  // -------------------------------------------------------------------------
  // visualData-driven fallback props
  // -------------------------------------------------------------------------

  const sampleScriptWithAllVisualData: VideoScript = {
    title: "Test",
    topic: "Test topic",
    segments: [
      { narration: "A metric", visualDescription: "metric display", durationHint: 5, segmentType: "metric",
        visualData: { kind: "metric", label: "Speed", value: 42, suffix: "ms" } },
      { narration: "Some code", visualDescription: "code demo", durationHint: 8, segmentType: "code",
        visualData: { kind: "code", language: "bash", code: "npm install -g ollama" } },
      { narration: "A table", visualDescription: "comparison table", durationHint: 10, segmentType: "comparison",
        visualData: { kind: "table", headers: ["Tool", "Speed"], rows: [["Ollama", "Fast"], ["Docker", "Slow"]] } },
      { narration: "A heading", visualDescription: "section title", durationHint: 5, segmentType: "intro",
        visualData: { kind: "heading", text: "Getting Started" } },
    ],
  };

  describe("buildFallbackProps with visualData", () => {
    it("uses metric visualData for MetricCard", () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).buildFallbackProps("MetricCard", sampleScriptWithAllVisualData.segments[0]);
      expect(result).toEqual({ value: 42, suffix: "ms", label: "Speed" });
    });

    it("uses metric visualData for MetricRow", () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).buildFallbackProps("MetricRow", sampleScriptWithAllVisualData.segments[0]);
      expect(result).toEqual({ metrics: [{ value: 42, label: "Speed", suffix: "ms" }] });
    });

    it("uses code visualData for CodeTerminal", () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).buildFallbackProps("CodeTerminal", sampleScriptWithAllVisualData.segments[1]);
      expect(result).toEqual({ code: "npm install -g ollama", language: "bash", typingSpeed: 1 });
    });

    it("uses table visualData for DataTable", () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).buildFallbackProps("DataTable", sampleScriptWithAllVisualData.segments[2]);
      expect(result.columns).toHaveLength(2);
      expect(result.columns[0].key).toBe("col-0");
      expect(result.columns[1].key).toBe("col-1");
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual({ "col-0": "Ollama", "col-1": "Fast" });
    });

    it("uses heading visualData for SectionTitle", () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).buildFallbackProps("SectionTitle", sampleScriptWithAllVisualData.segments[3]);
      expect(result).toEqual({ title: "Getting Started" });
    });

    it("uses heading visualData for HeroTitle", () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).buildFallbackProps("HeroTitle", sampleScriptWithAllVisualData.segments[3]);
      expect(result.title).toBe("Getting Started");
      expect(result.subtitle).toBe(sampleScriptWithAllVisualData.segments[3].visualDescription.slice(0, 40));
    });

    it("falls back to text when visualData kind mismatches component", () => {
      // Metric visualData but requesting CodeTerminal
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).buildFallbackProps("CodeTerminal", sampleScriptWithAllVisualData.segments[0]);
      // Fallback generates pseudo-code, not raw narration
      expect(result.code).toBeTruthy();
      expect(typeof result.code).toBe("string");
      expect(result.language).toBe("python");
    });

    it("falls back to text when no visualData", () => {
      // segment 0 of original sampleScript has no visualData
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).buildFallbackProps("MetricCard", sampleScript.segments[0]);
      // New fallback extracts numbers from narration or uses plausible default (85)
      expect(typeof result.value).toBe("number");
      expect(result.value).toBeGreaterThan(0);
      expect(result.label).toBeTruthy();
    });

    it("system prompt includes component-specific requirements", async () => {
      mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));
      await selector.select(sampleScript);
      const chatCall = mocks.chat.mock.calls[0];
      const messages = chatCall[0].messages;
      const systemMessage = messages.find((m: { role: string }) => m.role === "system");
      expect(systemMessage.content).toContain("Component-Specific Requirements");
    });
  });

  describe("visualData-driven fallback in full select() flow", () => {
    it("select uses visualData for fallback props when LLM props fail validation", async () => {
      const sceneListWithBadMetricProps = {
        scenes: [
          {
            segmentIndex: 0,
            componentName: "MetricCard",
            props: { value: "INVALID", label: "" },
          },
        ],
      };

      mocks.chat.mockResolvedValueOnce(JSON.stringify(sceneListWithBadMetricProps));

      const scriptWithMetric: VideoScript = {
        title: "Test",
        topic: "Test",
        segments: [
          {
            narration: "Speed is 42ms",
            visualDescription: "metric",
            durationHint: 5,
            segmentType: "metric",
            visualData: { kind: "metric", label: "Speed", value: 42, suffix: "ms" },
          },
        ],
      };

      const strictMetricEntry = {
        ...metricCardEntry,
        propsSchema: {
          parse: vi.fn(() => {
            throw new Error("value must be number");
          }),
        },
      };

      mocks.getCatalogEntry.mockImplementation((name: string) => {
        if (name === "MetricCard") return strictMetricEntry;
        return undefined;
      });

      const result = await selector.select(scriptWithMetric);

      expect(result.scenes[0].componentName).toBe("MetricCard");
      expect(result.scenes[0].props).toEqual({
        value: 42,
        suffix: "ms",
        label: "Speed",
      });
    });
  });

  // -------------------------------------------------------------------------
  // Props quality enforcement (VISUAL-01)
  // -------------------------------------------------------------------------

  describe("props quality enforcement", () => {
    it("system prompt contains NEVER use default instruction", async () => {
      mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));
      await selector.select(sampleScript);
      const chatCall = mocks.chat.mock.calls[0];
      const messages = chatCall[0].messages;
      const systemMessage = messages.find((m: { role: string }) => m.role === "system");
      expect(systemMessage.content).toContain("NEVER");
    });

    it("system prompt contains no consecutive same component instruction", async () => {
      mocks.chat.mockResolvedValueOnce(JSON.stringify(validSceneListJson));
      await selector.select(sampleScript);
      const chatCall = mocks.chat.mock.calls[0];
      const messages = chatCall[0].messages;
      const systemMessage = messages.find((m: { role: string }) => m.role === "system");
      expect(systemMessage.content).toContain("consecutive");
    });

    it("hasLowQualityProps returns true for MetricCard value=0 without visualData", () => {
      const segment = sampleScript.segments[0]; // no visualData
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).hasLowQualityProps("MetricCard", { value: 0, label: "Test" }, segment);
      expect(result).toBe(true);
    });

    it("hasLowQualityProps returns false for MetricCard value=0 WITH metric visualData", () => {
      const segment = { ...sampleScript.segments[2] }; // has metric visualData
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).hasLowQualityProps("MetricCard", { value: 0, label: "Test" }, segment);
      expect(result).toBe(false);
    });

    it("hasLowQualityProps returns true for FeatureCard with empty description", () => {
      const segment = sampleScript.segments[0];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).hasLowQualityProps("FeatureCard", { icon: "zap", title: "Test", description: "" }, segment);
      expect(result).toBe(true);
    });

    it("select replaces low-quality props with fallback", async () => {
      const sceneListWithZeroMetric = {
        scenes: [
          {
            segmentIndex: 0,
            componentName: "MetricCard",
            props: { value: 0, label: "Test" },
          },
        ],
      };

      mocks.chat.mockResolvedValueOnce(JSON.stringify(sceneListWithZeroMetric));

      mocks.getCatalogEntry.mockImplementation((name: string) => {
        if (name === "MetricCard") return metricCardEntry;
        return undefined;
      });

      const result = await selector.select(sampleScript);

      // Should replace value=0 with fallback props (text-based since no visualData on segment 0)
      expect(result.scenes[0].props.label).not.toBe("Test");
      expect(result.scenes[0].componentName).toBe("MetricCard");
    });
  });

  // -------------------------------------------------------------------------
  // Component diversity enforcement (VISUAL-03)
  // -------------------------------------------------------------------------

  describe("component diversity enforcement", () => {
    it("enforceDiversity replaces consecutive duplicates", () => {
      const scenes = [
        { segmentIndex: 0, componentName: "MetricCard", props: { value: 99 } },
        { segmentIndex: 1, componentName: "MetricCard", props: { value: 50 } },
        { segmentIndex: 2, componentName: "HeroTitle", props: { title: "Test" } },
      ];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).enforceDiversity(scenes, sampleScript);
      expect(result[0].componentName).toBe("MetricCard");
      expect(result[1].componentName).toBe("MetricRow");
      expect(result[2].componentName).toBe("HeroTitle");
    });

    it("enforceDiversity leaves non-duplicate scenes unchanged", () => {
      const scenes = [
        { segmentIndex: 0, componentName: "HeroTitle", props: {} },
        { segmentIndex: 1, componentName: "CodeTerminal", props: {} },
        { segmentIndex: 2, componentName: "MetricCard", props: {} },
      ];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).enforceDiversity(scenes, sampleScript);
      expect(result[0].componentName).toBe("HeroTitle");
      expect(result[1].componentName).toBe("CodeTerminal");
      expect(result[2].componentName).toBe("MetricCard");
    });

    it("enforceDiversity handles triple duplicates", () => {
      const scenes = [
        { segmentIndex: 0, componentName: "FeatureCard", props: {} },
        { segmentIndex: 1, componentName: "FeatureCard", props: {} },
        { segmentIndex: 2, componentName: "FeatureCard", props: {} },
      ];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private method
      const result = (selector as any).enforceDiversity(scenes, sampleScript);
      // First stays, second becomes AnimatedList, third: AnimatedList != FeatureCard so stays
      expect(result[0].componentName).toBe("FeatureCard");
      expect(result[1].componentName).toBe("AnimatedList");
      expect(result[2].componentName).toBe("FeatureCard");
    });

    it("ALTERNATIVE_COMPONENT_MAP has at least 16 entries", () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- testing private property
      const map = (selector.constructor as any).ALTERNATIVE_COMPONENT_MAP;
      expect(Object.keys(map).length).toBeGreaterThanOrEqual(16);
    });

    it("select produces no consecutive duplicate componentNames", async () => {
      const sceneListWithDuplicates = {
        scenes: [
          { segmentIndex: 0, componentName: "HeroTitle", props: { title: "Intro" } },
          { segmentIndex: 1, componentName: "CodeTerminal", props: { code: "test" } },
          { segmentIndex: 2, componentName: "CodeTerminal", props: { code: "test2" } },
        ],
      };

      mocks.chat.mockResolvedValueOnce(JSON.stringify(sceneListWithDuplicates));

      mocks.getCatalogEntry.mockImplementation((name: string) => {
        if (name === "HeroTitle" || name === "CodeTerminal" || name === "TypewriterScene") {
          return {
            componentName: name,
            propsSchema: { parse: vi.fn((p: unknown) => p) },
            example: {},
          };
        }
        return undefined;
      });

      const result = await selector.select(sampleScript);

      for (let i = 1; i < result.scenes.length; i++) {
        expect(result.scenes[i].componentName).not.toBe(result.scenes[i - 1].componentName);
      }
    });
  });
});
