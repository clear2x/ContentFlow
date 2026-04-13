import { toJSONSchema } from "zod";
import { LlmClient } from "./LlmClient";
import type { VideoScript } from "./schemas/VideoScriptSchema";
import { SceneListSchema } from "./schemas/SceneListSchema";
import {
  catalogToPromptText,
  getCatalogEntry,
} from "../components/new/componentCatalog";
import type { SceneList } from "./schemas/SceneListSchema";

/**
 * LLM-driven component selection pipeline tool.
 *
 * Takes a VideoScript and component catalog, sends a single LLM call,
 * and outputs a validated SceneList mapping each segment to a component
 * with configured props.
 */
export class ComponentSelector {
  private readonly llmClient: LlmClient;
  private readonly maxRetries: number;

  /** Maps a component to a suitable visual alternative for diversity enforcement. */
  private static readonly ALTERNATIVE_COMPONENT_MAP: Record<string, string> = {
    "MetricCard": "MetricRow",
    "MetricRow": "MetricCard",
    "FeatureCard": "AnimatedList",
    "AnimatedList": "FeatureCard",
    "FeatureGrid": "AnimatedList",
    "CodeTerminal": "TypewriterScene",
    "TypewriterScene": "CodeTerminal",
    "ComparisonCards": "DataTable",
    "DataTable": "ComparisonCards",
    "HighlightQuote": "CommentBubble",
    "CommentBubble": "HighlightQuote",
    "CausalGraph": "KnowledgeWeb",
    "KnowledgeWeb": "CausalGraph",
    "BarChart": "LineChart",
    "LineChart": "BarChart",
    "EvolutionTree": "ProcessFlow",
    "ProcessFlow": "EvolutionTree",
  };

  constructor(llmClient: LlmClient, maxRetries: number = 1) {
    this.llmClient = llmClient;
    this.maxRetries = maxRetries;
  }

  /**
   * Build the system prompt containing catalog text and selection instructions.
   */
  private buildSystemPrompt(): string {
    return [
      "You are a video production assistant. Your task is to select the best visual component for each segment of a video script.",
      "",
      "## Available Components",
      catalogToPromptText(),
      "",
      "## Rules",
      "1. For each segment, choose the most appropriate component from the catalog above.",
      "2. Fill in the component's required props based on the segment's narration and visualDescription.",
      "3. Match segmentType to component contentTypes when possible.",
      '4. Output a JSON object with a "scenes" array. Each scene must have: segmentIndex (0-based), componentName, props (object), and optionally transition ("fade"|"slide"|"wipe"|"curtain"|"zoom").',
      "5. The number of scenes must exactly match the number of segments.",
      "6. Props must match the component's schema exactly. Use the example as a guide.",
      "7. When a segment has a 'visualData' field, use the structured data to generate precise component props: metric kind -> MetricCard/MetricRow with real value/label/suffix; code kind -> CodeTerminal with actual code/language; table kind -> DataTable with headers/rows; heading kind -> SectionTitle/HeroTitle with text.",
      "8. NEVER use default/placeholder values. For MetricCard, always provide a meaningful non-zero value. For FeatureCard/FeatureGrid, always provide non-empty descriptions. If the segment does not contain specific data, infer reasonable values from the narration context.",
      "9. Do NOT use the same component type for consecutive scenes. Vary the visual presentation to keep the video engaging.",
    ].join("\n");
  }

  /**
   * Build the user prompt from a VideoScript.
   */
  private buildUserPrompt(script: VideoScript): string {
    return (
      "Select components for this video script:\n\n" +
      JSON.stringify(script, null, 2)
    );
  }

  /**
   * Build fallback props from a script segment when LLM-provided props fail validation.
   *
   * Generates contextually appropriate props based on segment narration
   * and visual description, rather than using hardcoded examples.
   */
  private buildFallbackProps(
    componentName: string,
    segment: VideoScript["segments"][number],
  ): Record<string, unknown> {
    // VISUAL-02: Use structured visualData when available (per D-05)
    const vd = segment.visualData;
    if (vd) {
      switch (vd.kind) {
        case "metric":
          if (componentName === "MetricCard") {
            return { value: vd.value, suffix: vd.suffix ?? "", label: vd.label };
          }
          if (componentName === "MetricRow") {
            return { metrics: [{ value: vd.value, label: vd.label, suffix: vd.suffix ?? "" }] };
          }
          break;
        case "code":
          if (componentName === "CodeTerminal") {
            return { code: vd.code, language: vd.language, typingSpeed: 1 };
          }
          break;
        case "table":
          if (componentName === "DataTable") {
            return {
              columns: vd.headers.map((h, i) => ({ key: `col-${i}`, title: h })),
              data: vd.rows.map(row =>
                Object.fromEntries(row.map((val, i) => [`col-${i}`, val]))
              ),
            };
          }
          break;
        case "heading":
          if (componentName === "SectionTitle") {
            return { title: vd.text };
          }
          if (componentName === "HeroTitle") {
            return { title: vd.text, subtitle: segment.visualDescription.slice(0, 40) };
          }
          break;
      }
      // visualData kind did not match component -- fall through to text-based fallback below
    }

    // Existing text-based fallback (unchanged)
    const shortTitle = segment.narration.slice(0, 30).replace(/[，。！？、；：""''【】（）、]/g, " ").trim();
    const description = segment.visualDescription.slice(0, 80);

    switch (componentName) {
      case "HeroTitle":
        return {
          title: shortTitle,
          subtitle: description.slice(0, 40),
          tags: [],
        };
      case "SectionTitle":
        return {
          title: shortTitle,
          sectionNumber: 1,
          description,
        };
      case "CodeTerminal":
        return {
          code: segment.narration,
          language: "bash",
          typingSpeed: 1,
        };
      case "AnimatedList":
        return {
          items: [
            { title: shortTitle, description, icon: "zap" },
          ],
          variant: "card",
        };
      case "FeatureCard":
        return {
          icon: "zap",
          title: shortTitle,
          description,
        };
      case "FeatureGrid":
        return {
          features: [{ icon: "zap", title: shortTitle, description }],
          columns: 2,
        };
      case "MetricCard":
        return {
          value: 0,
          suffix: "",
          label: shortTitle,
        };
      case "MetricRow":
        return {
          metrics: [{ value: 0, label: shortTitle }],
        };
      case "ComparisonCards":
        return {
          title: shortTitle,
          items: [
            { label: "A", description: description.slice(0, 30), color: "primary" },
            { label: "B", description: description.slice(30, 60) || "N/A", color: "success" },
          ],
        };
      case "ProcessFlow":
        return {
          title: shortTitle,
          steps: [
            { label: "Step 1", status: "complete" },
            { label: "Step 2", status: "active" },
            { label: "Step 3", status: "pending" },
          ],
        };
      case "ProductIntro":
        return {
          index: 1,
          product: {
            category: "",
            name: shortTitle,
            subtitle: description.slice(0, 40),
            tags: [],
          },
          variant: "icon",
        };
      case "TypewriterScene":
        return {
          text: segment.narration,
          title: shortTitle,
          speed: 2,
        };
      case "CommentBubble":
        return {
          text: segment.narration.slice(0, 60),
          startFrame: 10,
          variant: "highlight",
        };
      case "DataTable":
        return {
          columns: [{ key: "name", title: "Name" }],
          data: [{ name: shortTitle }],
        };
      case "HighlightQuote":
        return {
          quote: segment.narration.slice(0, 60),
          source: "",
          variant: "primary",
        };
      case "CausalGraph":
        return {
          title: shortTitle,
          nodes: [{ id: "1", label: shortTitle.slice(0, 10), color: "primary" }],
          edges: [],
        };
      case "KnowledgeWeb":
        return {
          title: shortTitle,
          centerNode: { id: "0", label: shortTitle.slice(0, 10) },
          surroundingNodes: [],
          connections: [],
        };
      case "EvolutionTree":
        return {
          title: shortTitle,
          stages: [{ year: "2026", name: shortTitle.slice(0, 15) }],
        };
      default:
        return { title: shortTitle, description };
    }
  }

  /**
   * Check if props contain known-bad default values that indicate low quality.
   */
  private hasLowQualityProps(
    componentName: string,
    props: Record<string, unknown>,
    segment: VideoScript["segments"][number],
  ): boolean {
    switch (componentName) {
      case "MetricCard":
        if (props.value === 0 && segment.visualData?.kind !== "metric") {
          return true;
        }
        break;
      case "MetricRow":
        if (Array.isArray(props.metrics) && props.metrics.every((m: Record<string, unknown>) => m.value === 0)) {
          return true;
        }
        break;
      case "FeatureCard":
        if (typeof props.description === "string" && props.description.trim().length === 0) {
          return true;
        }
        break;
      case "FeatureGrid":
        if (Array.isArray(props.features) && props.features.some((f: Record<string, unknown>) => typeof f.description === "string" && f.description.trim().length === 0)) {
          return true;
        }
        break;
    }
    return false;
  }

  /**
   * Post-process scene list to ensure no two consecutive scenes use the same component.
   */
  private enforceDiversity(
    scenes: Array<{
      segmentIndex: number;
      componentName: string;
      props: Record<string, unknown>;
      transition?: string;
    }>,
    script: VideoScript,
  ): Array<{
    segmentIndex: number;
    componentName: string;
    props: Record<string, unknown>;
    transition?: string;
  }> {
    const result = [...scenes];

    for (let i = 1; i < result.length; i++) {
      if (result[i].componentName === result[i - 1].componentName) {
        const alternative = ComponentSelector.ALTERNATIVE_COMPONENT_MAP[result[i].componentName];

        if (alternative) {
          const segment = script.segments[result[i].segmentIndex];
          result[i] = {
            ...result[i],
            componentName: alternative,
            props: this.buildFallbackProps(alternative, segment),
          };
        }
      }
    }

    return result;
  }

  /**
   * Validate and fix a single scene entry against the component catalog.
   *
   * - If componentName is not in catalog: fallback to FeatureCard
   * - If props fail validation for a valid component: build props from segment content
   */
  private validateAndFixScene(
    scene: {
      segmentIndex: number;
      componentName: string;
      props: Record<string, unknown>;
      transition?: string;
    },
    script: VideoScript,
  ): {
    segmentIndex: number;
    componentName: string;
    props: Record<string, unknown>;
    transition?: string;
  } {
    const entry = getCatalogEntry(scene.componentName);
    const segment = script.segments[scene.segmentIndex];

    // Component not in catalog -> fallback to FeatureCard
    if (!entry) {
      return {
        segmentIndex: scene.segmentIndex,
        componentName: "FeatureCard",
        props: this.buildFallbackProps("FeatureCard", segment),
      };
    }

    // Validate props against the component's schema
    try {
      entry.propsSchema.parse(scene.props);
      // Quality gate: check for known-bad default values
      if (this.hasLowQualityProps(scene.componentName, scene.props, segment)) {
        return {
          segmentIndex: scene.segmentIndex,
          componentName: scene.componentName,
          props: this.buildFallbackProps(scene.componentName, segment),
          // eslint-disable-next-line @remotion/non-pure-animation -- false positive: data field, not animation
          ...(scene.transition !== undefined && { transition: scene.transition }),
        };
      }
      // Props are valid and high quality, return scene as-is
      return {
        segmentIndex: scene.segmentIndex,
        componentName: scene.componentName,
        props: scene.props,
        // eslint-disable-next-line @remotion/non-pure-animation -- false positive: data field, not animation
        ...(scene.transition !== undefined && { transition: scene.transition }),
      };
    } catch {
      // Props invalid -> build contextual fallback from segment content
      return {
        segmentIndex: scene.segmentIndex,
        componentName: scene.componentName,
        props: this.buildFallbackProps(scene.componentName, segment),
        // eslint-disable-next-line @remotion/non-pure-animation -- false positive: data field, not animation
        ...(scene.transition !== undefined && { transition: scene.transition }),
      };
    }
  }

  /**
   * Select components for each segment of a VideoScript.
   *
   * Sends a single LLM call with catalog + script, validates the response
   * with Zod, and retries once on validation failure with error feedback.
   *
   * @param script - The VideoScript to select components for
   * @returns Validated SceneList with component assignments
   * @throws Error if validation fails after all retry attempts
   */
  async select(script: VideoScript): Promise<SceneList> {
    const systemPrompt = this.buildSystemPrompt();
    const userPrompt = this.buildUserPrompt(script);
    const format = toJSONSchema(SceneListSchema);

    const baseMessages = [
      { role: "system" as const, content: systemPrompt },
      { role: "user" as const, content: userPrompt },
    ];

    let lastRawContent: string | null = null;
    let lastError: string | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      let messages: Array<{ role: string; content: string }> = [
        ...baseMessages,
      ];

      if (attempt > 0 && lastRawContent !== null && lastError !== null) {
        messages = [
          ...messages,
          { role: "assistant", content: lastRawContent },
          {
            role: "user",
            content: `Your previous response failed validation: ${lastError}. Please fix and return valid JSON.`,
          },
        ];
      }

      const content = await this.llmClient.chat({
        messages,
        format,
        temperature: 0.3,
      });

      lastRawContent = content;

      try {
        const parsed = JSON.parse(content);
        const sceneList = SceneListSchema.parse(parsed);

        // Validate and fix each scene against the catalog
        const fixedScenes = sceneList.scenes.map((scene) =>
          this.validateAndFixScene(scene, script),
        ) as typeof sceneList.scenes;

        // VISUAL-03: Ensure no consecutive scenes use the same component
        const diverseScenes = this.enforceDiversity(fixedScenes, script);

        return {
          scenes: diverseScenes,
        };
      } catch (validationError: unknown) {
        lastError =
          validationError instanceof Error
            ? validationError.message
            : "Unknown validation error";

        if (attempt === this.maxRetries) {
          throw new Error(
            `Component selection failed validation after ${this.maxRetries + 1} attempts: ${lastError}`,
          );
        }
      }
    }

    // Unreachable, but TypeScript needs it
    throw new Error("Component selection failed: unexpected state");
  }
}
