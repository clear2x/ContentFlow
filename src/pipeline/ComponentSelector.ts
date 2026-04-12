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
   * Validate and fix a single scene entry against the component catalog.
   *
   * - If componentName is not in catalog: fallback to FeatureCard
   * - If props fail validation for a valid component: fallback to example props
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

    // Component not in catalog -> fallback to FeatureCard
    if (!entry) {
      const segment = script.segments[scene.segmentIndex];
      return {
        segmentIndex: scene.segmentIndex,
        componentName: "FeatureCard",
        props: {
          icon: "zap",
          title: segment.narration.slice(0, 30),
          description: segment.visualDescription,
        },
      };
    }

    // Validate props against the component's schema
    try {
      entry.propsSchema.parse(scene.props);
      // Props are valid, return scene as-is
      return {
        segmentIndex: scene.segmentIndex,
        componentName: scene.componentName,
        props: scene.props,
        // eslint-disable-next-line @remotion/non-pure-animation -- false positive: data field, not animation
        ...(scene.transition !== undefined && { transition: scene.transition }),
      };
    } catch {
      // Props invalid -> replace with example props
      return {
        segmentIndex: scene.segmentIndex,
        componentName: scene.componentName,
        props: { ...entry.example },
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

        return {
          scenes: fixedScenes,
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
