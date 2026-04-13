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
  /** Source document content to base the script on (instead of free-form LLM generation) */
  sourceContent?: string;
  /** Generate podcast-style script with two alternating speakers */
  podcastMode?: boolean;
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
      "Each segment durationHint should be 5-30 seconds. Total video should be 300-600 seconds (5-10 minutes).",
      "narration should be in-depth and informative. Each segment must contain 3-8 sentences with concrete examples, code snippets, data comparisons, or real-world scenarios. Do NOT write surface-level introductions — show, don't tell. visualDescription should describe what to show on screen.",
      "When a segment contains structured data, include a 'visualData' field with one of these kinds:",
      '- { kind: "metric", label: "<label>", value: <number>, suffix: "<unit>" } — for data points, statistics, percentages',
      '- { kind: "code", language: "<bash|json|javascript|typescript>", code: "<code string>" } — for code demonstrations',
      '- { kind: "table", headers: ["col1", "col2"], rows: [["val1", "val2"]] } — for comparisons and tabular data',
      '- { kind: "heading", text: "<heading text>" } — for section titles or key takeaways',
      "Only include visualData when the segment has actual structured data. Do not force it on every segment.",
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

    if (options?.podcastMode) {
      parts.push(
        "FORMAT: Podcast-style dual-host conversation.",
        "Two hosts alternate speaking: host_male (男) and host_female (女).",
        "Each segment's narration MUST start with speaker prefix: 男： for host_male, 女： for host_female.",
        "Include opinion clashes, follow-up questions, humor, and natural interaction between hosts.",
        "Each segment MUST have a 'speaker' field set to either 'host_male' or 'host_female'.",
        "Speakers should alternate — avoid 3+ consecutive segments from the same speaker.",
        "The top-level object MUST include a 'speakers' field: { \"male\": \"<male host name>\", \"female\": \"<female host name>\" }.",
        "Choose creative Chinese names for the two hosts.",
        "CRITICAL: Generate 20-30 segments. Each segment narration MUST be 3-6 sentences with concrete examples, data, or code. durationHint should be 15-40 seconds per segment. Total video MUST be 300-600 seconds.",
        "MANDATORY: Every segment narration MUST be at least 80 characters long (after the speaker prefix). NEVER write short interjections like '对' or '没错'. If a host agrees or reacts, they must ALSO make a new substantive point with examples or data in the SAME segment.",
        "Each host turn should be a substantial point with evidence, examples, or analysis. Combine reactions with new content in one segment.",
      );
    }

    return parts.join(" ");
  }

  /**
   * Build the user prompt from a topic string and optional source content.
   *
   * When sourceContent is provided, the script is based on that content
   * rather than letting the LLM freely invent facts.
   * Validates the topic to prevent prompt injection (T-04-01).
   */
  buildUserPrompt(topic: string, sourceContent?: string): string {
    this.validateTopic(topic);

    if (sourceContent && sourceContent.trim().length > 0) {
      return [
        `Write a tech tutorial video script based on the following document about "${topic}".`,
        `The script MUST accurately reflect the facts, data, and details from the document below.`,
        `Do NOT invent or fabricate any information. Only use what is in the document.`,
        ``,
        `--- BEGIN SOURCE DOCUMENT ---`,
        sourceContent,
        `--- END SOURCE DOCUMENT ---`,
      ].join("\n");
    }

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
    const userPrompt = this.buildUserPrompt(topic, options?.sourceContent);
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
