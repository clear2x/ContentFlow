import type { LLMConfig } from "../config";

/**
 * Options for a single LLM chat request.
 */
export interface LlmChatOptions {
  /** Chat messages in Ollama format */
  messages: Array<{ role: string; content: string }>;
  /** JSON Schema object for structured output (from z.toJSONSchema) */
  format: Record<string, unknown>;
  /** Override temperature for this request (uses config default if omitted) */
  temperature?: number;
  /** Max output tokens (Ollama num_predict). Default: 32768 */
  maxTokens?: number;
}

/**
 * Ollama REST API wrapper for LLM chat completion.
 *
 * Sends structured chat requests to Ollama /api/chat endpoint
 * with JSON Schema format enforcement and Qwen 3 compatibility
 * (think:false to disable thinking mode for clean JSON output).
 */
export class LlmClient {
  private readonly config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  /**
   * Send a chat completion request to Ollama and return the raw content string.
   *
   * @param options - Chat options including messages and format schema
   * @returns The content string from the LLM response
   * @throws Error on non-ok HTTP response or network failure
   */
  async chat(options: LlmChatOptions): Promise<string> {
    const url = `${this.config.baseUrl}/api/chat`;
    const body = JSON.stringify({
      model: this.config.model,
      messages: options.messages,
      stream: false,
      format: options.format,
      options: {
        temperature: options.temperature ?? this.config.temperature,
        num_predict: options.maxTokens ?? 32768,
        num_ctx: 32768,
      },
      think: false,
    });

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown network error";
      throw new Error(`LLM request failed: ${message}`);
    }

    if (!response.ok) {
      throw new Error(
        `LLM request failed: server returned ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    return data.message.content as string;
  }

  /**
   * Check if the Ollama server is healthy and reachable.
   *
   * @returns Promise resolving to true if the server responds with OK
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.baseUrl}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }
}
