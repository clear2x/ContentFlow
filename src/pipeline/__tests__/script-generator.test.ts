import { describe, it, expect, vi, beforeEach } from "vitest";
import { ScriptGenerator } from "../ScriptGenerator";
import { LlmClient } from "../LlmClient";
import { VideoScriptSchema } from "../schemas/VideoScriptSchema";
import { toJSONSchema } from "zod";

// Use vi.hoisted for mock factory values (hoisted to top of file)
const mocks = vi.hoisted(() => ({
  chat: vi.fn(),
  healthCheck: vi.fn(),
}));

// Mock LlmClient entirely to avoid real HTTP calls
vi.mock("../LlmClient", () => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- constructor mock
    LlmClient: function (this: any) {
      this.chat = mocks.chat;
      this.healthCheck = mocks.healthCheck;
    },
  };
});

describe("ScriptGenerator", () => {
  let generator: ScriptGenerator;

  // Valid VideoScript for mocking LLM responses
  const validScriptJson = {
    title: "Ollama \u672C\u5730\u90E8\u7F72\u6307\u5357",
    topic: "Ollama \u672C\u5730\u90E8\u7F72\u6307\u5357",
    segments: [
      {
        narration: "\u6B22\u8FCE\u6765\u5230 Ollama \u672C\u5730\u90E8\u7F72\u6559\u7A0B\u3002",
        visualDescription: "Ollama logo with animated reveal",
        durationHint: 5,
        segmentType: "intro",
      },
      {
        narration: "\u9996\u5148\u5B89\u88C5 Ollama\uFF0C\u8FD0\u884C curl \u547D\u4EE4\u3002",
        visualDescription: "Terminal showing curl install command",
        durationHint: 10,
        segmentType: "code",
      },
      {
        narration: "\u603B\u7ED3\u4E00\u4E0B Ollama \u7684\u6838\u5FC3\u4F18\u52BF\u3002",
        visualDescription: "Feature list with check animations",
        durationHint: 8,
        segmentType: "summary",
      },
    ],
  };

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
    generator = new ScriptGenerator(instance);
  });

  describe("generate", () => {
    it("returns validated VideoScript from topic string", async () => {
      // Arrange
      mocks.chat.mockResolvedValueOnce(JSON.stringify(validScriptJson));

      // Act
      const result = await generator.generate("Ollama 本地部署指南");

      // Assert
      expect(result.title).toBe("Ollama 本地部署指南");
      expect(result.topic).toBe("Ollama 本地部署指南");
      expect(result.segments).toHaveLength(3);
      expect(result.segments[0]).toHaveProperty("narration");
      expect(result.segments[0]).toHaveProperty("visualDescription");
      expect(result.segments[0]).toHaveProperty("durationHint");
      expect(result.segments[0]).toHaveProperty("segmentType");
    });

    it("passes z.toJSONSchema(VideoScriptSchema) as format", async () => {
      // Arrange
      mocks.chat.mockResolvedValueOnce(JSON.stringify(validScriptJson));

      // Act
      await generator.generate("Ollama 本地部署指南");

      // Assert
      expect(mocks.chat).toHaveBeenCalledTimes(1);
      const chatCall = mocks.chat.mock.calls[0];
      const formatArg = chatCall[0].format;
      const expectedSchema = toJSONSchema(VideoScriptSchema);
      expect(formatArg).toEqual(expectedSchema);
    });

    it("builds system prompt with Chinese narration rules", async () => {
      // Arrange
      mocks.chat.mockResolvedValueOnce(JSON.stringify(validScriptJson));

      // Act
      await generator.generate("Ollama 本地部署指南");

      // Assert
      const chatCall = mocks.chat.mock.calls[0];
      const messages = chatCall[0].messages;
      const systemMessage = messages.find(
        (m: { role: string }) => m.role === "system"
      );
      expect(systemMessage).toBeDefined();
      expect(systemMessage.content).toContain("Chinese");
      expect(systemMessage.content).toContain("English");
    });

    it("retries once on Zod validation failure", async () => {
      // Arrange: first call returns invalid JSON (missing required fields)
      const invalidJson = { title: "incomplete", segments: [] };
      mocks.chat
        .mockResolvedValueOnce(JSON.stringify(invalidJson))
        .mockResolvedValueOnce(JSON.stringify(validScriptJson));

      // Act
      const result = await generator.generate("Ollama 本地部署指南");

      // Assert
      expect(mocks.chat).toHaveBeenCalledTimes(2);
      expect(result.title).toBe("Ollama 本地部署指南");

      // Verify second call messages include error feedback
      const secondCallMessages = mocks.chat.mock.calls[1][0].messages;
      expect(secondCallMessages.length).toBeGreaterThan(2);
      const lastUserMessage =
        secondCallMessages[secondCallMessages.length - 1];
      expect(lastUserMessage.role).toBe("user");
      expect(lastUserMessage.content).toContain("validation");
    });

    it("throws after max retries exceeded", async () => {
      // Arrange: always return invalid JSON
      const invalidJson = { title: "bad" };
      mocks.chat
        .mockResolvedValueOnce(JSON.stringify(invalidJson))
        .mockResolvedValueOnce(JSON.stringify(invalidJson));

      // Act & Assert
      await expect(
        generator.generate("Ollama 本地部署指南")
      ).rejects.toThrow("failed validation after 2 attempts");
    });

    it("respects targetSegmentCount override in system prompt", async () => {
      // Arrange
      mocks.chat.mockResolvedValueOnce(JSON.stringify(validScriptJson));

      // Act
      await generator.generate("Ollama 本地部署指南", {
        targetSegmentCount: 5,
      });

      // Assert
      const chatCall = mocks.chat.mock.calls[0];
      const messages = chatCall[0].messages;
      const systemMessage = messages.find(
        (m: { role: string }) => m.role === "system"
      );
      expect(systemMessage.content).toContain("5 segments");
    });
  });
});
