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

[中文文档](README.md) · [Quick Start](#-quick-start) · [Components](#-components-28) · [AI Agent Skills](#-ai-agent-skills) · [Contributing](CONTRIBUTING.md)

</div>

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| 🎨 **28+ Video Components** | HeroTitle, CodeTerminal, FeatureGrid, BarChart, PieChart, ProcessFlow, and more |
| 🤖 **8-Stage AI Pipeline** | Topic → Script → TTS → Transcription → Mixing → Components → Timeline → Render |
| 🎭 **4 Style Presets** | Apple Tech, Fast Code, Data Viz, Anime Cozy |
| 🖼️ **50+ SVG Icons** | Based on Heroicons + Lucide, free for commercial use |
| 🎙️ **Local TTS Voiceover** | Edge TTS, Kokoro TTS, VoxCPM2 (Voice Design), bilingual voices |
| 📝 **Word-Level Subtitles** | Whisper.cpp transcription → per-word timestamps → karaoke subtitles |
| 🎬 **Professional Transitions** | Fade, Slide, LightSweep, ZoomBlur, CurtainReveal |
| 📊 **Data Visualization** | Recharts-based BarChart, LineChart, PieChart + CausalGraph, KnowledgeWeb |
| 🏗️ **Three.js 3D Scenes** | Full 3D support via @remotion/three |
| 🎞️ **Frame-Accurate Animation** | All animations via `useCurrentFrame()` + `spring()`, no CSS animation flicker |
| 🤖 **Universal AI Agent Skills** | Packaged as skills for Claude Code, Codex, OpenClaw, and any AI agent |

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

**Scenario 1: Topic only**
```
Generate a tech tutorial video about "Rust vs Go performance comparison"
```
Agent researches topic → generates script → runs ContentFlow pipeline → returns video.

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

### Manual CLI

You can also use CLI directly:

```bash
# Full pipeline
npx tsx src/cli/index.ts generate --topic "Rust vs Go" --style apple-tech

# From file
npx tsx src/cli/index.ts generate --topic "AI Report" --source ./report.pdf

# Individual skills
npx tsx src/cli/index.ts tts --text "Hello world" --output hello.wav
npx tsx src/cli/index.ts scenes --script script.json --output scenes.json
npx tsx src/cli/index.ts render --project ./projects/my-project

# View all skills
npx tsx src/cli/index.ts help
```

### TTS Backends

| Backend | Install | Features |
|---------|---------|----------|
| Edge TTS (default) | `pip install edge-tts` | Online, works out of the box, Microsoft Neural voices |
| Kokoro TTS | `pip install kokoro-fastapi` | Local FastAPI server |
| VoxCPM2 | `pip install voxcpm` | Local CLI, Voice Design, recommended for Apple Silicon |

### Preview Components

```bash
npm run dev
```

Opens Remotion Studio at `http://localhost:3000` to browse all component demos.

---

## 🤖 AI Agent Skills

ContentFlow is packaged as universal skills that any AI agent can use.

### How It Works

```
Agent (Claude/Codex/OpenClaw/any)
  │
  ├── Reads skills/*.md → knows available skills and commands
  ├── Uses own LLM to research topic → does this itself
  ├── Generates script.json → follows schemas/script-schema.json
  │
  └── Calls ContentFlow CLI → handles what agents can't do
        ├── tts          Text → Speech
        ├── transcribe   Audio → Word timestamps
        ├── scenes       Script → Visual components
        ├── timeline     Components → Frame allocation
        └── render       Frame allocation → MP4 video
```

All skill descriptions are in the `skills/` directory. Agents read them to understand how to use each skill.

---

## 🧩 Components (28+)

### 📝 Title & Text

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **HeroTitle** | Opening titles | Reveal animation + glow sweep + floating particles |
| **SectionTitle** | Chapter headers | Section number + progress bar |
| **TypewriterText** | Typing effect | Character-by-character reveal |
| **CommentBubble** | Chat bubbles | Avatar + bubble animation |
| **SubtitleOverlay** | Subtitles | Word-level sync / karaoke mode |

### 📊 Data & Charts

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **BarChart** | Bar charts | Growing animation + value labels |
| **LineChart** | Line charts | Progressive path drawing |
| **PieChart** | Pie charts | Spring expand + percentage labels |
| **DataTable** | Tables | Zebra striping + row entrance animation |
| **MetricCard** | Metrics | Animated number counting |
| **CausalGraph** | Causal diagrams | Node-link + animated edges |
| **KnowledgeWeb** | Knowledge graphs | Center-radial layout |
| **EvolutionTree** | Version trees | Timeline progression |

### 🃏 Cards & Layout

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **FeatureGrid** | Feature grid | Icon + title + description cards |
| **ComparisonCards** | Comparisons | Side-by-side with highlight |
| **AnimatedList** | Feature lists | Staggered entrance + check animation |
| **ProductIntro** | Product intro | Full-screen product showcase |

### 🔧 Process & Architecture

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **ProcessFlow** | Flow diagrams | Step status + progress bar |
| **CodeTerminal** | Code display | macOS terminal + line typing + syntax highlight |

### 🎨 Visual Effects

| Component | Purpose | Highlights |
|-----------|---------|------------|
| **Transitions** | Scene transitions | Fade / Slide / LightSweep / ZoomBlur / CurtainReveal |
| **ThreeScene** | 3D scenes | Three.js via @remotion/three |
| **MotionBlurWrapper** | Motion blur | CameraMotionBlur effect |
| **LightLeakOverlay** | Light leaks | Cinematic light effect |
| **LottieAnimation** | Lottie | JSON animation playback |
| **AnimeDecorOverlay** | Anime decoration | Floating sparkles + bokeh blobs |

---

## 🛠️ AI Video Pipeline

An **8-stage sequential pipeline** with Zod-validated JSON artifacts at each stage:

```
ScriptGenerator → TtsService → WhisperTranscriber → AudioMixer → ComponentSelector → TimelineBuilder → StyleResolution → VideoPipeline
```

### Pipeline Artifacts

| Stage | Output | Format |
|-------|--------|--------|
| Script Generation | `script.json` | `{ title, topic, segments: [...] }` |
| TTS Synthesis | `audio/segment-*.wav` + `timing.json` | WAV + JSON |
| Whisper Transcription | `audio/words/segment-*-words.json` | Per-word timestamps |
| Audio Mixing | `audio/mixed.json` | Mix configuration |
| Component Selection | `scenes.json` | `{ scenes: [{ componentName, props }] }` |
| Timeline Build | `timeline.json` | Frame allocation + totals |
| Video Render | `video.mp4` | MP4 / WebM / GIF |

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

---

## 📐 Development

```bash
npm run dev          # 🖥️ Start Remotion Studio
npm run build        # 📦 Bundle for production
npm run lint         # 🔍 ESLint + TypeScript check
npm run test         # 🧪 Run all tests (235)
npm run test:watch   # 👀 Watch mode
npm run upgrade      # ⬆️ Upgrade Remotion packages
```

### Animation Guidelines

| ✅ Use | ❌ Never |
|--------|----------|
| `useCurrentFrame()` | CSS `@keyframes` |
| `spring()` | Tailwind `animate-*` |
| `interpolate()` | Framer Motion |
| Remotion easing | `setTimeout` / `setInterval` |

---

## 🧪 Testing

```bash
npm run test                  # Run all tests
npx vitest run --coverage     # Generate coverage report
```

235 tests covering pipeline stages, component schemas, style registry, render profiles.

---

## 🛣️ Roadmap

- [x] 🔊 VoxCPM2 TTS backend (Voice Design + voice cloning)
- [ ] 📱 Short video support (9:16 portrait, Douyin/Xiaohongshu)
- [ ] 🌐 Web UI visual editor
- [ ] 🔊 More TTS voices (Qwen3-TTS local)
- [ ] 🎥 Multi-host podcast videos
- [ ] 🌍 Multi-language support (English, Japanese)
- [ ] ☁️ Cloud rendering (Lambda / Cloud Run)
- [ ] 📦 NPM package independent release

---

## 🤝 Contributing

Contributions welcome! See [Contributing Guide](CONTRIBUTING.md).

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
- [VoxCPM2](https://github.com/OpenBMB/VoxCPM) — Local TTS with Voice Design

---

<div align="center">

**If you find this useful, please give it a ⭐ Star!**

</div>
