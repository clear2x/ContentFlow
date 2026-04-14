# 🧪 测试文档

## 测试框架

使用 [Vitest](https://vitest.dev/)，配置文件：`vitest.config.ts`。

- **环境**：Node.js（无需浏览器）
- **全局 API**：`describe`、`it`、`expect`、`vi` 自动可用

## 运行测试

```bash
npm run test                              # 运行全部测试
npm run test:watch                        # 监听模式
npx vitest run src/pipeline/__tests__/    # 只运行管道测试
npx vitest run -t "ScriptGenerator"       # 按名称匹配
npx vitest run --coverage                 # 覆盖率报告
```

## 测试结构

测试文件位于 `src/**/__tests__/` 目录，命名格式 `*.test.ts`：

```
src/
  pipeline/__tests__/         # 10 个文件
    script-generator.test.ts
    tts-service.test.ts
    whisper-transcriber.test.ts
    audio-mixer.test.ts
    video-pipeline.test.ts
    timeline-builder.test.ts
    component-selector.test.ts
    component-catalog.test.ts
    llm-client.test.ts
    benchmark.test.ts
  compositions/__tests__/     # 3 个文件
  components/new/__tests__/   # 1 个文件
  config/__tests__/           # 1 个文件
  styles/__tests__/           # 1 个文件
```

共 **17 个测试文件，184 个测试用例**。

## Mock 模式

项目使用三种主要 Mock 策略：

### 1. `vi.mock()` — 模块级 Mock

```typescript
vi.mock("../LlmClient", () => ({
  LlmClient: function (this: any) {
    this.chat = mocks.chat;
  },
}));
```

### 2. `vi.stubGlobal()` — 全局 API Mock

```typescript
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);
```

### 3. `vi.hoisted()` — 提升 Mock 值

```typescript
const mocks = vi.hoisted(() => ({
  chat: vi.fn(),
}));
```

## 常用 Mock 依赖

| 依赖 | Mock 方式 | 使用场景 |
|------|----------|---------|
| `LlmClient` | `vi.mock("../LlmClient")` | 脚本生成、组件选择 |
| `TtsService` | `vi.mock("../TtsService")` | 管道测试 |
| `@remotion/media-utils` | `vi.mock(...)` | 时间线构建 |
| `node:child_process` | `vi.mock(...)` | 音频混合 |
| `globalThis.fetch` | `vi.stubGlobal("fetch")` | LLM 客户端、TTS |

## 编写新测试

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

describe("MyModule", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns expected result", async () => {
    const result = await myModule.myMethod(input);
    expect(result).toEqual(expected);
  });
});
```

## 覆盖率

V8 覆盖率配置针对 `src/pipeline/**/*.ts`：

```bash
npx vitest run --coverage
```

无最低覆盖率阈值要求，建议新代码覆盖率 > 80%。
