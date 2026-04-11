---
phase: 04-intelligence
plan: 03
subsystem: pipeline
tags: [zod, llm, scene-mapping, component-selection, structured-output, ollama]

# Dependency graph
requires:
  - phase: 04-01
    provides: LlmClient wrapper for Ollama chat API
  - phase: 04-02
    provides: componentCatalog with catalogToPromptText and getCatalogEntry
  - phase: 03
    provides: VideoScriptSchema for input type
provides:
  - SceneListSchema (Zod schema for scene list output)
  - ComponentSelector class (LLM-driven component selection pipeline tool)
  - SceneList type mapping segments to components with props
affects: [05-timeline, 06-visual-effects]

# Tech tracking
tech-stack:
  added: []
  patterns: [validate-and-fix-scene, catalog-driven-selection, structured-llm-output]

key-files:
  created:
    - src/pipeline/schemas/SceneListSchema.ts
    - src/pipeline/ComponentSelector.ts
    - src/pipeline/__tests__/component-selector.test.ts
  modified: []

key-decisions:
  - "Used z.record(z.string(), z.any()) instead of z.record(z.unknown()) for SceneList props -- z.unknown() crashes z.toJSONSchema in Zod v4"
  - "ComponentSelector follows same retry pattern as ScriptGenerator (immutable messages, error feedback on retry)"
  - "FeatureCard used as universal fallback component (has isFallback: true in catalog)"

patterns-established:
  - "validateAndFixScene: two-tier fallback -- invalid name -> FeatureCard, invalid props -> example props"
  - "Single LLM call architecture: catalog + script in one prompt, JSON Schema format enforcement"

requirements-completed: [INT-03]

# Metrics
duration: 6min
completed: 2026-04-11
---

# Phase 04 Plan 03: ComponentSelector Summary

**LLM-driven component selection with catalog prompt, Zod-validated SceneList output, and FeatureCard fallback for invalid components**

## Performance

- **Duration:** 6 min
- **Started:** 2026-04-11T17:00:34Z
- **Completed:** 2026-04-11T17:06:40Z
- **Tasks:** 1
- **Files modified:** 3

## Accomplishments
- SceneListSchema with transition type enum, segmentIndex, componentName, and validated props record
- ComponentSelector builds single LLM call with catalog text inlined in system prompt
- Two-tier fallback: invalid componentName -> FeatureCard with narration-derived props, invalid props -> example props from catalog entry
- 10 unit tests with mocked LLM (no Ollama dependency), all passing, full suite green (81/81)

## Task Commits

Each task was committed atomically:

1. **Task 1: SceneListSchema and ComponentSelector with fallback** - `175d077` (feat)

## Files Created/Modified
- `src/pipeline/schemas/SceneListSchema.ts` - Zod schema for SceneList/SceneEntry with TransitionType enum
- `src/pipeline/ComponentSelector.ts` - ComponentSelector class with LLM-driven selection, validation, and fallback
- `src/pipeline/__tests__/component-selector.test.ts` - 10 unit tests covering core functionality, retry, and fallbacks

## Decisions Made
- Used `z.record(z.string(), z.any())` for props schema because `z.record(z.unknown())` crashes `z.toJSONSchema()` in Zod v4 (the record value type must have a `_zod` property for JSON Schema generation)
- FeatureCard chosen as universal fallback because it already has `isFallback: true` in the catalog and requires minimal props (icon, title, description)
- Fallback props for FeatureCard use `narration.slice(0, 30)` for title and `visualDescription` for description -- matches the segment's semantic content

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed z.record(z.unknown()) crash in z.toJSONSchema**
- **Found during:** Task 1 (TDD RED phase -- test execution)
- **Issue:** `z.record(z.unknown())` in SceneListSchema crashes `z.toJSONSchema()` in Zod v4 with "Cannot read properties of undefined (reading '_zod')"
- **Fix:** Changed to `z.record(z.string(), z.any())` which produces correct JSON Schema output
- **Files modified:** src/pipeline/schemas/SceneListSchema.ts
- **Verification:** All 10 tests pass, `toJSONSchema(SceneListSchema)` produces valid JSON Schema
- **Committed in:** 175d077 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Minimal -- schema produces equivalent validation behavior. `z.any()` is functionally identical to `z.unknown()` for parsing purposes.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- ComponentSelector ready for integration into the full pipeline (Phase 05 timeline building)
- SceneListSchema provides the data contract between component selection and timeline building
- No blockers or concerns

## Self-Check: PASSED

- [x] src/pipeline/schemas/SceneListSchema.ts exists
- [x] src/pipeline/ComponentSelector.ts exists
- [x] src/pipeline/__tests__/component-selector.test.ts exists
- [x] Commit 175d077 found in git log

---
*Phase: 04-intelligence*
*Completed: 2026-04-11*
