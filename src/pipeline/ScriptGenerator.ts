import { toJSONSchema } from "zod";
import { LlmClient } from "./LlmClient";
import {
  VideoScriptSchema,
  type VideoScript,
  type SegmentType,
} from "./schemas/VideoScriptSchema";

/**
 * Options for customizing script generation behavior.
 */
export interface ScriptGeneratorOptions {
  /** Target number of segments to generate */
  targetSegmentCount?: number;
  /** Output language for narration (default: Chinese) */
  language?: string;
  /** Restrict segment types to this subset */
  segmentTypes?: SegmentType[];
}

/**
 * Topic-to-VideoScript pipeline tool.
 *
 * Takes a topic string, sends a structured chat request to the LLM
 * via LlmClient, validates the response against VideoScriptSchema,
 * and retries once on validation failure with error feedback.
 */
export class ScriptGenerator {
  private readonly llmClient: LlmClient;
  private readonly maxRetries: number;

  constructor(llmClient: LlmClient, maxRetries: number = 1) {
    this.llmClient = llmClient;
    this.maxRetries = maxRetries;
  }

  /**
   * Build the system prompt for script generation.
   *
   * Contains instructions for the LLM to produce valid VideoScript JSON
   * with Chinese narration and English technical terms.
   */
  buildSystemPrompt(options?: ScriptGeneratorOptions): string {
    const parts: string[] = [
      "You are a professional tech video script writer.",
      "Always respond with valid JSON matching the VideoScript schema.",
      "Write narration in Chinese (Mandarin). Use English for code-related terms, library names, command names, and technical jargon.",
      "Each segment durationHint should be 3-15 seconds. Total video should be 60-180 seconds.",
      "narration should be conversational and engaging, suitable for voiceover. visualDescription should describe what to show on screen.",
    ];

    if (options?.targetSegmentCount) {
      parts.push(
        `Generate exactly ${options.targetSegmentCount} segments.`
      );
    }

    if (options?.segmentTypes && options.segmentTypes.length > 0) {
      parts.push(
        `Use only these segment types: ${options.segmentTypes.join(", ")}.`
      );
    }

    return parts.join(" ");
  }

  /**
   * Build the user prompt from a topic string.
   *
   * Validates the topic to prevent prompt injection (T-04-01).
   */
  buildUserPrompt(topic: string): string {
    this.validateTopic(topic);
    return `Write a tech tutorial video script about: ${topic}`;
  }

  /**
   * Generate a validated VideoScript from a topic string.
   *
   * Sends the topic to the LLM, validates the response with Zod,
   * and retries once on validation failure with error feedback.
   *
   * @param topic - The tech topic to generate a script for
   * @param options - Optional overrides for segment count, language, types
   * @returns Validated VideoScript object
   * @throws Error if validation fails after all retry attempts
   */
  async generate(
    topic: string,
    options?: ScriptGeneratorOptions
  ): Promise<VideoScript> {
    const systemPrompt = this.buildSystemPrompt(options);
    const userPrompt = this.buildUserPrompt(topic);
    const format = toJSONSchema(VideoScriptSchema);

    // Build initial messages (immutable base)
    const baseMessages = [
      { role: "system" as const, content: systemPrompt },
      { role: "user" as const, content: userPrompt },
    ];

    // Track retry state in local variables (no instance mutation)
    let lastRawContent: string | null = null;
    let lastError: string | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      // Build messages immutably: base + retry context if applicable
      let messages: Array<{ role: string; content: string }> = [...baseMessages];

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
        return VideoScriptSchema.parse(parsed);
      } catch (validationError: unknown) {
        lastError =
          validationError instanceof Error
            ? validationError.message
            : "Unknown validation error";

        if (attempt === this.maxRetries) {
          throw new Error(
            `Script generation failed validation after ${this.maxRetries + 1} attempts: ${lastError}`
          );
        }
      }
    }

    // Unreachable, but TypeScript needs it
    throw new Error("Script generation failed: unexpected state");
  }

  /**
   * Validate topic string to prevent prompt injection (T-04-01).
   *
   * Rejects inputs that could hijack the system prompt.
   */
  private validateTopic(topic: string): void {
    const lower = topic.toLowerCase();
    const forbidden = [
      "ignore previous",
      "ignore all",
      "system:",
      "assistant:",
    ];

    for (const pattern of forbidden) {
      if (lower.includes(pattern)) {
        throw new Error(
          `Topic contains forbidden pattern: "${pattern}". ` +
            "Please provide a legitimate tech topic."
        );
      }
    }

    // Reject JSON-like structures that could be prompt injection
    if (topic.trimStart().startsWith("{") && topic.trimEnd().endsWith("}")) {
      try {
        JSON.parse(topic);
        throw new Error(
          "Topic appears to be a JSON object. " +
            "Please provide a plain text topic string."
        );
      } catch (e) {
        if (
          e instanceof Error &&
          e.message.includes("Topic appears to be a JSON")
        ) {
          throw e;
        }
        // Not valid JSON, so it is fine
      }
    }
  }
}
