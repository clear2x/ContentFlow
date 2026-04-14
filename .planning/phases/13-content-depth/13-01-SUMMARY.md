# Plan 13-01 Summary: visualData Schema + ScriptGenerator Depth Prompts

**Status:** Complete
**Wave:** 1
**Date:** 2026-04-13

## Changes

### VideoScriptSchema.ts
- Added `VisualDataMetricSchema` — `{ kind: "metric", label, value, suffix? }`
- Added `VisualDataCodeSchema` — `{ kind: "code", language, code }`
- Added `VisualDataTableSchema` — `{ kind: "table", headers[], rows[][] }`
- Added `VisualDataHeadingSchema` — `{ kind: "heading", text }`
- Added `VisualDataSchema` discriminated union combining all 4 kinds
- Added `visualData: VisualDataSchema.optional()` to `SegmentSchema`
- Exported all types: `VisualData`, `VisualDataMetric`, `VisualDataCode`, `VisualDataTable`, `VisualDataHeading`

### ScriptGenerator.ts
- System prompt: "60-180 seconds" → "300-600 seconds (5-10 minutes)"
- System prompt: "3-15 seconds" → "5-30 seconds" per segment
- System prompt: added depth instruction ("3-8 sentences with concrete examples, code snippets, data comparisons")
- System prompt: added visualData instruction block with JSON examples for all 4 kinds
- Podcast mode: updated to "1-3 sentences per segment but still include concrete examples and data"

### Tests (script-generator.test.ts)
- Updated `validScriptJson` fixture: segment 2 now includes `visualData: { kind: "metric", ... }`
- 9 new tests: visualData schema validation (2), system prompt content (3), source content flow (4)
- All 15 tests pass

## Requirements Satisfied
- CONTENT-01: 300-600s target in system prompt
- CONTENT-02: depth instructions with concrete examples/code snippets
- CONTENT-03: source document flow verified with 4 tests
- VISUAL-02: visualData discriminated union on SegmentSchema

## Backward Compatibility
- Scripts without visualData still validate (optional field)
- All existing tests pass unchanged
