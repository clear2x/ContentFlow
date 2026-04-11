# Phase 4: Intelligence - Research

**Researched:** 2026-04-11
**Domain:** LLM integration (Ollama REST API), structured JSON generation, machine-readable component catalogs
**Confidence:** HIGH

## Summary

Phase 4 implements the "Intelligence" layer: an Ollama-backed LLM pipeline that generates structured VideoScript JSON from a technical topic, then auto-selects Remotion components to produce a SceneList JSON. The core technical challenge is ensuring reliable structured JSON output from a local LLM (Qwen 3) and validating it with Zod schemas at every pipeline boundary.

The Ollama REST API (`/api/chat` and `/api/generate` endpoints) natively supports structured output via a `format` parameter that accepts JSON Schema objects. Combined with Zod 4.3.6's built-in `z.toJSONSchema()` function, we can derive both validation schemas and Ollama format constraints from a single Zod schema definition -- eliminating schema drift between validation and generation.

The component catalog is a hand-written TypeScript registry (~20 components) where each entry contains a Zod props schema, content-type tags, a description, and example usage. This catalog is serialized to structured text and inlined into the LLM prompt, enabling single-pass script generation and component selection.

**Primary recommendation:** Use Zod schemas as the single source of truth for both Ollama structured output (via `z.toJSONSchema()`) and runtime validation (via `schema.parse()`). Build the pipeline as three independent tools following the existing `src/pipeline/` pattern: `LlmClient`, `ScriptGenerator`, and `ComponentSelector`, each with its own Zod schemas and unit tests.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- LLM client: Ollama REST API (node:fetch, localhost:11434), no additional npm packages
- Model: Qwen 3 (8B or 14B)
- Prompt strategy: Structured system + user prompt, strict JSON output
- Error handling: Zod validation + 1 retry
- VideoScript: segments array with narration, visualDescription, durationHint, segmentType
- Language: Chinese narration + English code terms
- Duration format: Seconds (TimelineBuilder converts)
- Segment types: `intro | code | data | metric | list | comparison | flow | summary`
- Component catalog: Static TypeScript registry (componentCatalog.ts) with Zod schemas
- Content types: `hero | section | code | list | feature | metric | data | comparison | flow | evolution | knowledge | transition | subtitle | product`
- Catalog delivery: Inline in prompt
- Selection: LLM single-pass (script + catalog -> SceneList JSON)
- Output format: SceneList JSON with segmentIndex, componentName, props, transition
- Fallback: FeatureCard
- Props filling: LLM fills required + optional defaults

### Claude's Discretion
- LLM client encapsulation level and interface design
- Prompt template wording and structure
- Component catalog TypeScript type definitions
- SceneList integration with existing TimelineBuilder
- Unit test case design

### Deferred Ideas (OUT OF SCOPE)
- RAG retrieval for component catalog (over-engineering, v2)
- Multi-LLM model dynamic switching (fix Qwen 3 first, expand later)
- Script quality scoring and auto-optimization (v2)
- User preference learning (remember user's preferred components and styles)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| INT-01 | Script generation pipeline (topic -> structured JSON with scenes, narration, visual cues) | Ollama `/api/chat` structured output + VideoScriptSchema (Zod) + `z.toJSONSchema()` for format enforcement |
| INT-02 | LLM-readable component catalog (machine-readable metadata for each component) | Static TypeScript registry with Zod props schemas, content-type tags, descriptions, examples |
| INT-03 | LLM auto-selects components from catalog based on script content | Single-pass LLM call with catalog inlined in prompt + SceneListSchema (Zod) + 1-retry error handling |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `zod` | 4.3.6 | Schema definition, validation, JSON Schema generation | Already installed. `z.toJSONSchema()` provides Ollama-compatible JSON Schema from Zod schemas -- single source of truth. `[VERIFIED: npm registry, runtime check]` |
| `node:fetch` | built-in (Node 22) | HTTP client for Ollama REST API | No npm package needed. Already used by TtsService. `[VERIFIED: existing codebase]` |
| Ollama | 0.18.2 | Local LLM runtime | Already installed, running on localhost:11434. Supports structured output via `format` parameter with JSON Schema. `[VERIFIED: curl check]` |

### No Additional Installation Required

This phase installs zero new npm packages. Everything needed is already in the project:
- Zod 4.3.6 with built-in `z.toJSONSchema()` `[VERIFIED: runtime check]`
- Node.js 22.16.0 with built-in `fetch` `[VERIFIED: node --version]`
- Vitest 4.1.4 for testing `[VERIFIED: npx vitest --version]`
- Ollama 0.18.2 server `[VERIFIED: curl check]`

**Important model note:** The CONTEXT.md specifies Qwen 3 (8B or 14B), but the currently installed model is `qwen3:30b` (Q4_K_M, 30.5B parameters). The planner should either use `qwen3:30b` as-is (it is a Qwen 3 model, just larger) or add a step to pull a smaller variant. The 30B model consumes more VRAM and is slower, but produces better structured output. `[VERIFIED: Ollama /api/tags]`

## Architecture Patterns

### Recommended Project Structure
```
src/
├── pipeline/
│   ├── LlmClient.ts              # Ollama REST API wrapper
│   ├── ScriptGenerator.ts        # Topic -> VideoScript JSON
│   ├── ComponentSelector.ts      # VideoScript + Catalog -> SceneList JSON
│   ├── TimelineBuilder.ts        # (existing) SceneList -> frame allocations
│   ├── __tests__/
│   │   ├── llm-client.test.ts
│   │   ├── script-generator.test.ts
│   │   └── component-selector.test.ts
│   └── schemas/
│       ├── VideoScriptSchema.ts   # Zod schema for VideoScript
│       └── SceneListSchema.ts     # Zod schema for SceneList
├── components/
│   └── new/
│       └── componentCatalog.ts    # Machine-readable component registry
└── config/
    └── index.ts                   # (existing) + LLMConfig extension
```

### Pattern 1: Ollama Chat API for Structured JSON

**What:** Use `/api/chat` endpoint with `format` parameter containing a JSON Schema object derived from Zod.

**When to use:** All LLM calls in this phase (script generation and component selection).

**Why `/api/chat` over `/api/generate`:** The chat endpoint supports system messages natively (via `messages[].role: "system"`), which is cleaner for separating instructions from content. The generate endpoint only supports `system` as a top-level override. `[CITED: github.com/ollama/ollama/blob/main/docs/api.md]`

**Example:**
```typescript
// Source: Ollama API docs - structured outputs via /api/chat
const response = await fetch("http://localhost:11434/api/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    model: "qwen3:30b",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    stream: false,
    format: z.toJSONSchema(VideoScriptSchema), // Zod -> JSON Schema -> Ollama format
    options: { temperature: 0.3 },
  }),
});

const data = await response.json();
const content = data.message.content; // JSON string matching the schema
```

### Pattern 2: Single Zod Schema -> Dual Use

**What:** Define Zod schemas once, use for both Ollama structured output enforcement AND runtime validation.

**When to use:** Every data contract boundary (VideoScript, SceneList).

**Example:**
```typescript
// Source: Zod 4.x built-in toJSONSchema [VERIFIED: runtime check]
import { z } from "zod";

// 1. Define schema once
export const VideoScriptSchema = z.object({
  title: z.string(),
  topic: z.string(),
  segments: z.array(z.object({
    narration: z.string(),
    visualDescription: z.string(),
    durationHint: z.number().min(1).max(30),
    segmentType: z.enum([
      "intro", "code", "data", "metric",
      "list", "comparison", "flow", "summary",
    ]),
  })),
});

// 2. Derive JSON Schema for Ollama format parameter
const ollamaFormat = z.toJSONSchema(VideoScriptSchema);

// 3. Use same schema for validation after LLM response
const validated = VideoScriptSchema.parse(JSON.parse(content));
```

### Pattern 3: Component Catalog Registry

**What:** Static TypeScript registry mapping component names to their metadata.

**When to use:** Component selection -- catalog is serialized and inlined in the LLM prompt.

**Example:**
```typescript
// componentCatalog.ts
import { z } from "zod";

export type ContentType =
  | "hero" | "section" | "code" | "list" | "feature"
  | "metric" | "data" | "comparison" | "flow" | "evolution"
  | "knowledge" | "transition" | "subtitle" | "product";

export interface ComponentCatalogEntry {
  componentName: string;
  description: string;
  contentTypes: ContentType[];
  propsSchema: z.ZodType;
  requiredProps: string[];
  optionalProps: Record<string, unknown>; // default values
  example: Record<string, unknown>;
}

export const componentCatalog: ComponentCatalogEntry[] = [
  {
    componentName: "HeroTitle",
    description: "Video opening title with reveal animation and glow sweep",
    contentTypes: ["hero"],
    propsSchema: z.object({
      title: z.string(),
      subtitle: z.string().optional(),
      tags: z.array(z.string()).optional(),
    }),
    requiredProps: ["title"],
    optionalProps: { subtitle: "", tags: [] },
    example: { title: "Ollama Guide", subtitle: "Local LLM Deployment", tags: ["AI", "Open Source"] },
  },
  // ... ~18 more entries
];

// Serialize for LLM prompt consumption
export function catalogToPromptText(): string {
  return componentCatalog.map(entry => {
    const schema = z.toJSONSchema(entry.propsSchema);
    return [
      `## ${entry.componentName}`,
      `Description: ${entry.description}`,
      `Content types: ${entry.contentTypes.join(", ")}`,
      `Required props: ${entry.requiredProps.join(", ")}`,
      `Props schema: ${JSON.stringify(schema.properties, null, 2)}`,
      `Example: ${JSON.stringify(entry.example)}`,
    ].join("\n");
  }).join("\n\n");
}
```

### Pattern 4: Pipeline Tool Class (Established Pattern)

**What:** Follow the existing `TtsService` / `TimelineBuilder` pattern -- standalone class, Zod schema validation, unit tests with mocked fetch.

**When to use:** All three pipeline tools (LlmClient, ScriptGenerator, ComponentSelector).

**Example:**
```typescript
// Following TtsService pattern from src/pipeline/TtsService.ts
export class LlmClient {
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(config: LLMConfig) {
    this.baseUrl = config.baseUrl;
    this.model = config.model;
  }

  async chat(options: LlmChatOptions): Promise<string> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        messages: options.messages,
        stream: false,
        format: options.format,
        options: { temperature: options.temperature ?? 0.3 },
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.message.content;
  }
}
```

### Anti-Patterns to Avoid

- **Parsing LLM output without Zod validation:** LLMs can return subtly malformed JSON even with structured output. Always validate with `.parse()` or `.safeParse()`.
- **Building JSON Schema by hand:** Use `z.toJSONSchema()` to derive it from Zod schemas. Hand-written JSON Schema will drift from Zod validation.
- **Putting the entire catalog as raw TypeScript in the prompt:** Serialize to a compact, LLM-friendly text format. Raw TypeScript interface definitions are harder for the LLM to parse than structured descriptions.
- **Multiple LLM calls for what one can do:** The CONTEXT.md decision is single-pass (script + catalog -> SceneList). Do not split into separate calls unless performance testing shows quality issues.
- **Ignoring the `/thinking` response from Qwen 3:** Qwen 3 is a thinking model. The `think` parameter defaults to true. For structured JSON output, consider setting `think: false` or parsing only the `content` field (thinking goes to `message.thinking`). `[ASSUMED]`

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| JSON Schema generation | Manual JSON Schema objects for Ollama `format` | `z.toJSONSchema(schema)` from Zod 4.x | Built-in, always in sync with validation schema. `[VERIFIED: runtime check]` |
| LLM HTTP client | Custom HTTP wrapper with retry logic | Thin `LlmClient` class wrapping `fetch` + Zod validation | Ollama API is simple REST. No SDK needed (project constraint: no npm packages). |
| Component metadata extraction | TypeScript AST parsing or reflection | Hand-written `componentCatalog.ts` | ~20 components. Hand-written is more accurate and maintainable. CONTEXT.md decision. |
| JSON parsing of LLM output | Custom JSON extraction from mixed text | Ollama `format` parameter ensures pure JSON output | Ollama's structured output guarantees valid JSON matching the schema. `[CITED: Ollama API docs]` |
| Prompt template engine | Template library (Handlebars, etc.) | Template literal strings in TypeScript | Fixed number of prompts, no dynamic template loading needed. |

**Key insight:** The combination of Ollama's `format` parameter (JSON Schema enforcement at generation time) + Zod's `z.toJSONSchema()` (schema derivation) + Zod's `schema.parse()` (validation) creates a fully typed pipeline where a single Zod schema definition serves three purposes: LLM output constraint, type inference, and runtime validation.

## Common Pitfalls

### Pitfall 1: Qwen 3 Thinking Mode in Structured Output
**What goes wrong:** Qwen 3 is a "thinking" model. When `think` is not explicitly set, Ollama may return thinking content in `message.thinking` alongside the actual JSON in `message.content`. If code assumes `message.content` is always the JSON, but the thinking bleeds into content, parsing fails.
**Why it happens:** Ollama's thinking model support is relatively new. Default behavior may vary by version.
**How to avoid:** Always set `think: false` in the API request for structured output calls, or explicitly parse only `message.content` and handle `message.thinking` separately. Test with actual Qwen 3 calls early.
**Warning signs:** `JSON.parse()` throws on LLM output that starts with `<think&gt;` or contains reasoning chains.

### Pitfall 2: Schema Drift Between Zod and Ollama Format
**What goes wrong:** If the JSON Schema passed to Ollama `format` differs from the Zod schema used for validation, the LLM might produce valid JSON (per Ollama's enforcement) that then fails Zod validation.
**Why it happens:** Maintaining two separate schema definitions.
**How to avoid:** Always derive the Ollama format from the Zod schema via `z.toJSONSchema()`. Never hand-write the JSON Schema for the `format` parameter.
**Warning signs:** Zod validation errors on LLM output that visually looks correct.

### Pitfall 3: Catalog Too Large for Context Window
**What goes wrong:** With ~20 components, each with props schema and examples, the catalog text could be 3000-5000 tokens. Combined with the system prompt and VideoScript, this might exceed the context window or dilute the LLM's focus.
**Why it happens:** Qwen 3 8B/14B has limited context. Even 30B can struggle with very long prompts.
**How to avoid:** Keep catalog entries concise -- description (1 sentence), content types (labels only), required props (names only), props schema (abbreviated), example (minimal). Target ~150 tokens per component entry.
**Warning signs:** LLM produces incomplete SceneList (missing segments) or hallucinated component names.

### Pitfall 4: LLM Returns Invalid Props for Components
**What goes wrong:** The LLM fills props that don't match the component's actual interface (e.g., passing `icon: "rocket"` when the component only supports `zap | lock | wrench`).
**Why it happens:** LLM doesn't perfectly follow schema constraints, especially with string literal unions.
**How to avoid:** Include the full props schema in the catalog entry (derived from Zod via `z.toJSONSchema()`). Use the fallback (FeatureCard) when Zod validation of props fails. The CONTEXT.md already specifies this fallback strategy.
**Warning signs:** TypeScript compilation errors when SceneList is used to render components.

### Pitfall 5: Qwen 3 Model Not Installed
**What goes wrong:** Code tries to call Ollama with `qwen3:8b` or `qwen3:14b` but only `qwen3:30b` is installed.
**Why it happens:** CONTEXT.md specifies 8B or 14B, but only 30B is currently pulled.
**How to avoid:** Add a model availability check in LlmClient startup. Use `qwen3:30b` as default (it is installed). Document that smaller models can be pulled via `ollama pull qwen3:8b`.
**Warning signs:** Ollama returns 404 error on `/api/chat` with model not found.

## Code Examples

### Ollama Chat API with Structured Output (Verified)

```typescript
// Source: Ollama API docs [CITED: github.com/ollama/ollama/blob/main/docs/api.md]
// Combined with Zod 4.x toJSONSchema [VERIFIED: runtime check]

import { z } from "zod";

// Define the expected output schema
const MySchema = z.object({
  items: z.array(z.object({
    name: z.string(),
    value: z.number(),
  })),
});

// Call Ollama with structured output
async function callOllamaStructured() {
  const response = await fetch("http://localhost:11434/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "qwen3:30b",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant. Always respond with valid JSON matching the specified schema.",
        },
        {
          role: "user",
          content: "Generate 3 items with names and values.",
        },
      ],
      stream: false,
      format: z.toJSONSchema(MySchema), // Enforce schema at generation time
      options: { temperature: 0.3 },
    }),
  });

  const data = await response.json();
  // data.message.content contains JSON string matching MySchema
  const parsed = MySchema.parse(JSON.parse(data.message.content));
  return parsed;
}
```

### Config Extension Pattern (Follows Existing Code)

```typescript
// Source: existing src/config/index.ts pattern
export interface LLMConfig {
  baseUrl: string;
  model: string;
  temperature: number;
  maxRetries: number;
}

// Add to ProjectConfig:
export interface ProjectConfig {
  project: { name: string; version: string };
  render: RenderConfig;
  pipeline: PipelineConfig;
  tts: TTSConfig;
  llm: LLMConfig; // New
}

// Add to defaultConfig:
export const defaultConfig: ProjectConfig = {
  // ... existing ...
  llm: {
    baseUrl: "http://localhost:11434",
    model: "qwen3:30b",
    temperature: 0.3,
    maxRetries: 1,
  },
};
```

### Retry with Zod Validation Pattern

```typescript
// Source: CONTEXT.md decision - Zod validation + 1 retry
async function generateWithRetry<T>(
  llmClient: LlmClient,
  schema: z.ZodType<T>,
  messages: Array<{ role: string; content: string }>,
  maxRetries: number = 1,
): Promise<T> {
  const format = z.toJSONSchema(schema);

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const content = await llmClient.chat({ messages, format });

    try {
      return schema.parse(JSON.parse(content));
    } catch (error) {
      if (attempt === maxRetries) {
        throw new Error(
          `LLM output failed validation after ${maxRetries + 1} attempts: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      // Append error feedback for retry
      messages = [
        ...messages,
        { role: "assistant", content },
        {
          role: "user",
          content: `Your previous response failed validation: ${error instanceof Error ? error.message : String(error)}. Please fix and return valid JSON.`,
        },
      ];
    }
  }

  throw new Error("Unreachable");
}
```

### Catalog Serialization for Prompt

```typescript
// Source: CONTEXT.md decision - catalog inlined in prompt
export function catalogToPromptText(catalog: ComponentCatalogEntry[]): string {
  return catalog.map(entry => {
    const schemaJson = z.toJSONSchema(entry.propsSchema);
    return [
      `### ${entry.componentName}`,
      `${entry.description}`,
      `Types: ${entry.contentTypes.join(", ")}`,
      `Required: ${entry.requiredProps.join(", ")}`,
      `Props: ${JSON.stringify(schemaJson.properties)}`,
      `Example: ${JSON.stringify(entry.example)}`,
    ].join("\n");
  }).join("\n\n");
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `zod-to-json-schema` npm package | `z.toJSONSchema()` built-in | Zod 4.x (late 2025) | No external dependency needed. Single source of truth. `[VERIFIED: runtime check, npm registry deprecation notice]` |
| Ollama `format: "json"` (loose JSON mode) | Ollama `format: { JSON Schema }` (structured output) | Ollama 0.5+ (2024) | Guarantees output matches schema. No more partial/malformed JSON. `[CITED: Ollama docs]` |
| Custom prompt engineering for JSON output | Native structured output enforcement | 2024-2025 | Ollama enforces schema at token generation level. Much more reliable. `[CITED: Ollama docs]` |

**Deprecated/outdated:**
- `zod-to-json-schema` package: Deprecated as of November 2025. Zod v4 has native support. `[VERIFIED: npm registry]`

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Qwen 3 thinking mode may interfere with structured JSON output -- recommend `think: false` | Pitfall 1 | If wrong, unnecessary config. If right and ignored, parsing failures. |
| A2 | Qwen 3 30B will produce acceptable quality structured output for Chinese+English content | Architecture | If quality is poor, may need to adjust temperature or prompt structure |
| A3 | Catalog of ~20 components fits within Qwen 3 context window alongside VideoScript | Pitfall 3 | If too large, LLM produces truncated/incomplete output |
| A4 | Single-pass LLM call (script + catalog -> SceneList) produces acceptable component selection quality | Architecture | If quality is low, may need to split into two calls (not allowed by CONTEXT.md) |
| A5 | The `z.toJSONSchema()` output is compatible with Ollama's `format` parameter (no formatting mismatch) | Standard Stack | If incompatible, need manual JSON Schema adjustment |

## Open Questions

1. **Qwen 3 `think` parameter behavior with structured output**
   - What we know: Qwen 3 is a thinking model. Ollama supports `think` parameter.
   - What's unclear: Whether `think: false` is needed for clean JSON output, or if `message.content` is always pure JSON when `format` is set.
   - Recommendation: Test early with a simple structured output call to verify behavior. If thinking content appears in `message.content`, set `think: false`.

2. **Optimal prompt structure for Chinese-English bilingual script generation**
   - What we know: Qwen 3 is strong at bilingual content. CONTEXT.md specifies Chinese narration + English code terms.
   - What's unclear: Whether system prompt should be in Chinese or English for best results.
   - Recommendation: English system prompt (technical instructions) + Chinese user prompt (topic description). Test both and compare quality.

3. **SceneList to TimelineBuilder integration**
   - What we know: TimelineBuilder takes `SceneConfig[]` with `id`, `audioPath`, `minDuration`, `maxDuration`. SceneList has `segmentIndex`, `componentName`, `props`, `transition`.
   - What's unclear: How exactly SceneList maps to SceneConfig -- whether a conversion function is needed or if schemas should be unified.
   - Recommendation: Build a `sceneListToTimelineConfig()` converter function that maps SceneList entries to SceneConfig entries, using `durationHint` for min/max duration.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Runtime | YES | 22.16.0 | -- |
| Ollama server | LLM calls | YES | 0.18.2 | -- |
| qwen3:30b model | Script generation, component selection | YES | 30.5B Q4_K_M | -- (qwen3:8b/14b NOT installed) |
| Vitest | Unit tests | YES | 4.1.4 | -- |
| Zod 4.3.6 | Schema validation + JSON Schema gen | YES | 4.3.6 | -- |
| fetch (global) | HTTP client | YES | Node 22 built-in | -- |

**Missing dependencies with no fallback:**
- None. All dependencies are available.

**Missing dependencies with fallback:**
- `qwen3:8b` or `qwen3:14b` (specified in CONTEXT.md): Not installed. Currently `qwen3:30b` is available and can be used. To install smaller variant: `ollama pull qwen3:8b`.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.4 |
| Config file | `vitest.config.ts` |
| Quick run command | `npx vitest run src/pipeline/__tests__/llm-client.test.ts -t "test name"` |
| Full suite command | `npx vitest run src/pipeline/__tests__/` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| INT-01 | Topic -> VideoScript JSON generation | unit (mocked fetch) | `npx vitest run src/pipeline/__tests__/script-generator.test.ts` | Wave 0 |
| INT-01 | VideoScript Zod schema validates correct structure | unit | `npx vitest run src/pipeline/__tests__/script-generator.test.ts -t "schema"` | Wave 0 |
| INT-02 | Component catalog has entries for all exported components | unit | `npx vitest run src/pipeline/__tests__/component-selector.test.ts -t "catalog"` | Wave 0 |
| INT-02 | Catalog serialization produces valid prompt text | unit | `npx vitest run src/pipeline/__tests__/component-selector.test.ts -t "serialize"` | Wave 0 |
| INT-03 | VideoScript + catalog -> SceneList JSON | unit (mocked fetch) | `npx vitest run src/pipeline/__tests__/component-selector.test.ts -t "select"` | Wave 0 |
| INT-03 | SceneList Zod schema validates correct structure | unit | `npx vitest run src/pipeline/__tests__/component-selector.test.ts -t "schema"` | Wave 0 |
| INT-03 | Fallback to FeatureCard when no match | unit | `npx vitest run src/pipeline/__tests__/component-selector.test.ts -t "fallback"` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/pipeline/__tests__/`
- **Per wave merge:** `npx vitest run` (full suite)
- **Phase gate:** Full suite green before verification

### Wave 0 Gaps
- [ ] `src/pipeline/__tests__/llm-client.test.ts` -- LlmClient unit tests (mocked fetch)
- [ ] `src/pipeline/__tests__/script-generator.test.ts` -- ScriptGenerator + VideoScriptSchema tests
- [ ] `src/pipeline/__tests__/component-selector.test.ts` -- ComponentSelector + SceneListSchema tests
- [ ] `src/pipeline/schemas/VideoScriptSchema.ts` -- Zod schema definitions
- [ ] `src/pipeline/schemas/SceneListSchema.ts` -- Zod schema definitions
- [ ] `src/components/new/componentCatalog.ts` -- Component registry

## Security Domain

> No interactive UI, no user accounts, no network exposure beyond localhost. Security scope is minimal.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No auth required (local tool) |
| V3 Session Management | no | No sessions |
| V4 Access Control | no | No access control |
| V5 Input Validation | yes | Zod schema validation on all LLM outputs |
| V6 Cryptography | no | No crypto |

### Known Threat Patterns for Ollama/LLM Integration

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Prompt injection via topic input | Tampering | Sanitize topic string (no system prompt syntax) |
| LLM hallucinating invalid component names | Tampering | Zod schema validation + FeatureCard fallback |
| Path traversal in generated content | Tampering | Validate props values, no file path construction from LLM output |
| Ollama server unresponsive | Denial of Service | Timeout + clear error message |

## Sources

### Primary (HIGH confidence)
- Ollama API Reference: [github.com/ollama/ollama/blob/main/docs/api.md](https://github.com/ollama/ollama/blob/main/docs/api.md) -- `/api/chat` endpoint, structured output, format parameter
- Ollama Structured Outputs Docs: [docs.ollama.com/capabilities/structured-outputs](https://docs.ollama.com/capabilities/structured-outputs) -- JSON Schema enforcement
- Zod 4.x built-in `z.toJSONSchema()` -- verified via runtime test on project's Zod 4.3.6
- `zod-to-json-schema` deprecation notice: [npmjs.com/package/zod-to-json-schema](https://www.npmjs.com/package/zod-to-json-schema) -- confirmed deprecated Nov 2025

### Secondary (MEDIUM confidence)
- Ollama Blog - Structured Outputs: [ollama.com/blog/structured-outputs](https://ollama.com/blog/structured-outputs) -- feature overview and best practices
- Existing codebase: `src/pipeline/TtsService.ts`, `src/pipeline/TimelineBuilder.ts`, `src/config/index.ts` -- established patterns

### Tertiary (LOW confidence)
- Qwen 3 thinking mode behavior with structured output -- assumed based on Ollama thinking model support, not tested in this session (see Assumption A1)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all tools verified via runtime checks and official docs
- Architecture: HIGH -- follows established codebase patterns (TtsService, TimelineBuilder)
- Pitfalls: MEDIUM -- Qwen 3 thinking behavior not tested (flagged as A1)
- Ollama API compatibility: HIGH -- verified via curl against running server

**Research date:** 2026-04-11
**Valid until:** 2026-05-11 (stable -- no fast-moving dependencies)
