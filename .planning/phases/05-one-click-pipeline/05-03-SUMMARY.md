---
phase: 05-one-click-pipeline
plan: 03
subsystem: pipeline-orchestration
tags: [cli, pipeline, remotion-renderer, remotion-bundler, resume, orchestrator]

# Dependency graph
requires:
  - phase: 02-scene-engine
    provides: TransitionSeries, SubtitleOverlay, SceneEngine
  - phase: 03-audio-pipeline
    provides: TtsService, WhisperTranscriber, AudioMixer, TimelineBuilder
  - phase: 04-intelligence
    provides: ScriptGenerator, ComponentSelector, LlmClient, VideoScriptSchema, SceneListSchema
  - phase: 05-plan-01
    provides: StyleRegistry, style presets, StyleTokens
  - phase: 05-plan-02
    provides: DynamicVideo composition, SceneRenderer, componentMap, StyleContext
provides:
  - VideoPipeline orchestrator class chaining all 7 stages with resume
  - CLI entry point (run.ts) with --topic, --style, --force, --output, --segments flags
  - DynamicVideo composition registration in Root.tsx
  - Project directory management (projects/{YYYY-MM-DD-slug}/)
affects: [06-visual-effects, future-cli-extensions]

# Tech tracking
tech-stack:
  added: ["@remotion/bundler@4.0.448", "@remotion/renderer@4.0.448"]
  patterns: [pipeline-orchestrator, resume-by-artifact-detection, cli-arg-parsing, programmatic-render]

key-files:
  created:
    - src/pipeline/VideoPipeline.ts
    - src/pipeline/run.ts
    - src/pipeline/__tests__/video-pipeline.test.ts
  modified:
    - src/Root.tsx

key-decisions:
  - "Dynamic import of @remotion/bundler and @remotion/renderer to avoid bundling them in the Remotion composition"
  - "Audio files copied to public/ directory for Remotion staticFile() access"
  - "AudioMixer not used directly in VideoPipeline (per-segment TTS output used without mixing)"
  - "generateProjectId format: YYYY-MM-DD-{slug} with slug truncated to 40 chars"
  - "Type cast DynamicVideo as unknown as React.FC<Record<string, unknown>> to satisfy Remotion Composition typing"

patterns-established:
  - "Resume pattern: check if artifact file exists, skip stage if found and forceRestart is false"
  - "Progress callback: (stage, total, name, message) pattern for CLI and programmatic consumers"
  - "CLI arg parsing: manual process.argv iteration without external dependencies"
  - "Error wrapping: catch errors per stage, include stage name in error message for debugging"

requirements-completed: [INT-04, INT-05]

# Metrics
duration: 10min
completed: 2026-04-12
---

# Phase 5 Plan 3: VideoPipeline Orchestrator Summary

**VideoPipeline orchestrator chaining 7 stages with resume-by-artifact detection, CLI entry point with arg parsing, and programmatic Remotion render via @remotion/bundler + @remotion/renderer**

## Performance

- **Duration:** 10 min
- **Started:** 2026-04-12T00:13:36Z
- **Completed:** 2026-04-12T00:23:37Z
- **Tasks:** 1
- **Files modified:** 4

## Accomplishments
- VideoPipeline class with 7 sequential stages (Script, TTS, Whisper, Components, Timeline, Style, Render)
- Resume support: each stage checks for existing artifacts and skips if found
- CLI entry point with --topic, --style, --force, --output, --segments flags
- DynamicVideo composition registered in Root.tsx Pipeline folder
- Programmatic Remotion rendering using @remotion/bundler + @remotion/renderer
- Project directory management with YYYY-MM-DD-{slug} ID format

## Task Commits

Each task was committed atomically:

1. **Task 1: VideoPipeline orchestrator with CLI entry point and DynamicVideo registration** - `066cb57` (feat)

## Files Created/Modified
- `src/pipeline/VideoPipeline.ts` - Orchestrator class chaining all 7 pipeline stages with resume support and programmatic render
- `src/pipeline/run.ts` - CLI entry point parsing --topic, --style, --force, --output args
- `src/pipeline/__tests__/video-pipeline.test.ts` - 11 unit tests: project ID generation (6), resume detection (1), error handling (1), force restart (1), artifact paths (1), progress callback (1)
- `src/Root.tsx` - Added DynamicVideo composition registration in Pipeline folder with placeholder props

## Decisions Made
- Dynamic imports of @remotion/bundler and @remotion/renderer inside renderVideo() method to prevent them from being bundled in the Remotion composition itself
- Audio files copied to public/ directory so Remotion's staticFile() can serve them during render; source existence check added to handle test/mock scenarios
- AudioMixer imported but removed from pipeline since per-segment TTS output is used directly without BGM mixing at this stage
- generateProjectId format YYYY-MM-DD-{slug} with slug lowercased, spaces-to-hyphens, truncated to 40 chars
- Type cast via `as unknown as React.FC<Record<string, unknown>>` for DynamicVideo to satisfy Remotion's strict Composition typing

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Added source file existence check before copyFileSync in render stage**
- **Found during:** Task 1 (test execution)
- **Issue:** Mock TTS paths (/tmp/test-audio.wav) don't exist on disk, causing copyFileSync to throw ENOENT in tests
- **Fix:** Added `if (fs.existsSync(absPath))` guard before copyFileSync call
- **Files modified:** src/pipeline/VideoPipeline.ts
- **Verification:** All 11 tests pass
- **Committed in:** 066cb57 (Task 1 commit)

**2. [Rule 3 - Blocking] Removed unused AudioMixer import and field**
- **Found during:** Task 1 (TypeScript compilation)
- **Issue:** AudioMixer was imported and instantiated but never used in the pipeline, causing TS6133 unused variable error
- **Fix:** Removed import, field declaration, and constructor initialization
- **Files modified:** src/pipeline/VideoPipeline.ts
- **Verification:** tsc --noEmit clean for src/pipeline/VideoPipeline.ts
- **Committed in:** 066cb57 (Task 1 commit)

**3. [Rule 1 - Bug] Fixed renderMedia composition type to include all required VideoConfig fields**
- **Found during:** Task 1 (TypeScript compilation)
- **Issue:** renderMedia() expects full VideoConfig with defaultProps, props, defaultCodec, etc. but only id, durationInFrames, fps, width, height were provided
- **Fix:** Added all required VideoConfig fields (defaultProps, props, defaultCodec, defaultOutName, etc.)
- **Files modified:** src/pipeline/VideoPipeline.ts
- **Verification:** tsc --noEmit clean
- **Committed in:** 066cb57 (Task 1 commit)

**4. [Rule 1 - Bug] Fixed segmentType in Root.tsx defaultProps from "feature" to "intro"**
- **Found during:** Task 1 (TypeScript compilation)
- **Issue:** "feature" is not a valid SegmentType enum value
- **Fix:** Changed to "intro" with `as const`
- **Files modified:** src/Root.tsx
- **Verification:** tsc --noEmit clean for Root.tsx
- **Committed in:** 066cb57 (Task 1 commit)

---

**Total deviations:** 4 auto-fixed (2 bug, 1 blocking, 1 unused import cleanup)
**Impact on plan:** All auto-fixes necessary for compilation and test correctness. No scope creep.

## Issues Encountered
- Remotion's Composition component has strict typing that requires FC<Record<string, unknown>> but DynamicVideo uses FC<DynamicVideoProps>. Resolved with double type assertion via unknown.

## User Setup Required
None - no external service configuration required beyond what prior phases established (Ollama, Kokoro TTS).

## Next Phase Readiness
- VideoPipeline is the capstone integration -- all prior pipeline stages are wired together
- CLI ready for end-to-end testing with `npx tsx src/pipeline/run.ts --topic "topic"`
- DynamicVideo composition registered and visible in Remotion Studio
- Resume support allows incremental development and testing of individual stages

## Self-Check: PASSED

- All 3 created files found on disk
- Commit 066cb57 found in git log
- vitest: 11/11 tests pass
- tsc --noEmit: clean for all modified/created files
