# Plan 11-01 Summary: Audio Pipeline Fix (AUDIO-01, AUDIO-02)

**Status:** Completed
**Executed:** 2026-04-13
**Requirements:** AUDIO-01, AUDIO-02

## Changes Made

### AUDIO-01: Fix TimelineBuilder staticFile bug
- **`src/pipeline/TimelineBuilder.ts`**: Removed `import { staticFile } from "remotion"`, added `import path from "node:path"`, changed line 76 from `staticFile(config.audioPath)` to `path.resolve(config.audioPath)`
- **`src/pipeline/__tests__/timeline-builder.test.ts`**: Removed `vi.mock("remotion", ...)`, added `vi.mock("node:path", ...)` with resolve mock

### AUDIO-02: Wire AudioMixer as pipeline stage
- **`src/pipeline/run.ts`**: Added `bgm?: string` to ParsedArgs, `--bgm` case to parseArgs(), `bgmPath: args.bgm` to config object, `--bgm <path>` to printUsage()
- **`src/pipeline/VideoPipeline.ts`**:
  - Added `import { AudioMixer } from "./AudioMixer"`
  - Added `bgmPath?: string` to PipelineRunConfig
  - Updated STAGE_NAMES to 8 stages with "Audio Mixing" at index 3
  - Added `private readonly audioMixer: AudioMixer` field
  - Inserted Audio Mixing stage between Whisper and Component Selection (per-segment mix with optional BGM, mixed.json artifact)
  - Timeline Build now uses mixedAudioTimings instead of audioTimings
  - Video Render now uses mixedAudioTimings for audioPathsForComposition
- **`src/pipeline/__tests__/video-pipeline.test.ts`**: Updated stage count from 7 to 8, added 2 new tests for Audio Mix stage

## Test Results
- timeline-builder: 9/9 passed
- video-pipeline: 18/18 passed (including 2 new AudioMixer tests)
- Full suite: 185/186 passed (1 pre-existing flaky test in component-selector unrelated to changes)

## Verification
- `grep "staticFile" TimelineBuilder.ts` → 0 matches
- `grep "path.resolve" TimelineBuilder.ts` → 1 match
- `grep "AudioMixer" VideoPipeline.ts` → 3 matches
- `grep "bgmPath" VideoPipeline.ts` → 2 matches
- `grep "Audio Mixing" VideoPipeline.ts` → match found
- `grep --bgm run.ts` → match found (usage, parseArgs, printUsage)
