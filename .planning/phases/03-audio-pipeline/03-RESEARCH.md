# Phase 3: Audio Pipeline - Research

**Researched:** 2026-04-11
**Domain:** TTS generation, audio processing, subtitle rendering, audio mixing in Remotion
**Confidence:** MEDIUM

## Summary

This phase delivers the complete audio pipeline: text-to-speech via local inference, word-level timestamp extraction, subtitle rendering with karaoke mode, background music/sound effects, and FFmpeg-based audio mixing with auto-ducking.

**Critical discovery:** CONTEXT.md assumes "Kokoro via Ollama REST API (localhost:11434/api/generate)", but Ollama does NOT have a native TTS audio output API. Ollama's `/api/generate` endpoint produces text tokens only -- it cannot output WAV/PCM audio. Kokoro-82M is a Python-based model (pip package `kokoro`) that runs via FastAPI, not via Ollama. This means the TTS integration strategy needs adjustment: either (a) run Kokoro as a local Python FastAPI server and call it from Node.js via HTTP, (b) use Kokoro's pip API in a child process, or (c) evaluate Orpheus-TTS which has experimental Ollama integration but outputs audio tokens that need a SNAC decoder (not raw WAV). The planner must address this architectural gap before implementation begins.

Whisper.cpp integration via `@remotion/install-whisper-cpp` is well-documented and straightforward -- it provides `installWhisperCpp()`, `downloadWhisperModel()`, and `transcribe()` functions that return word-level timestamps natively. FFmpeg (7.1.1 installed) handles audio mixing and ducking via CLI. The SubtitleOverlay Remotion component is a new build using `useCurrentFrame()` + `interpolate()` for frame-driven karaoke highlighting.

**Primary recommendation:** Pivot TTS strategy from "Ollama REST API" to "Kokoro FastAPI local server" (Python subprocess managed by Node.js), keeping all other CONTEXT.md decisions intact.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### TTS 集成策略
- 主力 TTS 模型：Kokoro（82M 轻量级，config 已预设 model: "kokoro"）。先测试中文质量，不够好再切 Qwen3-TTS
- 逐词时间戳：TTS 生成音频后用 Whisper.cpp 做强制对齐，输出 word-level timestamps（AUD-02）
- TTS 调用方式：Ollama REST API（localhost:11434/api/generate），Node.js fetch 调用，输出保存为 WAV
- TTS 生成时机：Remotion 渲染前的预生成步骤，独立 Node.js 脚本，不在 React 组件内调用

#### 字幕与配音同步
- 时间戳格式：JSON word-level，每个词带 start/end 帧号，比 SRT 更灵活，直接用于 Remotion 帧驱动
- 字幕渲染风格：双模式 — 底部居中（标准）+ 卡拉 OK（逐词高亮变色），通过 prop 切换
- 字幕字体：Noto Sans SC，与 Phase 1 CJK 字体一致，已加载
- 字幕组件 API：SubtitleOverlay 组件，接受 captions prop（word 数组 + 时间戳），用 useCurrentFrame() 驱动高亮，与 @remotion/captions 类型兼容

#### 音频混音管线
- 混音工具：FFmpeg CLI（系统已安装），用 child_process 调用 ffmpeg 混音，输出单轨 WAV
- Ducking 行为：自动 ducking — 配音活跃时音乐自动降音（-15dB），配音结束后渐回，阈值和幅度可配置
- 背景音乐来源：内置 royalty-free 音乐，放在 public/assets/audio/music/，3-5 首不同风格
- 音效系统：预设音效库（whoosh/click/pop），放在 public/assets/audio/sfx/，转场组件按类型自动匹配

#### 音频文件组织与管线集成
- 生成音频存储路径：projects/{id}/audio/，与现有 PipelineConfig.audioDir 一致
- 文件命名约定：{sceneId}_{type}.{ext}（如 hero_voiceover.wav, hero_subtitles.json）
- 与 TimelineBuilder 集成：直接复用 — TTS 生成的音频路径传入 SceneConfig.audioPath
- Whisper.cpp 安装：@remotion/install-whisper-cpp（官方 Remotion 包，Metal 加速）

### Claude's Discretion
- TTS 服务的具体封装层级和错误处理策略
- SubtitleOverlay 组件的动画细节（淡入、位置偏移等）
- FFmpeg 混音命令的具体参数（采样率、比特率、编码器）
- Ducking 的具体时间窗口和渐变曲线
- 背景音乐和音效文件的具体选择和来源

### Deferred Ideas (OUT OF SCOPE)
- 多风格模板的音乐自动匹配 — 等 Phase 5 (One-Click Pipeline)
- AI 生成音乐 — 需要额外工具链，v2 考虑
- 语音克隆 — Qwen3-TTS 支持，但当前不需要
- 实时音频预览 — 当前为预生成模式
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUD-01 | Local TTS integration via Ollama (Qwen3-TTS or Orpheus) with pluggable voice backend | See TTS Strategy section -- Ollama API gap requires strategy adjustment |
| AUD-02 | TTS produces per-word timestamps for subtitle sync | Whisper.cpp `transcribe()` returns word-level timestamps natively |
| AUD-03 | Audio-driven scene timing (render audio first, measure duration, set scene length) | TimelineBuilder already supports audioPath + min/max duration |
| AUD-04 | Professional subtitle rendering (word-by-word highlights, fade-in, position control) | SubtitleOverlay via useCurrentFrame() + interpolate(), dual mode |
| AUD-05 | Background music integration with volume mixing | FFmpeg amerge/sidechaincompress for ducking |
| AUD-06 | Sound effects system (whoosh, click, pop for transitions) | Static audio files + FFmpeg mixing |
| AUD-07 | Audio mixing pipeline (voiceover + music + SFX, final mix) | FFmpeg CLI pipeline with configurable ducking |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@remotion/install-whisper-cpp` | 4.0.448 | Whisper.cpp install + transcription with word timestamps | Official Remotion package. Provides `installWhisperCpp()`, `downloadWhisperModel()`, `transcribe()`. Returns word-level timestamps natively. `[VERIFIED: npm registry]` |
| `@remotion/captions` | 4.0.448 | Caption data model, SRT import/export | Official Remotion package. Already installed. Provides `parseCaptions()`, `serializeCaptions()`, caption types. `[VERIFIED: npm registry]` |
| `@remotion/media-utils` | 4.0.448 | `getAudioDurationInSeconds()`, `getAudioData()`, `visualizeAudio()` | Official Remotion package. Already installed. Essential for audio-driven timing. `[VERIFIED: npm registry]` |
| FFmpeg | 7.1.1 (system) | Audio mixing, ducking, format conversion | Already installed at `/opt/homebrew/bin/ffmpeg`. Industry standard for audio processing. `[VERIFIED: system check]` |
| `zod` | 4.3.6 | Schema validation for pipeline data contracts | Already installed. Validate TTS output, timestamp JSON, mix config. `[VERIFIED: package.json]` |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `kokoro` (pip) | latest | Python TTS inference | TTS generation. Run as FastAPI server, called from Node.js via HTTP. `[CITED: medium.com guide, huggingface.co/hexgrad/Kokoro-82M]` |
| `ollama` (npm) | 0.6.3 | Ollama Node.js client | NOT for TTS (see pitfall). Only for LLM (script generation in Phase 4). `[VERIFIED: npm registry]` |
| `wav-encoder` | latest | PCM to WAV encoding in Node.js | If TTS returns raw PCM samples that need WAV wrapping. `[CITED: npmjs.com]` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Kokoro (Python FastAPI) | Orpheus-TTS via Ollama | Orpheus outputs SNAC audio tokens requiring a decoder step. Less mature, more complex pipeline. Kokoro has cleaner WAV output. |
| Kokoro (Python FastAPI) | Piper TTS | Piper is faster but lower quality. Limited Chinese support. Kokoro preferred for bilingual content. |
| FFmpeg CLI (child_process) | `fluent-ffmpeg` npm | `fluent-ffmpeg` is a thin wrapper around FFmpeg CLI. Adds dependency for marginal DX improvement. Direct CLI calls are simpler and more debuggable. |

**Installation:**
```bash
# Remotion whisper package (Phase 3 core dependency)
npm install @remotion/install-whisper-cpp@4.0.448

# Python TTS (run outside npm)
pip install kokoro  # or pip install kokoro-onnx for CPU-optimized
# Then start as FastAPI server: python -m kokoro.server --port 8000
```

**Version verification:** All @remotion/* packages locked at 4.0.448 (verified 2026-04-11). FFmpeg 7.1.1 (verified system check). Ollama client 0.6.3 (verified npm registry).

## Architecture Patterns

### Recommended Project Structure
```
src/
├── pipeline/
│   ├── TimelineBuilder.ts          # (existing) Audio-driven scene timing
│   ├── TtsService.ts               # (NEW) TTS abstraction layer
│   ├── WhisperTranscriber.ts       # (NEW) Whisper.cpp transcription wrapper
│   ├── AudioMixer.ts               # (NEW) FFmpeg audio mixing pipeline
│   └── __tests__/
│       ├── timeline-builder.test.ts # (existing)
│       ├── tts-service.test.ts      # (NEW) Wave 0
│       ├── whisper-transcriber.test.ts # (NEW) Wave 0
│       └── audio-mixer.test.ts      # (NEW) Wave 0
├── components/new/
│   ├── SubtitleOverlay.tsx          # (NEW) Subtitle rendering component
│   ├── SubtitleOverlay.test.tsx     # (NEW) Unit tests
│   └── index.ts                     # Update exports
├── config/
│   └── index.ts                     # Extend TTSConfig for new backend
└── design-system/
    └── tokens.ts                    # Add subtitle styling tokens
```

### Pattern 1: TTS Service Abstraction (Pluggable Backend)
**What:** Interface-based TTS service that can swap backends (Kokoro, Orpheus, Qwen3-TTS).
**When to use:** CONTEXT.md requires "pluggable voice backend" (AUD-01). The TTS service abstracts over different inference backends.
**Example:**
```typescript
// Source: Design based on CONTEXT.md "pluggable voice backend" requirement
interface TtsService {
  synthesize(text: string, options?: TtsOptions): Promise<TtsResult>;
  getVoices(): Promise<VoiceInfo[]>;
}

interface TtsResult {
  audioPath: string;       // Path to generated WAV file
  durationSeconds: number; // Audio duration
}

interface TtsOptions {
  voice?: string;
  speed?: number;
  outputPath?: string;
}
```

### Pattern 2: Pre-Render Pipeline Step
**What:** TTS runs as a standalone Node.js script BEFORE Remotion rendering, not inside React components.
**When to use:** CONTEXT.md explicitly states "TTS 生成时机：Remotion 渲染前的预生成步骤，独立 Node.js 脚本，不在 React 组件内调用".
**Example:**
```typescript
// scripts/generate-audio.ts — Run before remotion render
import { TtsService } from '../src/pipeline/TtsService';
import { WhisperTranscriber } from '../src/pipeline/WhisperTranscriber';
import { AudioMixer } from '../src/pipeline/AudioMixer';

const tts = new TtsService({ backend: 'kokoro' });
const whisper = new WhisperTranscriber();
const mixer = new AudioMixer();

// 1. Generate TTS audio for each scene
for (const scene of scenes) {
  const result = await tts.synthesize(scene.narration, {
    outputPath: `projects/${projectId}/audio/${scene.id}_voiceover.wav`
  });
  // 2. Transcribe for word timestamps
  const captions = await whisper.transcribe(result.audioPath, { fps: 30 });
  fs.writeFileSync(`projects/${projectId}/audio/${scene.id}_subtitles.json`, JSON.stringify(captions));
}
// 3. Mix final audio (voiceover + BGM + SFX)
await mixer.mix({ voiceover, bgm, sfx, outputPath: '...' });
```

### Pattern 3: SubtitleOverlay with Karaoke Mode
**What:** Remotion component that renders subtitles driven by `useCurrentFrame()`, with standard and karaoke modes.
**When to use:** AUD-04 requires "word-by-word highlights, fade-in, position control".
**Example:**
```typescript
// Source: Remotion animation patterns from CLAUDE.md
interface SubtitleWord {
  text: string;
  startFrame: number;  // Frame when this word starts
  endFrame: number;    // Frame when this word ends
}

interface SubtitleOverlayProps {
  words: SubtitleWord[];
  mode: 'standard' | 'karaoke';
  fontSize?: number;
  position?: 'bottom-center' | 'top-center';
}

// Inside component:
const frame = useCurrentFrame();
const currentWord = words.find(w => frame >= w.startFrame && frame <= w.endFrame);

// Karaoke: highlight active word, dim past/future
const wordOpacity = words.map(w => {
  if (frame < w.startFrame) return 0.4;  // future: dimmed
  if (frame > w.endFrame) return 1.0;    // past: full
  return 1.0;  // current: highlighted color
});
```

### Pattern 4: FFmpeg Audio Mixing with Ducking
**What:** FFmpeg CLI command chain for mixing voiceover + BGM + SFX with automatic ducking.
**When to use:** AUD-05, AUD-06, AUD-07 require background music, SFX, and mixing with ducking.
**Example:**
```bash
# FFmpeg ducking: BGM volume drops when voiceover is active
ffmpeg -i voiceover.wav -i bgm.mp3 -i sfx.wav \
  -filter_complex "\
    [1:a]volume=0.3[bgm]; \
    [0:a][bgm]sidechaincompress=threshold=-20dB:ratio=4:attack=200:release=500[mixed_bgm]; \
    [mixed_bgm][2:a]amix=inputs=2:duration=first[out]" \
  -map "[out]" -ar 48000 -ac 2 output.wav
```

### Anti-Patterns to Avoid
- **Calling TTS inside React components:** Non-deterministic, slow, breaks Remotion's frame-based rendering. Always pre-render audio. `[CITED: CLAUDE.md animation guidelines]`
- **Using CSS animations for subtitle appearance:** Flickers during Remotion render. Use `useCurrentFrame()` + `interpolate()`. `[CITED: CLAUDE.md Don'ts]`
- **Using `setTimeout`/`Date.now()` for timing in audio pipeline scripts:** Use frame-based timing in Remotion components; use audio duration (seconds) in pipeline scripts. `[CITED: CLAUDE.md What NOT to Use]`
- **Hardcoding audio paths:** Use PipelineConfig.audioDir + naming convention from CONTEXT.md. `[CITED: CONTEXT.md file org]`

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Audio transcription with word timestamps | Custom speech-to-text with Web Audio API | `@remotion/install-whisper-cpp` `transcribe()` | Whisper.cpp is optimized for local inference with Metal acceleration on Apple Silicon. Returns word-level timestamps natively. |
| Audio format conversion | Manual WAV/PCM encoding | FFmpeg CLI | Handles all format conversions, sample rate normalization, channel mixing. Battle-tested. |
| Audio ducking / sidechain compression | Custom amplitude analysis + volume adjustment | FFmpeg `sidechaincompress` filter | Proper DSP with attack/release curves. No need to reinvent. |
| Caption data model | Custom JSON schema for subtitles | `@remotion/captions` types + Zod extension | Official Remotion caption types with SRT import/export. Extend with Zod for validation. |
| Audio duration measurement | Spawn `ffprobe` and parse output | `@remotion/media-utils` `getAudioDurationInSeconds()` | Already used by TimelineBuilder. Returns float seconds directly. |

**Key insight:** Audio processing has mature, battle-tested tools. The value is in orchestration (chaining TTS -> Whisper -> FFmpeg), not in reimplementing any individual step.

## Common Pitfalls

### Pitfall 1: Ollama TTS API Does Not Exist
**What goes wrong:** Code calls `localhost:11434/api/generate` expecting WAV audio output, but receives text tokens only. TTS audio never gets generated.
**Why it happens:** CONTEXT.md assumes Ollama has a TTS audio endpoint, but Ollama's API is text-generation only. GitHub issue #11021 is an open feature request for native TTS support. `[CITED: github.com/ollama/ollama/issues/11021]`
**How to avoid:** Use Kokoro as a separate Python FastAPI server (or use Piper/Orpheus with their native inference). Call TTS via HTTP to the Python server, not via Ollama.
**Warning signs:** Ollama API response contains text tokens, not binary audio data.

### Pitfall 2: Whisper.cpp Model Not Downloaded
**What goes wrong:** `transcribe()` fails because Whisper model files are missing. First-time setup requires explicit `downloadWhisperModel()`.
**Why it happens:** `@remotion/install-whisper-cpp` installs the Whisper.cpp binary but does NOT auto-download models. Models must be downloaded separately (base/small/large). `[CITED: remotion.dev/docs/install-whisper-cpp]`
**How to avoid:** Include model download in setup script. Use `base` model (74MB) for Chinese+English -- sufficient accuracy for subtitle sync, fast on M4 Pro.
**Warning signs:** `transcribe()` throws ENOENT or model-not-found error.

### Pitfall 3: Audio Sample Rate Mismatch
**What goes wrong:** TTS outputs 24kHz audio, FFmpeg mixes with 44.1kHz BGM, final audio has artifacts or wrong pitch.
**Why it happens:** Different audio sources have different sample rates. FFmpeg will resample, but quality depends on the resampler used.
**How to avoid:** Normalize all audio to 48kHz early in the pipeline. TTS output -> normalize to 48kHz WAV -> mix with 48kHz BGM -> final 48kHz output.
**Warning signs:** Audio sounds distorted, pitch-shifted, or has clicking artifacts.

### Pitfall 4: Subtitle Timing Drift
**What goes wrong:** Subtitles gradually go out of sync with audio over the course of a long video.
**Why it happens:** Accumulated floating-point errors when converting between seconds and frames, or when concatenating audio segments with slight gaps.
**How to avoid:** Use integer frame numbers (not float seconds) as the canonical timeline. Convert once at the start, not repeatedly. Use `Math.round()` consistently.
**Warning signs:** Subtitles are synced at video start but drift by end.

### Pitfall 5: FFmpeg Ducking Timing Mismatch
**What goes wrong:** BGM ducking doesn't align with voiceover timing -- music drops too early or too late.
**Why it happens:** FFmpeg sidechaincompress attack/release parameters need tuning for speech patterns. Default values may not match the voiceover cadence.
**How to avoid:** Start with conservative values (attack=200ms, release=500ms), test with real voiceover, and expose as configurable parameters. CONTEXT.md says "threshold and amplitude configurable".
**Warning signs:** Music volume changes feel unnatural or lag behind speech.

## Code Examples

### Whisper.cpp Transcription with Word Timestamps
```typescript
// Source: [CITED: remotion.dev/docs/install-whisper-cpp/transcribe]
import { installWhisperCpp, downloadWhisperModel, transcribe } from '@remotion/install-whisper-cpp';
import path from 'path';

const WHISPER_DIR = path.join(process.cwd(), '.whisper');

// One-time setup
await installWhisperCpp(WHISPER_DIR);
await downloadWhisperModel('base', WHISPER_DIR); // 74MB, good for zh+en

// Transcribe audio file
const result = await transcribe({
  modelPath: path.join(WHISPER_DIR, 'ggml-base.bin'),
  audioPath: 'projects/demo/audio/hero_voiceover.wav',
  whisperCppPath: path.join(WHISPER_DIR, 'main'),
});

// result contains word-level timestamps:
// result.segments[].words[].start (seconds)
// result.segments[].words[].end (seconds)
// result.segments[].words[].text (word string)
```

### Converting Whisper Timestamps to Frame Numbers
```typescript
// Convert word timestamps (seconds) to frame numbers for Remotion
function wordsToFrameTimestamps(
  words: Array<{ text: string; start: number; end: number }>,
  fps: number
): Array<{ text: string; startFrame: number; endFrame: number }> {
  return words.map(w => ({
    text: w.text,
    startFrame: Math.round(w.start * fps),
    endFrame: Math.round(w.end * fps),
  }));
}
```

### FFmpeg Normalize Audio to 48kHz WAV
```bash
ffmpeg -i input.wav -ar 48000 -ac 2 -sample_fmt s16 output_48k.wav
```

### SubtitleOverlay Component (Skeleton)
```typescript
// Source: Remotion animation patterns from CLAUDE.md
import { useCurrentFrame, useVideoConfig, interpolate, AbsoluteFill } from 'remotion';
import { COLORS, FONTS, SIZES } from '../../design-system/tokens';

interface SubtitleWord {
  text: string;
  startFrame: number;
  endFrame: number;
}

interface SubtitleOverlayProps {
  words: SubtitleWord[];
  mode?: 'standard' | 'karaoke';
  startDelay?: number;
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  words,
  mode = 'standard',
  startDelay = 0,
}) => {
  const frame = useCurrentFrame() - startDelay;
  const { fps } = useVideoConfig();

  // Overall subtitle container fade-in
  const containerOpacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: containerOpacity, pointerEvents: 'none' }}>
      <div style={{
        position: 'absolute',
        bottom: 80,
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 8,
        maxWidth: '80%',
      }}>
        {words.map((word, i) => {
          const isCurrent = frame >= word.startFrame && frame <= word.endFrame;
          const isPast = frame > word.endFrame;

          return (
            <span key={i} style={{
              fontFamily: FONTS.text,
              fontSize: 36,
              color: mode === 'karaoke'
                ? (isCurrent ? COLORS.primary : isPast ? COLORS.text : COLORS.textSecondary)
                : COLORS.text,
              textShadow: '0 2px 8px rgba(0,0,0,0.8)',
              transition: 'none', // IMPORTANT: no CSS transitions in Remotion
            }}>
              {word.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Cloud TTS (ElevenLabs, Azure) | Local TTS (Kokoro, Piper) | 2024-2025 | No network dependency, no API costs, privacy |
| SRT subtitle files | JSON word-level timestamps | Remotion 4.x | Frame-accurate, no parsing overhead, direct use in React |
| Manual audio ducking | FFmpeg sidechaincompress | Industry standard | Automatic, configurable, professional quality |
| Web Speech API | Whisper.cpp local | 2024+ | Better accuracy, works offline, word-level timestamps |

**Deprecated/outdated:**
- Edge TTS: Online-only, conflicts with local-first requirement. 3 redundant packages in package.json from Phase 0 should be cleaned up.
- Ollama TTS via `/api/generate`: Does not produce audio output. GitHub issue #11021 is still open. `[CITED: github.com/ollama/ollama/issues/11021]`

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Kokoro TTS can be run as a Python FastAPI server on M4 Pro | Standard Stack | HIGH -- if Kokoro Python server doesn't work or has issues on this machine, need alternative TTS backend (Piper, Orpheus) |
| A2 | Kokoro TTS supports Chinese language output with acceptable quality | Standard Stack | MEDIUM -- STATE.md blocker already flags this: "TTS model selection requires evaluation with real Chinese tech content scripts". May need to switch to Qwen3-TTS or Piper. |
| A3 | Ollama does NOT produce audio output via its REST API | Common Pitfalls | HIGH -- if Ollama has added TTS audio output since training data cutoff, the architecture would be simpler. Verify with current Ollama docs. |
| A4 | Whisper.cpp `transcribe()` supports Chinese language with the `base` model | Code Examples | MEDIUM -- base model handles Chinese at basic level. `small` model may be needed for better Chinese accuracy. |
| A5 | FFmpeg sidechaincompress filter handles ducking without additional plugins | Code Examples | LOW -- sidechaincompress is a built-in FFmpeg filter, widely used. Very low risk. |

## Open Questions (RESOLVED)

1. **TTS Backend Architecture**
   - What we know: Ollama does not have a native TTS audio API. Kokoro is Python-based.
   - What's unclear: Exact deployment pattern -- should Kokoro run as a persistent FastAPI server, or be invoked per-request via a Python subprocess?
   - Recommendation: Use a persistent FastAPI server on a local port (e.g., 8000). Node.js calls `http://localhost:8000/tts` with text, receives WAV. This avoids Python startup overhead per request. Add a health check endpoint and auto-start logic.

2. **Kokoro Chinese Quality**
   - What we know: Kokoro-82M primarily trained on English. Chinese support quality unknown.
   - What's unclear: Whether Kokoro produces acceptable Chinese TTS for video voiceovers.
   - Recommendation: Test with real Chinese tech content scripts first (5-10 sentences). If quality is insufficient, switch to Piper TTS (has Chinese models) or Qwen3-TTS (if it has a local inference path outside Ollama).

3. **Royalty-Free BGM and SFX Sources**
   - What we know: CONTEXT.md says "内置 royalty-free 音乐，放在 public/assets/audio/music/".
   - What's unclear: Which specific tracks to include, and licensing verification.
   - Recommendation: Use Freesound.org (CC0) or Pixabay Music (free for commercial use). Select 3-5 ambient/tech tracks. This is Claude's discretion per CONTEXT.md.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| FFmpeg | Audio mixing, format conversion | Yes | 7.1.1 | -- |
| Ollama (runtime) | LLM (Phase 4), NOT for TTS | Yes (not running) | 0.18.2 | Start with `ollama serve` |
| Ollama TTS models | AUD-01 TTS | **No** | -- | No Kokoro model installed. Must use Python Kokoro instead. |
| Python + pip | Kokoro TTS server | Needs verification | -- | If Python unavailable, use Piper (has Node.js bindings) |
| Node.js | All pipeline scripts | Yes | (already in use) | -- |
| `@remotion/install-whisper-cpp` | AUD-02 word timestamps | **No** | -- | Must install: `npm install @remotion/install-whisper-cpp@4.0.448` |
| Whisper model files | AUD-02 word timestamps | **No** | -- | Must download via `downloadWhisperModel('base', dir)` |

**Missing dependencies with no fallback:**
- Python + pip: Required for Kokoro TTS server. If not installed, TTS strategy must change entirely.
- Kokoro pip package: Must be installed via `pip install kokoro` or equivalent.

**Missing dependencies with fallback:**
- None -- all other dependencies are either installed (FFmpeg, Node.js, Ollama) or installable via npm/pip.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.4 |
| Config file | `vitest.config.ts` |
| Quick run command | `npx vitest run src/pipeline/__tests__` |
| Full suite command | `npm test` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUD-01 | TTS synthesize() returns WAV path + duration | unit (mocked HTTP) | `npx vitest run src/pipeline/__tests__/tts-service.test.ts` | No -- Wave 0 |
| AUD-02 | Whisper transcribe() returns word timestamps with start/end seconds | unit (mocked) | `npx vitest run src/pipeline/__tests__/whisper-transcriber.test.ts` | No -- Wave 0 |
| AUD-03 | TimelineBuilder uses audio duration for scene frames | unit (already tested) | `npx vitest run src/pipeline/__tests__/timeline-builder.test.ts` | Yes |
| AUD-04 | SubtitleOverlay renders words with correct frame-based highlighting | unit | `npx vitest run src/components/new/SubtitleOverlay.test.tsx` | No -- Wave 0 |
| AUD-05 | AudioMixer applies ducking to BGM when voiceover active | unit (mocked FFmpeg) | `npx vitest run src/pipeline/__tests__/audio-mixer.test.ts` | No -- Wave 0 |
| AUD-06 | SFX files exist and can be mixed into output | integration (file check) | Manual: verify files in public/assets/audio/sfx/ | No -- Wave 0 |
| AUD-07 | Full mix pipeline (voiceover + BGM + SFX) produces valid WAV | integration | Manual: run mix script, verify output with ffprobe | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/pipeline/__tests__`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/pipeline/__tests__/tts-service.test.ts` -- covers AUD-01
- [ ] `src/pipeline/__tests__/whisper-transcriber.test.ts` -- covers AUD-02
- [ ] `src/pipeline/__tests__/audio-mixer.test.ts` -- covers AUD-05, AUD-06, AUD-07
- [ ] `src/components/new/SubtitleOverlay.test.tsx` -- covers AUD-04
- [ ] `@remotion/install-whisper-cpp` package install -- required for Whisper integration
- [ ] Python + Kokoro verification -- required for TTS

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | N/A -- local-only tool, no user auth |
| V3 Session Management | No | N/A |
| V4 Access Control | No | N/A -- local-only tool |
| V5 Input Validation | Yes | Zod schemas validate all pipeline data contracts (TTS config, timestamp JSON, mix config). Path traversal prevention in SceneConfigSchema already implemented. |
| V6 Cryptography | No | N/A -- no encryption needed |

### Known Threat Patterns for Audio Pipeline

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Path traversal in audio file paths | Tampering | Zod refine for `..` prevention (already in SceneConfigSchema). Apply same pattern to TTS output paths. |
| Command injection via FFmpeg args | Tampering | Never pass user input directly to FFmpeg. Use fixed command templates with validated parameters. |
| Malicious audio files (if loaded from untrusted source) | DoS | FFmpeg handles malformed media gracefully. No untrusted audio sources in this pipeline. |
| Large audio files causing OOM | DoS | Set max audio duration limits in TTS service. Clamp with min/max in TimelineBuilder (already implemented). |

## Sources

### Primary (HIGH confidence)
- `@remotion/install-whisper-cpp` npm registry (v4.0.448, verified 2026-04-11)
- `@remotion/captions` npm registry (v4.0.448, verified 2026-04-11)
- `@remotion/media-utils` npm registry (v4.0.448, verified 2026-04-11)
- FFmpeg system check (v7.1.1 at /opt/homebrew/bin/ffmpeg, verified 2026-04-11)
- Ollama system check (v0.18.2 client, no TTS models installed, verified 2026-04-11)
- Project package.json (current deps verified)
- [Remotion Docs: @remotion/install-whisper-cpp](https://www.remotion.dev/docs/install-whisper-cpp/) - install, download, transcribe API
- [Remotion Docs: transcribe()](https://www.remotion.dev/docs/install-whisper-cpp/transcribe) - word-level timestamps
- CLAUDE.md - animation guidelines, forbidden patterns, design system

### Secondary (MEDIUM confidence)
- [Ollama GitHub Issue #11021 - Native TTS support](https://github.com/ollama/ollama/issues/11021) - confirms no native TTS API
- [Kokoro-82M on HuggingFace](https://huggingface.co/hexgrad/Kokoro-82M) - model details
- [Building Local Voice AI Stack: Whisper + Ollama + Kokoro on Apple Silicon](https://dev.to/xadenai/building-a-local-voice-ai-stack-whisper-ollama-kokoro-tts-on-apple-silicon-eo0) - integration patterns
- [Kokoro TTS Local Setup Guide](https://medium.com/@shrinath.suresh/setting-up-kokoro-tts-locally-a-complete-beginner-friendly-guide-c1eaade469ca) - FastAPI deployment

### Tertiary (LOW confidence)
- [Orpheus TTS on Ollama](https://ollama.com/legraphista/Orpheus:latest) - alternative TTS via Ollama (untested, needs SNAC decoder)
- [TinyTTS Node.js](https://opensourcebeat.com/article/i-built-a-16m-parameter-offline-text-to-speech-engine-for-nodejs-heres-how/) - lightweight Node.js TTS (1.6M params, low quality)

## Metadata

**Confidence breakdown:**
- Standard stack: MEDIUM - Whisper.cpp and FFmpeg are HIGH confidence, but TTS backend (Kokoro via Python) needs verification on this machine
- Architecture: MEDIUM - patterns are sound but TTS service architecture needs adjustment from Ollama to Python FastAPI
- Pitfalls: HIGH - Ollama TTS gap is a critical finding that prevents the planned approach from working

**Research date:** 2026-04-11
**Valid until:** 14 days (TTS landscape is evolving rapidly; Ollama may add native TTS support)
