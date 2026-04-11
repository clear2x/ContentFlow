---
phase: 04-intelligence
plan: 01
subsystem: pipeline, llm, script-generation
tags: [ollama, qwen3, zod, json-schema, tts, video-script]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: config system and project structure
provides:
  - LlmClient class for Ollama REST API communication
  - VideoScriptSchema Zod schema for structured LLM output validation
  - ScriptGenerator class for topic-to-VideoScript pipeline
  - LLMConfig interface in centralized config
affects: [04-02, 04-03, 05-template-engine, 06-visual-effects]

# Tech tracking
tech-stack:
  added: []
  patterns: [z.toJSONSchema for Ollama format enforcement, immutable retry message accumulation, topic validation for prompt injection prevention]

key-files:
  created:
    - src/pipeline/LlmClient.ts
    - src/pipeline/schemas/VideoScriptSchema.ts
    - src/pipeline/ScriptGenerator.ts
    - src/pipeline/__tests__/llm-client.test.ts
    - src/pipeline/__tests__/script-generator.test.ts
  modified:
    - src/config/index.ts

key-decisions:
  - "Used z.toJSONSchema() for Ollama format parameter (single source of truth between Zod validation and LLM output)"
  - "Used vi.hoisted() pattern for LlmClient mocking to avoid CommonJS require issues in Vitest"
  - "Qwen 3 think:false enforced in LlmClient to ensure clean JSON output without thinking traces"
  - "Topic validation in ScriptGenerator prevents prompt injection (T-04-01 mitigation)"

patterns-established:
  - "Ollama /api/chat request: { model, messages, stream:false, format:z.toJSONSchema(), options:{temperature}, think:false }"
  - "Pipeline tool pattern: constructor(config), async primary method, healthCheck(), Zod validation + retry"
  - "Immutable retry: accumulate messages in local variables, never mutate arrays in-place"

requirements-completed: [INT-01]

# Metrics
duration: 9min
completed: 2026-04-11
---

# Phase 04 Plan 01: LLM Client & Script Generator Summary

**Ollama REST API wrapper (LlmClient) with Zod-validated VideoScript generation (ScriptGenerator) and 1-retry error feedback loop**

## Performance

- **Duration:** 9 min
- **Started:** 2026-04-11T16:39:55Z
- **Completed:** 2026-04-11T16:48:55Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- LlmClient class wrapping Ollama /api/chat with think:false for Qwen 3 compatibility
- VideoScriptSchema with 8 segment types, Zod-validated structure for LLM output
- ScriptGenerator with retry-on-validation-failure and error feedback in message history
- Topic validation preventing prompt injection (T-04-01 threat mitigation)
- LLMConfig added to centralized config system

## Task Commits

Each task was committed atomically:

1. **Task 1: LlmClient + VideoScriptSchema + config extension** - `a9a1dd4` (feat)
2. **Task 2: ScriptGenerator with retry logic** - `47bec71` (feat)

## Files Created/Modified
- `src/pipeline/LlmClient.ts` - Ollama REST API wrapper with chat() and healthCheck()
- `src/pipeline/schemas/VideoScriptSchema.ts` - Zod schema for VideoScript JSON with SegmentType enum
- `src/pipeline/ScriptGenerator.ts` - Topic-to-VideoScript pipeline tool with retry
- `src/pipeline/__tests__/llm-client.test.ts` - 7 unit tests for LlmClient (mocked fetch)
- `src/pipeline/__tests__/script-generator.test.ts` - 6 unit tests for ScriptGenerator (mocked LlmClient)
- `src/config/index.ts` - Added LLMConfig interface and default llm config

## Decisions Made
- Used `z.toJSONSchema()` as the format parameter for Ollama structured output, maintaining single source of truth between Zod validation and LLM output constraints
- Used `vi.hoisted()` for mock factory values in Vitest, avoiding CommonJS require issues when mocking ES module imports
- Enforced `think:false` in every Ollama request to prevent Qwen 3 from emitting thinking traces that break JSON parsing
- Used local variables for retry state tracking (no `(this as any)`), keeping ScriptGenerator.generate() stateless between calls

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed Vitest mock pattern for LlmClient constructor**
- **Found during:** Task 2 (ScriptGenerator test writing)
- **Issue:** Arrow function in vi.mock factory cannot be used as constructor; vi.hoisted factory cannot use require("vitest") due to CommonJS limitation
- **Fix:** Used vi.hoisted() with direct vi.fn() calls (not through require), and plain `function` constructor syntax in vi.mock factory
- **Files modified:** src/pipeline/__tests__/script-generator.test.ts
- **Verification:** All 6 ScriptGenerator tests pass
- **Committed in:** 47bec71 (Task 2 commit)

**2. [Rule 2 - Missing Critical] Refactored ScriptGenerator retry state from (this as any) to local variables**
- **Found during:** Task 2 (ScriptGenerator implementation review)
- **Issue:** (this as any)._lastRawContent pattern is type-unsafe and sets a bad precedent for the codebase
- **Fix:** Replaced with local variables in generate() method, maintaining immutability pattern
- **Files modified:** src/pipeline/ScriptGenerator.ts
- **Verification:** All 6 tests still pass after refactor
- **Committed in:** 47bec71 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing critical)
**Impact on plan:** Both auto-fixes improved code quality and test reliability. No scope creep.

## Issues Encountered
- Pre-existing SubtitleOverlay.test.tsx failure (missing ../../design-system/animations module) -- out of scope, deferred

## User Setup Required
None - no external service configuration required. Ollama connection is tested via healthCheck() at runtime.

## Next Phase Readiness
- LlmClient ready for use in 04-02 (Scene Planner) and 04-03 (Visual Layout Mapper)
- VideoScriptSchema can be extended with additional fields as scene planning evolves
- ScriptGeneratorOptions.targetSegmentCount and segmentTypes enable scene-type-aware generation

---
*Phase: 04-intelligence*
*Completed: 2026-04-11*
