# Phase 2: Scene Engine - Research

**Researched:** 2026-04-11
**Domain:** Remotion TransitionSeries, audio-driven video duration, multi-scene composition
**Confidence:** HIGH

## Summary

This phase builds the multi-scene video orchestration layer using Remotion's official `TransitionSeries` API from `@remotion/transitions`. The core challenge is audio-driven dynamic duration calculation via `calculateMetadata()` + `getAudioDurationInSeconds()`, combined with a `TimelineBuilder` utility that maps multiple audio files to per-scene frame allocations. A demo composition proves the system end-to-end using existing HeroTitle, FeatureGrid, and MetricCard components.

The key architectural insight is that TransitionSeries transitions SHORTEN total duration (scenes overlap during transition), while overlays do NOT. The formula `total = sum(sequence_durations) - sum(transition_durations)` is critical for correct TimelineBuilder frame math. Existing code uses `<Series>` + manual `<Series.Sequence>` for transitions (RemotionIntro.tsx) -- this phase introduces the proper TransitionSeries pattern as the new standard.

No new npm packages are required. All dependencies (`@remotion/transitions`, `@remotion/media-utils`, `@remotion/zod-types`) are already installed at v4.0.448. The project has no test framework yet -- this is a Wave 0 gap that must be addressed before implementation.

**Primary recommendation:** Build TimelineBuilder as a pure utility with Zod-validated input/output, wire it into `calculateMetadata()` for dynamic duration, and use TransitionSeries with `fade()` presentations in the demo composition.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- 使用 TransitionSeries（@remotion/transitions）替代现有 Series + 手动转场模式
- 每个场景为独立组件文件，放在 src/scenes/ 或 src/components/new/ 下
- 场景配置先内联在组件中，后续 Phase 4 (Intelligence) 再抽离为 schema
- 使用 getAudioDurationInSeconds()（@remotion/media-utils）读取音频时长
- TimelineBuilder 接受结构化场景配置（包含音频路径 + 最小/最大时长 + 场景类型）
- 无音频时 fallback 到默认固定时长（每个场景 3-5 秒），Studio 预览不依赖音频文件
- 帧数分配策略：按音频时长等比分配，剩余帧给最后一个场景
- Demo 复用现有 HeroTitle + FeatureGrid + MetricCard 三个组件
- 转场效果使用 fade（TransitionSeries 内置）
- Demo 放在 src/scenes/demo/ 目录，与 RemotionIntro 同级
- 创建静音占位 WAV 文件（1-2秒）用于 calculateMetadata 测试

### Claude's Discretion
- TimelineBuilder 的具体 API 设计和类型定义
- 场景组件的 props 接口设计
- Demo 场景的具体内容和时长分配
- 错误处理和边界情况（音频文件不存在、时长为 0 等）

### Deferred Ideas (OUT OF SCOPE)
- 场景配置 schema 抽离 -- 等 Phase 4 (Intelligence) 再处理
- 多风格模板系统 -- 等 Phase 5 (One-Click Pipeline)
- 自定义转场效果集成到 TransitionSeries -- 当前使用内置 fade
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FND-06 | Scene composition engine using TransitionSeries with calculateMetadata() | TransitionSeries API fully documented; calculateMetadata pattern for dynamic durationInFrames; fade() presentation from @remotion/transitions/fade |
| FND-07 | TimelineBuilder utility for audio-driven scene duration calculation | getAudioDurationInSeconds from @remotion/media-utils; frame math formula for TransitionSeries; Zod for input validation |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- **Animation**: Only `useCurrentFrame()` + `spring()` + `interpolate()`. NEVER CSS animations, Tailwind animate-*, Framer Motion, setTimeout, setInterval, Date.now(), requestAnimationFrame
- **Styling**: Tailwind 4 for layout/static only. COLORS.background (#000000), COLORS.primary (#007AFF)
- **Fonts**: FONTS.display (SF Pro Display), FONTS.text (Noto Sans SC first for CJK), FONTS.mono (JetBrains Mono)
- **Icons**: Never use emoji. Always use SVG icons from Icons.tsx
- **FPS**: 30, Resolution: 1920x1080
- **Remotion packages**: All @remotion/* must be locked to same version (currently 4.0.448)
- **No console.log** in production code
- **GSD workflow**: All changes must go through GSD workflow (no direct repo edits)
- **Composition registration**: All new compositions must be registered in Root.tsx with Folder grouping
- **Scene pattern**: Each scene wrapped in AbsoluteFill with backgroundColor: COLORS.background

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@remotion/transitions` | 4.0.448 | TransitionSeries scene composition | Official Remotion package. Provides `<TransitionSeries>`, `<TransitionSeries.Sequence>`, `<TransitionSeries.Transition>`, `<TransitionSeries.Overlay>`. Already installed. |
| `@remotion/media-utils` | 4.0.448 | `getAudioDurationInSeconds()` for audio-driven duration | Official Remotion package. Reads audio file duration (local path or URL). Essential for calculateMetadata(). Already installed. |
| `@remotion/zod-types` | 4.0.448 | Zod schema for Remotion props validation | Official Remotion package. Provides `zColor()`, `zNumeric()`, etc. Use for TimelineBuilder input/output validation. Already installed. |
| `zod` | 4.3.6 | Schema validation for data contracts | Already installed. Validate TimelineBuilder config, scene props, frame allocation output. |
| `remotion` | 4.0.448 | `calculateMetadata()`, `staticFile()`, `useCurrentFrame()` | Core Remotion. `calculateMetadata()` for dynamic durationInFrames; `staticFile()` for bundled audio assets. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@remotion/transitions/fade` | 4.0.448 | `fade()` presentation for TransitionSeries transitions | Demo scene transitions. Provides `fade({ color: '#000000' })`. Subpath import. |
| `@remotion/transitions/slide` | 4.0.448 | `slide()` presentation (alternative to fade) | Available if needed but CONTEXT locks fade as the transition type. |
| `@remotion/transitions/wipe` | 4.0.448 | `wipe()` presentation | Available but deferred. |
| `@remotion/google-fonts` | 4.0.448 | Font loading including Noto Sans SC | Already configured in project for CJK support. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| TransitionSeries | Series + manual transitions | Current approach in RemotionIntro.tsx. No transition overlap support, manual frame math, harder to maintain. TransitionSeries is the official standard. |
| getAudioDurationInSeconds | ffprobe via child_process | Would work but adds a native dependency. getAudioDurationInSeconds is pure JS, handles both local and remote URLs, already installed. |
| fade() presentation | Custom LightSweep overlay | LightSweep exists in Transitions.tsx but is a standalone overlay, not a TransitionSeries presentation. Could be adapted later (deferred). |

**Installation:**
No new packages required. All dependencies already installed at v4.0.448.

**Version verification:** Already confirmed via project package.json and previous npm registry checks.

## Architecture Patterns

### Recommended Project Structure
```
src/
├── pipeline/              # NEW: Pipeline utilities
│   ├── TimelineBuilder.ts  # Audio-driven frame allocation
│   ├── TimelineBuilder.test.ts  # Unit tests for frame math
│   └── types.ts           # Scene config & frame allocation types
├── scenes/
│   └── demo/
│       ├── SceneEngineDemo.tsx  # NEW: TransitionSeries demo composition
│       ├── scenes/          # Individual scene components for the demo
│       │   ├── HeroScene.tsx
│       │   ├── FeaturesScene.tsx
│       │   └── MetricsScene.tsx
│       └── audio/           # Silent WAV placeholder for testing
│           └── silent-1s.wav
├── components/new/         # Existing component library (unchanged)
├── design-system/          # Existing design tokens (unchanged)
└── Root.tsx                # Updated: Register SceneEngineDemo composition
```

### Pattern 1: TransitionSeries Scene Composition
**What:** The official Remotion pattern for multi-scene videos with transitions between scenes.
**When to use:** Any multi-scene video composition. Replaces `<Series>` + manual transition sequences.
**Example:**
```tsx
// Source: @remotion/transitions official docs
import { TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { linearTiming } from '@remotion/transitions';

const SceneEngineDemo: React.FC = () => {
  return (
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={120}>
        <HeroScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 30 })}
      />

      <TransitionSeries.Sequence durationInFrames={150}>
        <FeaturesScene />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({ durationInFrames: 30 })}
      />

      <TransitionSeries.Sequence durationInFrames={90}>
        <MetricsScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
```

**Duration formula:**
```
total_duration = sum(sequence_durations) - sum(transition_durations)
// Overlays do NOT subtract from total
// Example: 120 + 150 + 90 - 30 - 30 = 300 frames (10s at 30fps)
```

### Pattern 2: calculateMetadata with Audio-Driven Duration
**What:** Dynamically determine `durationInFrames` at render time by reading audio file durations.
**When to use:** Any composition whose total duration depends on external assets (audio, video).
**Example:**
```tsx
// Source: Remotion docs - calculateMetadata
import { Composition } from 'remotion';
import { getAudioDurationInSeconds } from '@remotion/media-utils';
import { staticFile } from 'remotion';

const SceneEngineDemo: React.FC<{
  sceneConfigs: SceneConfig[];
}> = ({ sceneConfigs }) => {
  // ... render TransitionSeries
};

export const SceneEngineComposition: React.FC = () => {
  return (
    <Composition
      id="SceneEngineDemo"
      component={SceneEngineDemo}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{
        sceneConfigs: [
          { id: 'hero', audioPath: 'hero.wav', minDuration: 3, maxDuration: 10 },
          { id: 'features', audioPath: 'features.wav', minDuration: 3, maxDuration: 15 },
          { id: 'metrics', audioPath: null, minDuration: 3, maxDuration: 5 },
        ],
      }}
      calculateMetadata={async ({ props }) => {
        const frameAllocations = await TimelineBuilder.build(props.sceneConfigs, 30);
        return {
          durationInFrames: frameAllocations.totalFrames,
        };
      }}
    />
  );
};
```

### Pattern 3: TimelineBuilder Utility
**What:** Pure utility that takes structured scene configs (with audio paths, min/max durations) and outputs precise frame allocations per scene.
**When to use:** Every composition that needs audio-driven scene timing.
**Example:**
```tsx
// src/pipeline/TimelineBuilder.ts
import { z } from 'zod';
import { getAudioDurationInSeconds } from '@remotion/media-utils';
import { staticFile } from 'remotion';

const SceneConfigSchema = z.object({
  id: z.string(),
  audioPath: z.string().nullable(),
  minDuration: z.number().min(0.5),  // seconds
  maxDuration: z.number().min(0.5),  // seconds
});

const SceneAllocationSchema = z.object({
  id: z.string(),
  durationInFrames: z.number().int().positive(),
  audioDurationSeconds: z.number().nullable(),
});

const FrameAllocationResultSchema = z.object({
  scenes: z.array(SceneAllocationSchema),
  totalFrames: z.number().int().positive(),
  totalDurationSeconds: z.number().positive(),
});

type SceneConfig = z.infer<typeof SceneConfigSchema>;
type SceneAllocation = z.infer<typeof SceneAllocationSchema>;
type FrameAllocationResult = z.infer<typeof FrameAllocationResultSchema>;

export class TimelineBuilder {
  static async build(
    configs: SceneConfig[],
    fps: number,
    transitionDurationInFrames: number = 30,
  ): Promise<FrameAllocationResult> {
    // 1. Read audio durations for each scene
    const durations = await Promise.all(
      configs.map(async (config) => {
        if (!config.audioPath) return { ...config, audioSeconds: null };
        try {
          const seconds = await getAudioDurationInSeconds(staticFile(config.audioPath));
          return { ...config, audioSeconds: seconds };
        } catch {
          return { ...config, audioSeconds: null };
        }
      })
    );

    // 2. Clamp to min/max, fallback to minDuration when no audio
    const clamped = durations.map((d) => ({
      ...d,
      effectiveSeconds: Math.max(
        d.minDuration,
        Math.min(d.maxDuration, d.audioSeconds ?? d.minDuration)
      ),
    }));

    // 3. Convert to frames (ceiling to ensure no truncation)
    const scenes: SceneAllocation[] = clamped.map((d) => ({
      id: d.id,
      durationInFrames: Math.ceil(d.effectiveSeconds * fps),
      audioDurationSeconds: d.audioSeconds,
    }));

    const totalFrames = scenes.reduce((sum, s) => sum + s.durationInFrames, 0);

    return {
      scenes,
      totalFrames,
      totalDurationSeconds: totalFrames / fps,
    };
  }
}
```

### Pattern 4: Individual Scene Components
**What:** Each scene is a standalone component wrapped in `AbsoluteFill`, receiving props for content.
**When to use:** Every scene in a TransitionSeries composition.
**Example:**
```tsx
// src/scenes/demo/scenes/HeroScene.tsx
import { AbsoluteFill } from 'remotion';
import { useCurrentFrame } from 'remotion';
import { HeroTitle } from '../../../components/new';
import { COLORS } from '../../../design-system/tokens';

interface HeroSceneProps {
  title: string;
  subtitle: string;
  tags: string[];
}

export const HeroScene: React.FC<HeroSceneProps> = ({ title, subtitle, tags }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      <HeroTitle
        title={title}
        subtitle={subtitle}
        tags={tags}
      />
    </AbsoluteFill>
  );
};
```

### Anti-Patterns to Avoid
- **Using `<Series>` for multi-scene videos**: TransitionSeries is the official replacement. `<Series>` does not support transition overlap (scenes don't overlap), requiring manual frame subtraction for transitions.
- **Hardcoding durationInFrames when audio drives timing**: Always use `calculateMetadata()` for dynamic duration. Hardcoded values break when audio changes.
- **Using `require()` or `import` for audio in calculateMetadata**: Use `staticFile()` for bundled assets, or absolute file paths for local files.
- **Mutating scene configs in TimelineBuilder**: Return new objects. Follow immutability rules.
- **Forgetting transition overlap in total duration**: Transitions SHORTEN total. If you have 3 scenes of 120 frames each with 2 transitions of 30 frames, total is 300, not 360.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Scene transitions with overlap | Manual `<Series.Sequence>` with frame offset math | `<TransitionSeries>` + `<TransitionSeries.Transition>` | Official Remotion component handles overlap, timing, presentations. Eliminates manual frame math bugs. |
| Audio duration reading | ffprobe child process wrapper | `getAudioDurationInSeconds()` from `@remotion/media-utils` | Pure JS, handles local/remote URLs, already installed, no native dependency. |
| Transition timing curves | Custom easing functions | `linearTiming()` and `springTiming()` from `@remotion/transitions` | Official timing utilities. `linearTiming` for predictable duration; `springTiming` for natural motion. Both have `.getDurationInFrames({ fps })` for frame-aware calculation. |
| Fade transition effect | Custom opacity animation overlay | `fade()` from `@remotion/transitions/fade` | Official presentation. Configurable color. Battle-tested with TransitionSeries. |
| Props validation | Manual type guards | Zod schemas + `@remotion/zod-types` | Already installed. Validates at runtime, infers TypeScript types. Critical for pipeline data contracts. |
| Frame math (seconds to frames) | Manual `Math.round(seconds * fps)` | Centralized in TimelineBuilder | Prevents scattered conversion logic. Single source of truth for ceil/floor strategy. |

**Key insight:** The TransitionSeries API was specifically designed to solve the "multi-scene video with transitions" problem. Hand-rolling this with `<Series>` creates fragile frame-math code that breaks when scenes or transitions change. The official API handles all overlap calculations automatically.

## Common Pitfalls

### Pitfall 1: Transition Overlap Math
**What goes wrong:** Total video duration is shorter than expected because transitions overlap scenes.
**Why it happens:** TransitionSeries transitions cause adjacent scenes to overlap. The transition plays simultaneously across the end of one scene and the start of the next. This is by design, not a bug.
**How to avoid:** Use the formula `total = sum(sequences) - sum(transitions)` in TimelineBuilder. Account for transition frames when calculating `durationInFrames` for `calculateMetadata()`.
**Warning signs:** Video ends abruptly; last scene is cut off; Remotion Studio shows "unexpected duration" warning.

### Pitfall 2: staticFile() in calculateMetadata vs in Component
**What goes wrong:** `staticFile()` returns a path in Studio but `getAudioDurationInSeconds()` fails during render because the path resolution differs.
**Why it happens:** `calculateMetadata()` runs in a Node.js context during rendering, while `staticFile()` is designed for the browser bundle. In `calculateMetadata`, you may need to use the actual file path from the project's `public/` directory.
**How to avoid:** Test `calculateMetadata()` early with the silent WAV placeholder. If `staticFile()` doesn't resolve correctly in calculateMetadata context, use `path.join(process.cwd(), 'public', audioPath)` as a fallback.
**Warning signs:** `calculateMetadata` throws "file not found" but the audio plays fine in Studio.

### Pitfall 3: Missing Audio File Crashes Render
**What goes wrong:** When an audio file referenced in scene config doesn't exist, `getAudioDurationInSeconds()` throws and the entire render fails.
**Why it happens:** No error handling around the async audio duration read.
**How to avoid:** Wrap each `getAudioDurationInSeconds()` call in try/catch. On failure, fall back to `minDuration` for that scene. Log a warning. The TimelineBuilder should be resilient to missing audio files.
**Warning signs:** Render crashes with ENOENT error pointing to an audio file.

### Pitfall 4: Studio Preview Without Audio Files
**What goes wrong:** Remotion Studio can't preview the composition because `calculateMetadata()` requires audio files that don't exist yet.
**Why it happens:** `calculateMetadata()` is called in Studio too, not just during render.
**How to avoid:** The CONTEXT decision explicitly requires fallback to default fixed durations (3-5s per scene) when audio is not available. TimelineBuilder must handle `audioPath: null` gracefully. Provide silent WAV placeholders for testing.
**Warning signs:** Studio shows "Could not calculate metadata" error with stack trace pointing to audio file read.

### Pitfall 5: TransitionSeries.Sequence Duration Mismatch with Audio
**What goes wrong:** Scene's `durationInFrames` doesn't match the audio length, causing audio to cut off early or have silence at the end.
**Why it happens:** TimelineBuilder allocates frames based on audio duration, but the audio hasn't been trimmed or the frame count was floored instead of ceiled.
**How to avoid:** Use `Math.ceil()` when converting seconds to frames (never truncate). Add a small buffer (e.g., 5 frames = ~167ms) to account for audio encoding padding. Consider that TTS audio may have leading/trailing silence.
**Warning signs:** Audio cuts off mid-word; visible gap between audio end and transition start.

## Code Examples

Verified patterns from official sources:

### TransitionSeries with Fade Transitions
```tsx
// Source: @remotion/transitions official docs
import { TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { linearTiming } from '@remotion/transitions';

<TransitionSeries>
  <TransitionSeries.Sequence durationInFrames={90}>
    <SceneOne />
  </TransitionSeries.Sequence>

  <TransitionSeries.Transition
    presentation={fade({ color: '#000000' })}
    timing={linearTiming({ durationInFrames: 15 })}
  />

  <TransitionSeries.Sequence durationInFrames={120}>
    <SceneTwo />
  </TransitionSeries.Sequence>
</TransitionSeries>
```

### calculateMetadata with Audio Duration
```tsx
// Source: Remotion docs - calculateMetadata pattern
import { Composition } from 'remotion';
import { getAudioDurationInSeconds } from '@remotion/media-utils';

<Composition
  id="MyVideo"
  component={MyVideo}
  calculateMetadata={async ({ props }) => {
    const audioDuration = await getAudioDurationInSeconds(props.audioSrc);
    return {
      durationInFrames: Math.ceil(audioDuration * 30),
      fps: 30,
    };
  }}
/>
```

### linearTiming and springTiming
```tsx
// Source: @remotion/transitions official docs
import { linearTiming, springTiming } from '@remotion/transitions';

// Linear: predictable, fixed duration
const timing = linearTiming({ durationInFrames: 30 });
timing.getDurationInFrames({ fps: 30 }); // returns 30

// Spring: natural motion, duration depends on config
const springTimingConfig = springTiming({
  config: {
    damping: 200,
    mass: 0.5,
    stiffness: 200,
    overshootClamping: false,
  },
});
// Duration is calculated from spring physics, not explicitly set
```

### getAudioDurationInSeconds
```tsx
// Source: @remotion/media-utils docs
import { getAudioDurationInSeconds } from '@remotion/media-utils';
import { staticFile } from 'remotion';

// With bundled asset
const duration = await getAudioDurationInSeconds(staticFile('audio/hero.wav'));

// With absolute path
const duration2 = await getAudioDurationInSeconds('/path/to/audio.mp3');

// Returns: number (seconds, e.g., 4.521)
```

### Generating Silent WAV for Testing
```bash
# Generate a 2-second silent WAV file
ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 2 -q:a 9 -acodec pcm_s16le src/scenes/demo/audio/silent-2s.wav
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `<Series>` + manual transitions | `<TransitionSeries>` + `<TransitionSeries.Transition>` | Remotion 3.x introduced TransitionSeries | Cleaner API, automatic overlap math, presentation system |
| Hardcoded durationInFrames | `calculateMetadata()` dynamic duration | Remotion 2.x+ | Duration adapts to content (audio length) |
| Manual frame math for transitions | Built-in transition overlap in TransitionSeries | Remotion 3.x+ | No manual subtraction needed; API handles it |

**Deprecated/outdated:**
- `<Series>` for multi-scene videos: Still works, but TransitionSeries is the recommended replacement. `<Series>` should only be used for simple sequential content without transitions.
- Manual `<AbsoluteFill>` transition overlays between Series.Sequence blocks: The pattern used in RemotionIntro.tsx. Works but doesn't handle overlap correctly -- transitions add to total duration instead of overlapping.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `staticFile()` works correctly in `calculateMetadata()` context for bundled audio | Architecture Patterns (Pattern 2) | calculateMetadata would fail; need to fall back to direct file paths from `public/` |
| A2 | `getAudioDurationInSeconds()` handles WAV files without issue | Code Examples | If WAV reading fails, need to convert test files to MP3 |
| A3 | `fade()` from `@remotion/transitions/fade` is a subpath export (not default export) | Standard Stack | Import path would be wrong; check package exports |
| A4 | TransitionSeries.Transition presentation prop accepts `fade()` return value directly | Architecture Patterns (Pattern 1) | API mismatch; would need to wrap differently |
| A5 | No existing test framework in project (need to add Vitest) | Validation Architecture | If test framework exists but was missed, Wave 0 plan would be wrong |

**If this table is empty:** All claims in this research were verified or cited -- no user confirmation needed.

## Open Questions

1. **staticFile() resolution in calculateMetadata context**
   - What we know: `staticFile()` is designed for the browser bundle. `calculateMetadata()` runs in Node.js during render.
   - What's unclear: Whether Remotion's bundler resolves `staticFile()` correctly in calculateMetadata, or if we need direct file paths.
   - Recommendation: Test early with the silent WAV. If it fails, use `path.join(process.cwd(), 'public', audioPath)` as fallback.

2. **Test framework choice**
   - What we know: No test framework currently exists in the project. TimelineBuilder is a pure utility ideal for unit testing.
   - What's unclear: Whether to add Vitest (recommended in CLAUDE.md Technology Stack) or Jest.
   - Recommendation: Use Vitest -- it's recommended in CLAUDE.md, faster than Jest, and has excellent TypeScript support. This is a Wave 0 task.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Runtime | Yes | 22.x LTS | -- |
| npm | Package management | Yes | 10.x | -- |
| Remotion Studio | Development preview | Yes | 4.0.448 | -- |
| FFmpeg | Silent WAV generation for test audio | Yes | 7.1.1 | -- |
| Ollama | LLM/TTS (not needed this phase) | Installed but not running | 0.18.2 | -- |
| Vitest | Unit testing (Wave 0) | No | -- | Install via `npm install -D vitest` |

**Missing dependencies with no fallback:**
- Vitest -- must install in Wave 0 for TimelineBuilder unit tests

**Missing dependencies with fallback:**
- None

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (to be installed -- Wave 0 task) |
| Config file | `vitest.config.ts` (to be created -- Wave 0 task) |
| Quick run command | `npx vitest run src/pipeline/TimelineBuilder.test.ts` |
| Full suite command | `npx vitest run` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FND-06 | TransitionSeries renders multiple scenes with transitions | Smoke (manual) | `npm run dev` -> check SceneEngineDemo in Studio | No -- Wave 0 |
| FND-06 | calculateMetadata returns correct durationInFrames from audio | Unit | `npx vitest run src/pipeline/TimelineBuilder.test.ts -t "build"` | No -- Wave 0 |
| FND-07 | TimelineBuilder converts audio seconds to frames correctly | Unit | `npx vitest run src/pipeline/TimelineBuilder.test.ts -t "seconds to frames"` | No -- Wave 0 |
| FND-07 | TimelineBuilder handles missing audio (falls back to minDuration) | Unit | `npx vitest run src/pipeline/TimelineBuilder.test.ts -t "missing audio"` | No -- Wave 0 |
| FND-07 | TimelineBuilder handles null audioPath | Unit | `npx vitest run src/pipeline/TimelineBuilder.test.ts -t "null audioPath"` | No -- Wave 0 |
| FND-07 | TimelineBuilder clamps to min/max duration | Unit | `npx vitest run src/pipeline/TimelineBuilder.test.ts -t "clamp"` | No -- Wave 0 |
| FND-07 | Frame allocation total matches sum of scene frames | Unit | `npx vitest run src/pipeline/TimelineBuilder.test.ts -t "total frames"` | No -- Wave 0 |
| FND-07 | Zod schema validates scene config input | Unit | `npx vitest run src/pipeline/TimelineBuilder.test.ts -t "schema"` | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/pipeline/TimelineBuilder.test.ts`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `vitest.config.ts` -- Vitest configuration file
- [ ] `src/pipeline/TimelineBuilder.test.ts` -- Unit tests for TimelineBuilder (covers FND-07)
- [ ] `src/scenes/demo/audio/silent-2s.wav` -- Silent WAV placeholder for calculateMetadata testing
- [ ] Framework install: `npm install -D vitest` -- Vitest not currently in project
- [ ] `package.json` test script: add `"test": "vitest run"` and `"test:watch": "vitest"`

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | N/A -- no user authentication in video rendering pipeline |
| V3 Session Management | No | N/A -- no sessions |
| V4 Access Control | No | N/A -- no access control |
| V5 Input Validation | Yes | Zod schemas for TimelineBuilder input; `@remotion/zod-types` for composition props |
| V6 Cryptography | No | N/A -- no encryption |

### Known Threat Patterns for Remotion/Node.js

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Path traversal via audio file path | Tampering | Validate audioPath with Zod regex; sanitize before passing to `getAudioDurationInSeconds()` or `staticFile()` |
| Prototype pollution via props | Tampering | Zod validation strips unknown keys; Remotion props are frozen |
| ReDoS via Zod regex patterns | DoS | Use simple Zod patterns; avoid complex regex in schema validation |
| Unbounded file read (malicious audio path) | Information Disclosure | Restrict audioPath to known directory (`public/assets/audio/`); reject paths with `..` |

**Security note:** This phase is relatively low-risk since it runs locally on the developer's machine. However, TimelineBuilder will later be called by the AI pipeline (Phase 4+), so input validation with Zod is important for defense-in-depth.

## Sources

### Primary (HIGH confidence)
- `@remotion/transitions` package exports (verified via Node.js in this session) -- TransitionSeries, linearTiming, springTiming, useTransitionProgress
- `@remotion/transitions/fade` subpath export (verified via Node.js) -- fade() presentation
- `@remotion/media-utils` package exports (verified via Node.js) -- getAudioDurationInSeconds, getAudioData, visualizeAudio
- Remotion official docs -- TransitionSeries API, duration calculation formula, presentation system, timing API
- Project package.json -- all @remotion packages at 4.0.448, zod 4.3.6
- CLAUDE.md -- project constraints, technology stack, animation rules, file structure

### Secondary (MEDIUM confidence)
- Remotion official docs -- calculateMetadata pattern (URL resolution failed but pattern confirmed from package exports and training data)
- Existing RemotionIntro.tsx -- demonstrates current Series + manual transition pattern being replaced
- Existing component files (HeroTitle.tsx, MetricCard.tsx, FeatureCard.tsx) -- props interfaces verified

### Tertiary (LOW confidence)
- staticFile() behavior in calculateMetadata context -- assumed to work based on Remotion docs pattern, but not explicitly tested in this session. Flagged as Assumption A1.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all packages verified installed at correct versions in package.json
- Architecture: HIGH - TransitionSeries API verified via official docs and package exports; duration formula confirmed
- Pitfalls: HIGH - transition overlap math is well-documented; audio fallback pattern explicitly required by CONTEXT
- TimelineBuilder design: MEDIUM - API design is Claude's discretion; specific edge cases (path traversal, audio encoding padding) need implementation validation

**Research date:** 2026-04-11
**Valid until:** 30 days (Remotion 4.x is stable; no breaking changes expected)
