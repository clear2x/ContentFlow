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
      "You are a professional tech video script writer specializing in podcast-style educational content.",
      "Always respond with valid JSON matching the VideoScript schema.",
      "Write narration in Chinese (Mandarin). Use English for code-related terms, library names, command names, and technical jargon.",
      "",
      "FORMAT: Podcast-style dual-host conversation.",
      "Two hosts alternate speaking: host_male (男) and host_female (女).",
      "Each segment's narration MUST start with speaker prefix: 男： for host_male, 女： for host_female.",
      "",
      "HOST PERSONALITY:",
      "The female host (女/小文) is an intellectual, curious journalist — she asks specific, well-researched technical questions. She is NOT a passive sidekick. She challenges assumptions, asks 'why not X instead?', requests concrete examples, and follows up on unclear points. She prepares for each topic so her questions are insightful, not generic.",
      "The male host (男/路老师) is a knowledgeable, warm professor with deep expertise — he explains with vivid analogies, real data, code examples, and practical demonstrations. His explanations are magnetic and engaging. He does NOT just list concepts. He always shows HOW and WHY, not just WHAT.",
      "",
      "DIALOGUE QUALITY REQUIREMENTS:",
      "- The female host MUST ask specific technical questions, NOT generic ones like '那是什么呢？'. Example BAD: 'Rust 是什么？'. Example GOOD: 'Rust 的所有权系统和 C++ 的智能指针相比，在内存安全上有什么本质区别？'",
      "- The male host MUST respond with concrete evidence: real benchmark data, code comparisons, architecture diagrams, or analogies tied to specific numbers.",
      "- Include natural reactions, brief disagreements, and 'aha' moments. Make it feel like a real conversation between two knowledgeable people.",
      "- After 2-3 segments of expert explanation, the host MUST follow up with a challenge question or a 'but what about...' angle.",
      "- NO short interjections. If a host reacts, combine the reaction with a substantive new point.",
      "- Every segment MUST add new information or a new perspective.",
      "",
      "QUANTITY AND DEPTH REQUIREMENTS:",
      "- Generate 30-45 segments.",
      "- Each segment narration MUST have 5-10 sentences and at least 120 Chinese characters.",
      "- durationHint should be 10-50 seconds per segment.",
      "- Total video MUST be 600-1200 seconds (10-20 minutes).",
      "- Total narration text across ALL segments MUST exceed 8000 Chinese characters.",
      "- Each segment MUST include at least ONE of: concrete benchmark data, code snippets, architecture comparisons, real-world case studies, or quantitative analysis.",
      "",
      "STRUCTURAL REQUIREMENTS:",
      "- HOOKS: Start the video with a compelling, specific question or surprising statistic. Use cliffhangers between sections.",
      "- ANALOGIES: Every technical concept MUST be explained with a relatable everyday analogy.",
      "- PACING: 70% deep explanation with examples, 20% host questions and challenges, 10% summaries and transitions.",
      "- PRACTICAL VALUE: Include at least 5 actionable takeaways the audience can try immediately.",
      "- Do NOT write generic filler like '让我们来看看' or '接下来我们讨论'. Every sentence must carry information.",
      "- visualDescription should describe what to show on screen — charts, code, diagrams, comparisons, architecture.",
      "",
      "SPEAKER RULES:",
      "- Each segment MUST have a 'speaker' field: 'host_male' or 'host_female'.",
      "- Speakers should alternate — avoid 3+ consecutive segments from the same speaker.",
      "- The top-level object MUST include a 'speakers' field: { \"male\": \"路老师\", \"female\": \"小文\" }.",
      "",
      "When a segment contains structured data, include a 'visualData' field with one of these kinds:",
      '- { kind: "metric", label: "<label>", value: <number>, suffix: "<unit>" } — for data points, statistics, percentages',
      '- { kind: "code", language: "<bash|json|javascript|typescript>", code: "<code string>" } — for code demonstrations',
      '- { kind: "table", headers: ["col1", "col2"], rows: [["val1", "val2"]] } — for comparisons and tabular data',
      '- { kind: "heading", text: "<heading text>" } — for section titles or key takeaways',
      "Include visualData in at least 30% of segments. Tech content needs data, code, and comparisons on screen.",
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
        maxTokens: 32768,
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
