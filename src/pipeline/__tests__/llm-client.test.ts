import { describe, it, expect, vi, beforeEach } from "vitest";
import type { LLMConfig } from "../../config";

// Mock global fetch for LLM client tests
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import { LlmClient } from "../LlmClient";

describe("LlmClient", () => {
  let client: LlmClient;
  let config: LLMConfig;

  beforeEach(() => {
    vi.clearAllMocks();
    config = {
      baseUrl: "http://localhost:11434",
      model: "qwen3:30b",
      temperature: 0.3,
      maxRetries: 1,
    };
    client = new LlmClient(config);
  });

  describe("constructor", () => {
    it("stores the provided config without throwing", () => {
      expect(client).toBeDefined();
    });
  });

  describe("chat", () => {
    it("sends POST to /api/chat with correct body including think:false", async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            message: { content: '{"title":"test"}' },
            done: true,
          }),
      });

      const messages = [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Hello" },
      ];
      const format = { type: "object", properties: { title: { type: "string" } } };

      // Act
      await client.chat({ messages, format });

      // Assert
      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:11434/api/chat",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
        })
      );

      const callArgs = mockFetch.mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.model).toBe("qwen3:30b");
      expect(body.messages).toEqual(messages);
      expect(body.stream).toBe(false);
      expect(body.think).toBe(false);
      expect(body.format).toEqual(format);
      expect(body.options.temperature).toBe(0.3);
      expect(body.options.num_predict).toBe(32768);
      expect(body.options.num_ctx).toBe(32768);
    });

    it("returns message.content string on success", async () => {
      // Arrange
      const expectedContent = '{"title":"Ollama Guide","segments":[]}';
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            message: { content: expectedContent },
            done: true,
          }),
      });

      // Act
      const result = await client.chat({
        messages: [{ role: "user", content: "test" }],
        format: {},
      });

      // Assert
      expect(result).toBe(expectedContent);
    });

    it("throws on non-ok response with status code", async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: "Not Found",
      });

      // Act & Assert
      await expect(
        client.chat({
          messages: [{ role: "user", content: "test" }],
          format: {},
        })
      ).rejects.toThrow("404");
    });

    it("throws on network failure with descriptive message", async () => {
      // Arrange
      mockFetch.mockRejectedValueOnce(new Error("ECONNREFUSED"));

      // Act & Assert
      await expect(
        client.chat({
          messages: [{ role: "user", content: "test" }],
          format: {},
        })
      ).rejects.toThrow("LLM request failed");
    });
  });

  describe("healthCheck", () => {
    it("returns true when Ollama responds ok to /api/tags", async () => {
      // Arrange
      mockFetch.mockResolvedValueOnce({ ok: true });

      // Act
      const result = await client.healthCheck();

      // Assert
      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        "http://localhost:11434/api/tags"
      );
    });

    it("returns false on network error", async () => {
      // Arrange
      mockFetch.mockRejectedValueOnce(new Error("Connection refused"));

      // Act
      const result = await client.healthCheck();

      // Assert
      expect(result).toBe(false);
    });
  });
});
