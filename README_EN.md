<div align="center">

# 🎬 ContentFlow

**AI-Powered Tech Tutorial Video Generator**

A professional Remotion component library + AI automation pipeline.
Give it a topic, and it generates script → voiceover → visual components → rendered video with FilmStorm-level quality.

[![Remotion 4.0](https://img.shields.io/badge/Remotion-4.0.448-007AFF?style=flat-square&logo=remotion)](https://remotion.dev)
[![React 19](https://img.shields.io/badge/React-19.2.3-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![Vitest](https://img.shields.io/badge/Tests-235%20%E2%9C%85-6DA13F?style=flat-square&logo=vitest)](https://vitest.dev)

[中文文档](README.md) · [Quick Start](#-quick-start) · [Components](#-components) · [AI Agent Skills](#-ai-agent-skills) · [Contributing](CONTRIBUTING.md)

</div>

---

## 🚀 Quick Start

### Interactive Setup

```bash
git clone https://github.com/clear2x/ContentFlow.git
cd ContentFlow
bash scripts/setup.sh
```

The setup script guides you through:

1. **Choose your AI Agent** — Claude Code / Codex / Other
2. **Choose install scope** — Global (`~/.claude/skills/`) or project (`.claude/skills/`)
3. **Auto-install** — Node.js deps, Python TTS backends, voice models, FFmpeg check

After setup, your agent automatically gains video generation skills.

### Three Ways to Use

After installation, simply tell your agent:

**Scenario 1: Topic only**
```
Generate a tech tutorial video about "Rust vs Go performance comparison"
```
Agent researches topic → generates script → draws ASCII storyboard → runs ContentFlow pipeline → returns video.

**Scenario 2: URL provided**
```
Generate a video based on https://example.com/article
```
Agent reads webpage → supplements with research → generates script → produces video.

**Scenario 3: File provided**
```
Generate a video based on ./report.pdf
```
Agent reads file (.pdf/.docx/.txt/.md) → generates script → produces video.

### Preview Components

```bash
npm run dev
```

Opens Remotion Studio at `http://localhost:3000` to browse all component demos.

---

## 🧩 Components

ContentFlow provides **40+ professional video components** covering titles, charts, code, architecture, flows, and all common scenarios.

### 📝 Title & Text

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **HeroTitle** | Opening titles | Reveal animation + glow sweep + floating particles |
| **SectionTitle** | Chapter headers | Section number + progress bar |
| **ParagraphText** | Body text | Multi-line text + keyword highlighting |
| **TypewriterText** | Typing effect | Character-by-character reveal |
| **CommentBubble** | Chat bubbles | Avatar + bubble animation |
| **SubtitleOverlay** | Subtitles | Word-level sync / karaoke mode |
| **CalloutBox** | Alert boxes | Tips/warnings/notes with colored left border |
| **BadgeRow** | Tag row | Staggered pop-in badge/chip animation |
| **HighlightQuote** | Highlighted quotes | Accent quote with attribution |
| **DividerSlide** | Section divider | Animated separator between sections |

### 📊 Data & Charts

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **BarChart** | Bar charts | Growing animation + value labels |
| **LineChart** | Line charts | Progressive path drawing |
| **PieChart** | Pie charts | Spring expand + percentage labels |
| **DonutChart** | Donut charts | Center label + proportion display |
| **GaugeChart** | Gauge meter | Arc progress + glow effect |
| **DataTable** | Tables | Zebra striping + row entrance animation |
| **MetricCard** | Metrics | Animated number counting |
| **MetricRow** | Metric row | Side-by-side metric comparison |
| **IconStat** | Icon stats | Icon + value + glassmorphism card |
| **ProgressBar** | Progress bars | Fill animation + glossy effect |
| **ScoreCard** | Score card | Multi-dimension ratings + progress bars + total |
| **DataHighlight** | Data callout | Emphasized data point |
| **CausalGraph** | Causal diagrams | Node-link + animated edges |
| **KnowledgeWeb** | Knowledge graphs | Center-radial layout |
| **EvolutionTree** | Version trees | Timeline progression |

### 🃏 Cards & Layout

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **FeatureGrid** | Feature grid | Icon + title + description cards |
| **FeatureCard** | Feature card | Standalone card component |
| **ComparisonCards** | Comparisons | Side-by-side with highlight |
| **AnimatedList** | Feature lists | Staggered entrance + check animation |
| **ProductIntro** | Product intro | Full-screen product showcase |
| **TabView** | Tab switcher | Multi-perspective comparison |
| **AccordionList** | Accordion/FAQ | Expandable Q&A sections |
| **ImageCaption** | Image display | Image + caption + subcaption |

### 🔧 Process & Architecture

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **ProcessFlow** | Flow diagrams | Step status + progress bar |
| **CodeTerminal** | Code display | macOS terminal + line typing + syntax highlight |
| **CodeDiff** | Code diff | Before/after comparison + red/green markers |
| **LayeredStack** | Layered arch | Tech stack / protocol layer visualization |
| **TreeDiagram** | Tree diagrams | File trees / dependency trees |
| **KeyValueList** | Key-value list | Config / env var display |
| **NetworkTopology** | Network topology | System architecture / infrastructure diagram |
| **SteppedTimeline** | Step timeline | Tutorial steps / historical events |
| **CountdownTimer** | Countdown | Ring progress + large center value |

### 🎨 Visual Effects

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **Transitions** | Scene transitions | Fade / Slide / LightSweep / ZoomBlur / CurtainReveal |
| **ThreeScene** | 3D scenes | Three.js via @remotion/three |
| **MotionBlurWrapper** | Motion blur | CameraMotionBlur effect |
| **LightLeakOverlay** | Light leaks | Cinematic light effect |
| **LottieAnimation** | Lottie | JSON animation playback |
| **AnimeDecorOverlay** | Anime decoration | Floating sparkles + bokeh blobs |

### 🖼️ Icon Library (50+)

Based on [Heroicons](https://heroicons.com/) (MIT) and [Lucide](https://lucide.dev/) (ISC), free for commercial use.

```tsx
import { Zap, Lock, Computer } from './components/new/Icons';

<Zap size={24} color="#007AFF" strokeWidth={2} />
```

---

## 🛠️ AI Video Pipeline

ContentFlow's core is a **9-stage sequential pipeline** with Zod-validated JSON artifacts at each stage:

```
1. Research        — Agent researches topic, generates content document
2. Script          — Generate podcast dual-host script (小文 + 路老师)
3. TTS             — Synthesize voiceover (VoxCPM2 / Edge TTS / Kokoro)
4. Transcribe      — Whisper.cpp word-level transcription
5. Storyboard      — ⚠️ Agent draws ASCII frame drafts, self-reviews and adjusts
6. Scenes+Timeline — Select components + build frame allocation
7. Audio Mix       — Audio normalization + BGM ducking
8. Render          — Remotion renders to MP4
9. Review          — FFmpeg keyframe extraction + Ollama vision quality check
```

### Pipeline Artifacts

| Stage | Output | Format |
|-------|--------|--------|
| Research | `01-research/research.md` | Markdown content document |
| Script Generation | `02-script/script.json` | `{ title, topic, segments: [...], speakers }` |
| TTS Synthesis | `03-tts/segment-*.wav` + `timing.json` | WAV + JSON |
| Whisper Transcription | `04-transcribe/words/segment-*-words.json` | Per-word timestamps |
| Storyboard | `05-storyboard/storyboard.json` | ASCII frame drafts + review results |
| Scenes + Timeline | `06-scenes/scenes.json` + `timeline.json` | Scene list + frame allocation |
| Audio Mixing | `07-mix/mixed.json` | Mix configuration |
| Video Render | `08-render/video.mp4` | MP4 / WebM / GIF |
| Quality Review | `09-review/review.json` | Per-frame scores + issue list |

### Resume Support

The pipeline auto-detects existing artifacts and skips completed stages. Use `--force` to rerun all stages.

---

## 🎨 Style System

4 carefully designed visual presets:

| Preset | Style | Background | Accent | Use Case |
|--------|-------|-----------|--------|----------|
| `apple-tech` | Apple Minimal | `#000000` Black | `#007AFF` Blue | Tech products, tutorials |
| `fast-code` | Developer | `#0D1117` GitHub Dark | `#39D353` Green | Programming tutorials |
| `data-viz` | Data Viz | `#FAFAFA` Light | `#FF6B00` Orange | Data analysis, reports |
| `anime-cozy` | Anime Cozy | `#FFF8F0` Cream | `#FF8BA7` Pink | Casual tutorials, beginners |

```bash
# Select via --style flag
npx tsx src/cli/index.ts generate --topic "..." --style anime-cozy
```

All components read style tokens dynamically via `useStyleTokens()` hook — no hardcoded colors.

---

## 🤖 AI Agent Skills

ContentFlow is packaged as universal skills that any AI agent can use.

### Installation

```bash
bash scripts/setup.sh
```

### Skills

| Skill | Command | Description |
|-------|---------|-------------|
| Full Pipeline | `npx tsx src/cli/index.ts generate --topic "xxx"` | Topic → Video |
| TTS Synthesis | `npx tsx src/cli/index.ts tts --text "hello"` | Text → Speech |
| Transcription | `npx tsx src/cli/index.ts transcribe --input audio.wav` | WAV → Word timestamps |
| Audio Mixing | `npx tsx src/cli/index.ts mix --project ./dir` | Voiceover + BGM |
| Scene Generation | `npx tsx src/cli/index.ts scenes --script script.json` | Script → Scene list |
| Timeline Build | `npx tsx src/cli/index.ts timeline --scenes scenes.json` | Scenes → Frame timeline |
| Video Render | `npx tsx src/cli/index.ts render --project ./dir` | Timeline → MP4 |
| Storyboard | — (Agent does this) | ASCII frame drafts + self-review (mandatory step) |

### How It Works

The agent uses **its own LLM** for research, script generation, and ASCII storyboards, then calls ContentFlow skills for rendering:

```
Agent (Claude/Codex/OpenClaw/any)
  ├── Research topic            ← Agent does this
  ├── Generate script.json      ← Agent does this
  ├── Draw ASCII storyboard     ← Agent does this (follows contentflow-storyboard.md)
  └── Call ContentFlow CLI      ← Agent invokes pipeline
        ├── tts                  Text → Speech
        ├── transcribe           Audio → Timestamps
        ├── scenes               Script → Components
        ├── timeline             Components → Frames
        └── render               Frames → MP4 video
```

All skill descriptions live in the `skills/` directory. Agents read them to understand how to use each skill.

---

## 📐 Development

### Commands

```bash
npm run dev          # 🖥️ Start Remotion Studio
npm run build        # 📦 Bundle for production
npm run lint         # 🔍 ESLint + TypeScript check
npm run test         # 🧪 Run all tests
npm run test:watch   # 👀 Watch mode
npm run upgrade      # ⬆️ Upgrade Remotion packages
```

### Creating New Components

```tsx
// src/components/new/MyComponent.tsx
import { useCurrentFrame, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export const MyComponent: React.FC = () => {
  const frame = useCurrentFrame();
  const { colors, fonts, sizes } = useStyleTokens();

  const opacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: colors.background }}>
      <div style={{ opacity, color: colors.text, fontSize: sizes.h1 }}>
        Hello ContentFlow!
      </div>
    </AbsoluteFill>
  );
};
```

### Animation Guidelines

| ✅ Use | ❌ Never |
|--------|----------|
| `useCurrentFrame()` | CSS `@keyframes` |
| `spring()` | Tailwind `animate-*` |
| `interpolate()` | Framer Motion |
| Remotion easing | `setTimeout` / `setInterval` |

> CSS animations flicker in Remotion's frame-by-frame rendering. Always use Remotion's frame-driven APIs.

---

## 🧪 Testing

```bash
npm run test                              # Run all tests
npx vitest run src/pipeline/__tests__/    # Pipeline tests only
npx vitest run --coverage                 # Generate coverage report
```

Tests cover pipeline stages, component schemas, style registry, and render profiles. See [Testing Docs](docs/TESTING.md).

---

## 🛣️ Roadmap

- [x] 🔊 VoxCPM2 TTS backend (Voice Design + voice cloning)
- [x] 🎥 Podcast dual-host mode (小文 + 路老师)
- [x] 🧩 40+ video component library
- [x] 📐 ASCII storyboard workflow
- [ ] 📱 Short video support (9:16 portrait, Douyin/Xiaohongshu)
- [ ] 🌐 Web UI visual editor
- [ ] 🔊 More TTS voices (Qwen3-TTS local)
- [ ] 🌍 Multi-language support (English, Japanese)
- [ ] ☁️ Cloud rendering (Lambda / Cloud Run)
- [ ] 📦 NPM package independent release

---

## 🤝 Contributing

Contributions welcome! See [Contributing Guide](CONTRIBUTING.md).

```bash
# 1. Fork and clone
git clone https://github.com/your-username/ContentFlow.git

# 2. Create feature branch
git checkout -b feat/my-awesome-feature

# 3. Develop and test
npm run lint && npm run test

# 4. Submit PR
```

---

## 📄 License

[MIT License](LICENSE) © 2026 ContentFlow

### Acknowledgments

- [Remotion](https://remotion.dev) — React video rendering engine
- [Recharts](https://recharts.org) — React chart library
- [Heroicons](https://heroicons.com) — SVG icons (MIT)
- [Lucide](https://lucide.dev) — SVG icons (ISC)
- [Ollama](https://ollama.com) — Local LLM runtime
- [Whisper.cpp](https://github.com/ggerganov/whisper.cpp) — Speech transcription
- [VoxCPM](https://github.com/OpenBMB/VoxCPM) — Local TTS + Voice Design

---

<div align="center">

**If you find this useful, please give it a ⭐ Star!**

</div>
