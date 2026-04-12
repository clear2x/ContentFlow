---
phase: 05-one-click-pipeline
verified: 2026-04-12T08:30:00Z
status: gaps_found
score: 7/10 must-haves verified
overrides_applied: 0
gaps:
  - truth: "同一脚本在不同风格模板下渲染出的视频视觉差异明显"
    status: failed
    reason: "StyleContext provides style tokens but no components consume useStyleTokens(). All components import static tokens from design-system/tokens.ts. DynamicVideo hardcodes backgroundColor '#000000' instead of reading from style tokens. Style overrides propagate through context but have zero visual effect."
    artifacts:
      - path: "src/compositions/DynamicVideo.tsx"
        issue: "Line 175: backgroundColor hardcoded to '#000000', ignores style tokens"
      - path: "src/components/new/*.tsx"
        issue: "All 21 components import COLORS/DURATIONS from static tokens, none use useStyleTokens()"
    missing:
      - "Components must use useStyleTokens() hook instead of static imports for style-dependent values"
      - "DynamicVideo root AbsoluteFill must read backgroundColor from styleContextValue.colors.background"
  - truth: "Style tokens override design tokens when passed as props"
    status: failed
    reason: "StyleContext and buildStyleContextValue() correctly merge overrides, but the consumer side is missing. No component reads from StyleContext. The context is provided but never consumed."
    artifacts:
      - path: "src/compositions/SceneRenderer.tsx"
        issue: "Provides StyleContext but does not pass style overrides to child component"
      - path: "src/components/new/*.tsx"
        issue: "21 components use static imports from design-system/tokens.ts"
    missing:
      - "Components need to use useStyleTokens() for colors, durations, fonts instead of direct imports"
  - truth: "DynamicVideo composition renders a SceneList by looking up component names to React components"
    status: partial
    reason: "DynamicVideo.tsx has 2 TypeScript compilation errors: iris() called with wrong argument count (line 58), and TransitionPresentation type mismatch (line 132). Code works at runtime due to type erasure but has type safety issues."
    artifacts:
      - path: "src/compositions/DynamicVideo.tsx"
        issue: "TS2554: Expected 1 arguments for iris(); TS2322: TransitionPresentation type incompatible"
    missing:
      - "Fix iris() call and transition presentation type to compile cleanly"
---

# Phase 5: One-Click Pipeline Verification Report

**Phase Goal:** 一键从主题到视频 -- 单次调用完成 脚本生成 -> TTS -> 场景编排 -> 渲染 全流程，并支持多种视觉风格
**Verified:** 2026-04-12T08:30:00Z
**Status:** gaps_found
**Re-verification:** No -- initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | 单个 CLI 命令输入主题字符串，输出渲染完成的 MP4 视频文件，包含配音和字幕 | VERIFIED | `src/pipeline/run.ts` parses --topic via process.argv, calls `VideoPipeline.run()` which chains 7 stages ending with `renderMedia()` from `@remotion/renderer`. DynamicVideo renders TransitionSeries with SubtitleOverlay and Audio per scene. |
| 2 | 管线各阶段可独立重运行，中间产物持久化到 projects/{id}/ 目录 | VERIFIED | VideoPipeline.run() checks `fs.existsSync(scriptPath)`, `fs.existsSync(timingPath)`, etc. before each stage. Artifacts: script.json, audio/timing.json, audio/words/segment-{i}-words.json, scenes.json, timeline.json. `--force` flag bypasses all skip logic. Tests confirm resume detection (test line 212-239). |
| 3 | 至少 3 种视觉风格模板可用，切换风格只需修改一个配置参数 | VERIFIED | 3 presets: apple-tech.ts, fast-code.ts, data-viz.ts. Each has distinct COLORS, FONTS, DURATIONS. StyleRegistry.resolve(name) returns preset. CLI flag `--style fast-code` is the single parameter. |
| 4 | 同一脚本在不同风格模板下渲染出的视频视觉差异明显 | FAILED | StyleContext provides tokens but no component consumes them. DynamicVideo hardcodes `backgroundColor: '#000000'`. All 21 components import static COLORS/DURATIONS from `design-system/tokens.ts`. Visual difference between styles is zero in actual output. |
| 5 | 3 visual style templates exist and each produces visually distinct token overrides | VERIFIED | apple-tech: #007AFF/blue, #000000/black, slow (fast:15). fast-code: #00FF41/green, #0D1117/dark, fast (fast:5). data-viz: #FF6B35/orange, #FAFAFA/light, medium (fast:12). Tests verify distinctness. |
| 6 | StyleRegistry resolves a style name string to a complete token set | VERIFIED | StyleRegistry.resolve() with Zod-validated registration. Unknown names fallback to apple-tech. 6/6 registry tests pass. |
| 7 | DynamicVideo composition renders SceneList via component name lookup | PARTIAL | ComponentMap maps all 21 names. resolveComponent() returns FeatureCard fallback. DynamicVideo renders TransitionSeries. BUT DynamicVideo.tsx has 2 TS errors: `iris()` wrong arg count (line 58), TransitionPresentation type mismatch (line 132). Works at runtime due to type erasure. |
| 8 | Component name not found in map falls back to FeatureCard | VERIFIED | `resolveComponent()` returns `componentMap.get(name) ?? FeatureCard`. Tests confirm: NonExistent -> FeatureCard, empty string -> FeatureCard. |
| 9 | Single CLI command with topic string produces a rendered MP4 video | VERIFIED | `src/pipeline/run.ts` entry point with `process.argv` parsing, `--topic` required flag, `VideoPipeline` instantiation, `pipeline.run()`, error handling with stage name, exit code 1 on failure. |
| 10 | Pipeline stages can be individually re-run (resume skips completed stages) | VERIFIED | Each stage checks existing artifact path. Resume test passes. `forceRestart` flag resets. Individual TTS segments skip independently within stage 2. |

**Score:** 7/10 truths verified (2 failed, 1 partial)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/styles/registry.ts` | StyleRegistry class with resolve() and list() | VERIFIED | 167 lines. Zod-validated register(), resolve() with fallback, list(). |
| `src/styles/apple-tech.ts` | Apple Tech style preset | VERIFIED | 53 lines. Full COLORS, FONTS, DURATIONS, STAGGER overrides. |
| `src/styles/fast-code.ts` | Fast Code style preset | VERIFIED | 62 lines. Green primary, dark bg, fast durations, JetBrains Mono fonts. |
| `src/styles/data-viz.ts` | Data Viz style preset | VERIFIED | 65 lines. Orange primary, light bg, extended palette, Inter fonts. |
| `src/styles/index.ts` | Barrel exports | VERIFIED | 30 lines. Exports all presets + defaultStyleRegistry with 3 presets registered. |
| `src/compositions/componentMap.ts` | Map of componentName -> React component | VERIFIED | 64 lines. 21 entries. resolveComponent() with FeatureCard fallback. |
| `src/compositions/SceneRenderer.tsx` | Renders single scene by resolving component name | VERIFIED | 105 lines. StyleContext + useStyleTokens + buildStyleContextValue. Minor: unused `useMemo` import (TS6133). |
| `src/compositions/DynamicVideo.tsx` | Full video composition with TransitionSeries, subtitles, style tokens | VERIFIED | 183 lines. TransitionSeries per scene, SubtitleOverlay, Audio, StyleContext.Provider. 2 TS errors noted. |
| `src/compositions/index.ts` | Barrel exports | VERIFIED | 5 lines. Exports DynamicVideo, resolveComponent, StyleContext. |
| `src/pipeline/VideoPipeline.ts` | Orchestrator class chaining all pipeline stages with resume | VERIFIED | 493 lines. 7 stages, resume support, project ID generation, programmatic render via dynamic imports. |
| `src/pipeline/run.ts` | CLI entry point | VERIFIED | 152 lines. --topic/--style/--force/--output/--segments/--help flags, progress formatting, error handling. |
| `src/Root.tsx` | DynamicVideo composition registration | VERIFIED | Lines 334-379. Pipeline folder with DynamicVideo composition, placeholder defaultProps, satisfies DynamicVideoProps. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| DynamicVideo.tsx | SceneRenderer.tsx | renders each scene in TransitionSeries | WIRED | Import at line 16, `<SceneRenderer>` used at line 148 |
| SceneRenderer.tsx | componentMap.ts | component name lookup | WIRED | Import `resolveComponent` at line 3, called at line 71 |
| SceneRenderer.tsx | components/new | imports all content components | WIRED | componentMap.ts imports 21 components from `../components/new` |
| run.ts | VideoPipeline.ts | CLI parses args and calls pipeline.run() | WIRED | Import at line 18, instantiation at line 127, `.run()` at line 130 |
| VideoPipeline.ts | ScriptGenerator.ts | Stage 1: topic -> VideoScript | WIRED | Import at line 5, used at line 183 |
| VideoPipeline.ts | TtsService.ts | Stage 2: narration -> WAV files | WIRED | Import at line 7, used at line 226 |
| VideoPipeline.ts | WhisperTranscriber.ts | Stage 3: WAV -> word timestamps | WIRED | Import at line 9, used at line 277 |
| VideoPipeline.ts | ComponentSelector.ts | Stage 4: VideoScript -> SceneList | WIRED | Import at line 11, used at line 304 |
| VideoPipeline.ts | TimelineBuilder.ts | Stage 5: audio durations -> frame allocations | WIRED | Import at line 13, used at line 338 |
| VideoPipeline.ts | styles/registry.ts | Stage 6: resolve style tokens | WIRED | Import at lines 15-16, used at line 360 |
| VideoPipeline.ts | @remotion/renderer | Stage 7: render composition to MP4 | WIRED | Dynamic import at line 448-449, `renderMedia()` at line 468 |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| DynamicVideo.tsx | styleContextValue | buildStyleContextValue(styleTokens) | MERGED but NOT CONSUMED | HOLLOW -- tokens merged correctly, provided via context, but no child component reads from context |
| DynamicVideo.tsx | transitionSeriesChildren | sceneList + frameAllocations + subtitleData + audioPaths | YES, from pipeline stages | FLOWING |
| VideoPipeline.ts | styleTokens | styleRegistry.resolve(styleName).tokens | YES, from preset files | FLOWING |
| VideoPipeline.ts | inputProps (for renderMedia) | All prior stage outputs | YES, chained through stages | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Registry tests pass | `npx vitest run src/styles/__tests__/registry.test.ts` | 6/6 pass | PASS |
| ComponentMap tests pass | `npx vitest run src/compositions/__tests__/componentMap.test.ts` | 11/11 pass | PASS |
| Pipeline tests pass | `npx vitest run src/pipeline/__tests__/video-pipeline.test.ts` | 11/11 pass | PASS |
| All Phase 05 tests pass | `npx vitest run` (3 test files) | 28/28 pass | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| INT-04 | 05-02, 05-03 | One-click generation pipeline (topic -> script -> TTS -> compose -> render -> export) | SATISFIED | VideoPipeline chains all 7 stages. CLI entry point in run.ts. DynamicVideo renders composition. |
| INT-05 | 05-01, 05-03 | Multi-style template library (Apple tech, fast-paced coding, data viz, cinematic) | PARTIAL | 3 style presets exist and are structurally correct. StyleContext wires them. BUT components do not consume style tokens, so visual difference is zero. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| DynamicVideo.tsx | 175 | `backgroundColor: '#000000'` hardcoded | WARNING | Ignores style tokens, breaks light theme (data-viz) |
| DynamicVideo.tsx | 58 | `iris()` called without required argument | WARNING | TypeScript error TS2554, may fail if iris API changes |
| DynamicVideo.tsx | 132 | TransitionPresentation type mismatch | WARNING | TypeScript error TS2322, type safety gap |
| componentMap.test.ts | 9-25 | 15 unused imports for components | INFO | TS6133 warnings, test-only impact |
| SceneRenderer.tsx | 1 | Unused `useMemo` import | INFO | TS6133 warning |

### Human Verification Required

### 1. End-to-end pipeline execution

**Test:** Run `npx tsx src/pipeline/run.ts --topic "Test topic"` with Ollama + Kokoro TTS services running
**Expected:** Video renders to `projects/{YYYY-MM-DD-test-topic}/video.mp4` with synchronized audio, subtitles, and scene transitions
**Why human:** Requires running Ollama (LLM for script), Kokoro TTS (audio synthesis), and Whisper.cpp (transcription) -- external services that cannot be tested programmatically in this verification

### 2. Visual difference between style templates

**Test:** Render the same script with `--style apple-tech` and `--style fast-code`, compare the two output videos
**Expected:** Visually different colors, animation speeds, and backgrounds between the two renders
**Why human:** Currently the style tokens are provided but not consumed by components, so the expected visual difference will NOT be visible. This test would confirm the gap found in verification.

### 3. DynamicVideo in Remotion Studio

**Test:** Open Remotion Studio (`npm run dev`), navigate to Pipeline > DynamicVideo composition
**Expected:** Composition renders with placeholder props, shows FeatureCard with "Placeholder" text
**Why human:** Requires running Remotion Studio with browser, visual confirmation needed

### Gaps Summary

Phase 5 delivers a structurally complete one-click pipeline with all 7 stages chained, CLI entry point, resume support, and 3 style presets. All 28 tests pass. The key wiring is in place.

However, there is one significant gap: **style tokens flow through the system but have no visual effect**. The pipeline correctly resolves style presets (apple-tech, fast-code, data-viz) with visually distinct token sets. DynamicVideo correctly receives these tokens and provides them via StyleContext. But the actual rendering components (all 21 in `src/components/new/`) import their colors, durations, and fonts directly from `design-system/tokens.ts` as static values -- none use the `useStyleTokens()` hook. Additionally, DynamicVideo hardcodes `backgroundColor: '#000000'` instead of reading from the style context.

This means ROADMAP success criterion #4 ("同一脚本在不同风格模板下渲染出的视频视觉差异明显") is NOT met: switching `--style` produces zero visual difference in the rendered output.

A secondary issue is 2 TypeScript compilation errors in DynamicVideo.tsx (iris() argument count and transition type mismatch), which do not prevent runtime execution but indicate type safety gaps.

---

_Verified: 2026-04-12T08:30:00Z_
_Verifier: Claude (gsd-verifier)_
