# Technology Stack

**Project:** CreatorOS (ContentFlow) -- AI Video Production System
**Researched:** 2026-04-11
**Overall confidence:** HIGH

---

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **Remotion** | 4.0.448 | Video rendering engine | The only mature React-based programmatic video framework. Rich API, 25+ official packages, active development. Version 4.0.448 is current latest; ALL @remotion/* packages must be locked to the same version to avoid runtime incompatibilities. |
| **React** | 19.2.x | Component model | Required by Remotion 4.x. Already at 19.2.3 in project; latest is 19.2.5. Minor update, no breaking changes. |
| **TypeScript** | 5.9.x | Type safety | Already at 5.9.3 in project. Strict mode recommended for pipeline type contracts (Script JSON, SceneList JSON). |
| **Tailwind CSS** | 4.0.x | Styling utility | Already at 4.0.0. Use via `@remotion/tailwind-v4` for Remotion-compatible integration. Note: Tailwind `animate-*` classes are FORBIDDEN in Remotion -- they use CSS animations which flicker during render. Use Tailwind only for layout and static styles. |
| **Zod** | 4.3.x | Schema validation | Already at 4.3.6. Critical for validating data contracts between pipeline stages (Script JSON, SceneList JSON, AudioTiming JSON). Every skill boundary must have a Zod schema. |

### Remotion Official Packages (All Must Be Same Version: 4.0.448)

| Package | Status | Purpose | Priority |
|---------|--------|---------|----------|
| `remotion` | Installed (4.0.434) | Core framework | Phase 1 -- Upgrade immediately |
| `@remotion/cli` | Installed (4.0.434) | Studio + render commands | Phase 1 -- Upgrade |
| `@remotion/captions` | Installed (4.0.434) | Subtitle/caption data, SRT import/export | Phase 2 -- Upgrade |
| `@remotion/google-fonts` | Installed (4.0.434) | Font loading (includes Noto Sans SC for CJK) | Phase 1 -- Upgrade + add Noto Sans SC |
| `@remotion/media` | Installed (4.0.434) | Media handling primitives | Phase 1 -- Upgrade |
| `@remotion/media-utils` | Installed (4.0.434) | `getAudioData()`, `visualizeAudio()`, `getAudioDurationInSeconds()` | Phase 2 -- Upgrade |
| `@remotion/paths` | Installed (4.0.434) | SVG path operations | Phase 1 -- Upgrade |
| `@remotion/tailwind-v4` | Installed (4.0.434) | Tailwind 4 integration | Phase 1 -- Upgrade |
| `@remotion/transitions` | Installed (4.0.434) | `<TransitionSeries>`, scene transitions | Phase 1 -- Upgrade |
| `@remotion/zod-types` | Installed (4.0.434) | Zod types for Remotion props | Phase 1 -- Upgrade |
| `@remotion/renderer` | **Missing** | Programmatic render control, batch rendering | Phase 1 -- Install for pipeline |
| `@remotion/bundler` | **Missing** | Webpack bundling for programmatic render | Phase 1 -- Install (peer of @remotion/renderer) |
| `@remotion/three` | **Missing** | `<ThreeCanvas>`, `useVideoTexture()` for 3D scenes | Phase 4 -- Install when building 3D scenes |
| `@remotion/motion-blur` | **Missing** | Motion blur visual effect | Phase 3 -- Install for visual polish |
| `@remotion/shapes` | **Missing** | SVG shape primitives (`makePie()`, `makeRect()`, `makeTriangle()`) | Phase 3 -- Install for chart building |
| `@remotion/lottie` | **Missing** | Lottie animation integration | Phase 3 -- Install for complex animations |
| `@remotion/gif` | **Missing** | GIF playback in compositions | Phase 2 -- Install if GIF assets needed |
| `@remotion/install-whisper-cpp` | **Missing** | Whisper.cpp integration for transcription | Phase 2 -- Install for caption timing |
| `@remotion/light-leaks` | **Missing** | WebGL-based cinematic light leak overlays | Phase 3 -- Install for FilmStorm quality |
| `@remotion/skia` | **Missing** | Skia 2D graphics rendering | Deferred -- Only if canvas-based graphics needed |
| `@remotion/rive` | **Missing** | Rive animation integration | Deferred -- Only if Rive assets available |

**Version lock rule:** Every `@remotion/*` package must be at exactly `4.0.448`. The project currently has `4.0.434`. Run `npx remotion upgrade` to update all packages at once, then install the missing ones.

### Animation Libraries (Compatible with Remotion)

| Library | Version | Compatible? | Purpose | When to Use |
|---------|---------|-------------|---------|-------------|
| **Remotion `spring()` + `interpolate()`** | Built-in | YES (native) | All animation. This is the primary animation system. | Always. This is the default. |
| **CSS `@keyframes` / `animation`** | N/A | **NO** | -- | **NEVER.** Flickers during render because Remotion renders frames out of order across tabs. |
| **Tailwind `animate-*`** | N/A | **NO** | -- | **NEVER.** Same reason as CSS animations. |
| **Framer Motion** | N/A | **NO** | -- | **NEVER.** Uses `requestAnimationFrame` and time-based logic. No official Remotion integration exists. |
| **react-spring** | N/A | **NO** | -- | **NEVER.** Same reason as Framer Motion. |
| **GSAP** | 3.12.x | YES | Complex timeline animations, scroll-linked effects. Official Remotion integration via `<GsapSyncedAnimation>`. | Only when Remotion's built-in `spring()`/`interpolate()` cannot express the desired motion. Most Remotion projects do NOT need GSAP. |
| **Lottie** (via `@remotion/lottie`) | 4.0.448 | YES | Pre-built complex animations from After Effects | When a designer provides Lottie assets. Use `lottie-web` 5.13.x alongside `@remotion/lottie`. |
| **Anime.js** | 3.2.x | YES | Lightweight JS animation. Official Remotion example exists. | Rarely needed. Prefer Remotion's built-in animation system. |

**Recommendation:** Use Remotion's native `spring()` and `interpolate()` for 95%+ of animations. Do NOT add GSAP, Lottie, or Anime.js unless there is a specific animation that the native system genuinely cannot handle. Every additional animation library adds bundle size, complexity, and potential render compatibility issues.

### Database / Storage

This project is a local pipeline tool. No database server needed.

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **File system (JSON)** | N/A | Script storage, scene lists, audio timing, project artifacts | The pipeline produces JSON artifacts at each stage. `projects/{id}/script.json`, `scenes.json`, `audio/*.timing.json`. Simple, version-controllable, grep-able. |
| **File system (Media)** | N/A | Audio files, images, rendered video | `public/assets/audio/{project}/`, `output/{project}/video.mp4`. |

No SQLite, no IndexedDB, no database engine. State is JSON files on disk.

### Local AI Models

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| **Ollama** | Latest | LLM and TTS inference runtime | Already installed on M4 Pro 48G. Manages model loading, inference, and API serving. Node.js client: `ollama` package 0.6.x. | HIGH |
| **Qwen 3 (via Ollama)** | Latest | Script generation, Chinese-English bilingual content | Best bilingual (Chinese+English) LLM for this use case. Strong technical writing. Qwen 3 8B or 14B fits in M4 Pro 48G with room for TTS model. | HIGH |
| **DeepSeek (via Ollama)** | Latest | Alternative for technical content | Excellent at code-related explanations. Use as fallback when Qwen struggles with specific technical topics. | MEDIUM |
| **Kokoro TTS (via Ollama)** | 82M params | Lightweight local TTS | Very small model (82M), fast inference, good quality. Good candidate for rapid iteration. Test Chinese quality specifically. | MEDIUM |
| **Qwen3-TTS** | Latest | Chinese-English bilingual TTS | Recently open-sourced. Supports voice cloning. MLX-optimized for Apple Silicon. Best bilingual quality candidate. | MEDIUM -- newly released, needs evaluation |
| **Edge TTS** | N/A | Online TTS via Microsoft | **DO NOT USE as primary.** The project requires local TTS (no network dependency). Edge TTS is online-only and the project already has 3 redundant edge-tts packages installed -- remove them. | HIGH (that it should be removed) |

**TTS Decision Framework:**

1. Evaluate Kokoro TTS first (fastest iteration cycle, smallest model)
2. If Chinese quality is insufficient, evaluate Qwen3-TTS (designed for Chinese)
3. Keep Alibaba Cloud TTS as production fallback for final renders
4. Remove all `edge-tts` packages from package.json

### Audio Processing

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **FFmpeg** | System install | Audio normalization, format conversion, video concatenation | Already a Remotion dependency. Use for: normalizing TTS output to 48kHz WAV, trimming silence, concatenating segments. |
| **@remotion/media-utils** | 4.0.448 | `getAudioDurationInSeconds()`, `getAudioData()`, `visualizeAudio()` | Official Remotion package. Essential for audio-driven scene timing and waveform visualization. |
| **@remotion/install-whisper-cpp** | 4.0.448 | Whisper.cpp for audio transcription | Generates word-level timestamps from TTS audio. Critical for subtitle sync. Runs locally on M4 Pro via Metal acceleration. |
| **@remotion/captions** | 4.0.448 | Caption data model, SRT import/export | Official Remotion caption handling. Provides `parseCaptions()`, `serializeCaptions()`, and caption data types. |

**Audio pipeline flow:**
```
TTS Output (WAV/MP3)
  -> FFmpeg normalize to 48kHz WAV
  -> @remotion/media-utils getAudioDurationInSeconds() for scene timing
  -> @remotion/install-whisper-cpp for word-level timestamps
  -> @remotion/captions for subtitle data model
```

### 3D Capabilities

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **@remotion/three** | 4.0.448 | React Three Fiber integration with Remotion | Official package. Provides `<ThreeCanvas>` component that integrates Three.js rendering into Remotion's frame-based pipeline. Also provides `useVideoTexture()` for using video as a 3D texture. |
| **@react-three/fiber** | 9.5.x | React renderer for Three.js | Required peer dependency of `@remotion/three`. React-based 3D scene composition. |
| **three** | 0.183.x | 3D rendering engine | Required peer dependency. Full 3D capabilities: models, particles, lighting, materials. |

**When to install:** Phase 4, only after the core pipeline (script -> TTS -> render) works end-to-end. 3D significantly increases render time. Validate M4 Pro render performance before committing to 3D-heavy scenes.

**Anti-recommendation:** Do NOT install Three.js ecosystem packages until `@remotion/three` is actually needed. Premature installation adds bundle size and dependency management overhead.

### Chart / Data Visualization

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **@remotion/shapes** | 4.0.448 | SVG shape primitives for custom charts | `makePie()` for pie charts, `makeRect()` for bar charts, `evolvePath()` for animated path transitions. Low-level but pixel-perfect control. |
| **Recharts** | 3.8.x | Declarative chart components (Bar, Line, Pie, Area) | Best React+D3 chart library. Declarative API means LLMs can generate chart configs easily. SVG-based output renders well in Remotion. 3.8.x is current stable. |
| **D3.js** | 7.9.x | Low-level data visualization primitives | Only if Recharts cannot express a specific chart type. D3 operates on SVG/Canvas, compatible with Remotion. Do NOT install unless Recharts proves insufficient. |

**Recommendation:** Start with `@remotion/shapes` for simple charts (pie, bar). Use Recharts for complex multi-axis or interactive-style charts. Wrap all chart rendering in Remotion's `interpolate()` for frame-driven animation. Do NOT use Recharts' built-in animation (it uses CSS transitions which flicker in Remotion).

### Image Generation

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **SVG/CSS via Remotion components** | N/A | Primary visual asset generation | The project's core principle: "code-generated visuals as primary." SVG and CSS animations produced by Remotion components are the default visual approach. No external tools needed. |
| **FLUX via ComfyUI** | Latest | Supplementary AI image generation | FLUX with GGUF Q4 quantization runs on M4 Pro via MLX acceleration. Use only when a specific visual cannot be achieved with SVG/CSS. This is explicitly supplementary, not primary. |
| **ComfyUI** | Latest | Stable Diffusion / FLUX workflow manager | Node-based UI for AI image generation. Supports GGUF models, MLX backend, ControlNet. Run locally. |

**Anti-recommendation:** Do NOT build image generation orchestration into the pipeline. Images are supplementary. The pipeline should accept image file paths, not generate them. Image generation is a manual or semi-automated side process.

### Build Tooling / Testing

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **Vite** (via Remotion) | Bundled | Remotion 4.x uses Vite internally for Studio and bundling | No separate Vite config needed. Remotion handles bundling via `@remotion/bundler`. |
| **Webpack** (via Remotion) | Bundled | Legacy bundler for `remotion render` | Remotion uses webpack for production rendering. Config is managed by Remotion, not manually. |
| **ESLint** | 9.x | Linting | Already at 9.19.0. Add custom rule to flag CSS animations and `setTimeout` in component files. |
| **Prettier** | 3.8.x | Code formatting | Already at 3.8.1. |
| **Jest / Vitest** | Latest | Unit testing for pipeline utilities | Test data contracts (Zod schemas), timing calculations, script parsing. Not for visual components (visual regression testing is impractical for video frames). |
| **Remotion Benchmark** | CLI | Render performance profiling | `npx remotion benchmark` measures render speed per frame. Essential for identifying GPU-bound components and optimizing concurrency. |

### Infrastructure

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **Node.js** | 22.x LTS | Runtime environment | Required by Remotion 4.x. LTS ensures stability. |
| **npm** | 10.x | Package management | Already in use. Do NOT switch to pnpm or yarn mid-project. |
| **Remotion Studio** | 4.0.448 | Development preview (localhost:3000) | Built-in with `npm run dev`. Live preview, scrubbing, parameter adjustment. No additional setup needed. |
| **Ollama** | Latest | Local AI model runtime | Already installed on the M4 Pro. REST API on localhost:11434. Node.js client: `ollama` package. |

### Skillhub / Community Skills

| Skill | Source | Purpose | When to Use |
|-------|--------|---------|-------------|
| **remotion** (skills repo) | `github.com/remotion-dev/skills` | 30+ rule files covering Remotion best practices: animation, transitions, audio, captions, 3D, performance, etc. | Install immediately. These are the official Remotion skill rules that Claude reads as context. This is the single most important skill installation. |
| **Skillhub CLI** | `skillhub.cn` | Search and install community skills | Already installed. Use to discover skills for: script writing, TTS integration, asset management. |
| **code2animation** | Existing | Code-to-animation pipeline reference | Already in project. Reference for animation patterns. |
| **video-cog** | Existing | CellCog video generation reference | Already in project. Reference for multi-agent video production patterns. |
| **ai-video-script** | Existing | AI video script generation | Already in project. Reference for structured script output. |

---

## Alternatives Considered

### Video Framework

| Recommended | Alternative | Why Not |
|-------------|-------------|---------|
| **Remotion 4.x** | FFmpeg + Canvas | No React component model, no Studio preview, no frame-accurate animation system. Would require building everything from scratch. |
| **Remotion 4.x** | Motion Canvas | Less mature, smaller ecosystem, fewer official packages. Remotion has 25+ official packages; Motion Canvas has fewer integrations. |
| **Remotion 4.x** | Puppeteer video capture | Not a video framework. Just screen recording of a web page. No programmatic control over timing, transitions, or rendering. |

### Animation

| Recommended | Alternative | Why Not |
|-------------|-------------|---------|
| **Remotion `spring()`/`interpolate()`** | Framer Motion | NOT compatible with Remotion. Uses `requestAnimationFrame` and wall-clock time. No official integration. Will produce flickering renders. |
| **Remotion native** | react-spring | NOT compatible with Remotion. Same reason as Framer Motion. |
| **Remotion native + optional GSAP** | Anime.js only | GSAP has an official Remotion integration (`<GsapSyncedAnimation>`). Anime.js has an example but not a dedicated package. GSAP's timeline API is more powerful. |
| **Remotion native** | CSS animations | FORBIDDEN in Remotion. Renders frames out of order, causing flickering. |

### TTS

| Recommended | Alternative | Why Not |
|-------------|-------------|---------|
| **Kokoro TTS / Qwen3-TTS (local)** | Edge TTS | Online-only. Requires internet. Project constraint: local TTS first. Also, 3 redundant edge-tts packages are already in package.json -- remove them. |
| **Kokoro TTS / Qwen3-TTS (local)** | ElevenLabs | Paid cloud service. Project constraint: no paid cloud services. |
| **Kokoro TTS / Qwen3-TTS (local)** | Voxtral TTS (Mistral) | Does NOT support Chinese language. This is a Chinese-English bilingual project. Ruled out. |
| **Kokoro TTS / Qwen3-TTS (local)** | Alibaba Cloud TTS | Good quality but cloud-based. Keep as fallback for final production renders, not for local development iteration. |

### Charts

| Recommended | Alternative | Why Not |
|-------------|-------------|---------|
| **Recharts + @remotion/shapes** | D3.js directly | Too low-level for LLM-generated configs. Recharts provides the same D3 power with a declarative React API. |
| **Recharts** | Chart.js / react-chartjs-2 | Chart.js renders to Canvas, which is harder to control frame-by-frame in Remotion. Recharts renders to SVG, which integrates cleanly. |
| **Recharts** | Victory Charts | Smaller community, fewer chart types. Recharts has broader adoption and better TypeScript support. |

### Styling

| Recommended | Alternative | Why Not |
|-------------|-------------|---------|
| **Tailwind 4 + @remotion/tailwind-v4** | Styled-components | Additional runtime overhead. Tailwind with the official Remotion integration is the standard approach. |
| **Tailwind 4** | CSS Modules | Works fine with Remotion, but Tailwind is already in the project. No reason to add another styling system. |

---

## Current Issues in package.json

### Must Fix Immediately

1. **Version mismatch:** All @remotion/* packages are at 4.0.434, but latest is 4.0.448. Run `npx remotion upgrade` to update all at once.

2. **Redundant TTS packages:** Three different edge-tts packages are installed:
   - `@bestcodes/edge-tts@^3.0.1`
   - `@seepine/edge-tts@^1.4.0`
   - `edge-tts@^1.0.1`
   - `edge-tts-universal@^1.4.0`

   All are online-only. Remove ALL of them. They conflict with the project's local-first TTS requirement.

3. **Missing critical packages:** `@remotion/renderer`, `@remotion/bundler` are needed for programmatic render control in the pipeline.

### Must Install Before Phase 2

4. **`@remotion/install-whisper-cpp`** -- Needed for audio transcription and caption timing.
5. **`ollama`** (Node.js client) -- Needed for LLM and TTS API calls to local Ollama.

### Can Defer

6. **`@remotion/three`**, **`@react-three/fiber`**, **`three`** -- Only when 3D scenes are needed (Phase 4).
7. **`@remotion/light-leaks`**, **`@remotion/motion-blur`** -- Only for visual polish (Phase 3).
8. **`@remotion/shapes`**, **`recharts`** -- Only when chart components are built (Phase 3).
9. **`@remotion/lottie`**, **`lottie-web`** -- Only when Lottie assets are available (Phase 3).

---

## Installation

```bash
# Step 1: Upgrade all Remotion packages to latest
npx remotion upgrade

# Step 2: Remove redundant edge-tts packages
npm uninstall @bestcodes/edge-tts @seepine/edge-tts edge-tts edge-tts-universal

# Step 3: Install missing critical packages (Phase 1)
npm install @remotion/renderer @remotion/bundler ollama

# Step 4: Install Remotion official skills
# (Clone or install from github.com/remotion-dev/skills into skills/ directory)

# Step 5 (Phase 2): Audio pipeline packages
npm install @remotion/install-whisper-cpp

# Step 6 (Phase 3): Visual polish packages
npm install @remotion/light-leaks @remotion/motion-blur @remotion/shapes @remotion/lottie lottie-web recharts

# Step 7 (Phase 4): 3D packages
npm install @remotion/three @react-three/fiber three

# Step 8: Install Ollama TTS models (when ready)
# ollama pull kokoro  (or equivalent TTS model)
# ollama pull qwen3:8b  (for script generation)
```

---

## What NOT to Use

| Technology | Why Not | What to Use Instead |
|------------|---------|---------------------|
| **Framer Motion** | Incompatible with Remotion rendering (uses rAF, time-based) | Remotion `spring()` + `interpolate()` |
| **react-spring** | Incompatible with Remotion rendering | Remotion `spring()` + `interpolate()` |
| **CSS @keyframes / animation** | Flickers during Remotion render (frames rendered out of order) | Remotion `spring()` + `interpolate()` |
| **Tailwind animate-*** | CSS animations, same flickering issue | Remotion `spring()` + `interpolate()` |
| **setTimeout / setInterval** | Non-deterministic in Remotion render | `useCurrentFrame()` for all timing |
| **Date.now()** | Different values per render tab, causes inconsistency | `useCurrentFrame()` + `fps` |
| **requestAnimationFrame** | Wall-clock based, not frame-based | `useCurrentFrame()` |
| **Edge TTS (any variant)** | Online-only, conflicts with local-first requirement | Kokoro TTS or Qwen3-TTS via Ollama |
| **Voxtral TTS** | No Chinese language support | Kokoro TTS or Qwen3-TTS |
| **Redux / Zustand / MobX** | No interactive UI state to manage in a pipeline tool | JSON files on disk + React props |
| **SQLite / IndexedDB** | No database needed; pipeline artifacts are files | File system (JSON + media files) |
| **Docker (for now)** | Local-only on M4 Pro, adds unnecessary complexity | Direct local rendering via `npx remotion render` |
| **Canvas API** | Harder to control frame-by-frame; SVG is cleaner in Remotion | SVG via React components |

---

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| **Remotion core + official packages** | HIGH | Verified against npm registry (4.0.448 current). Official docs confirm compatibility matrix. |
| **Animation libraries (what works, what doesn't)** | HIGH | Verified via official Remotion docs: GSAP, Lottie, Anime.js are compatible; Framer Motion and react-spring are NOT. |
| **Local TTS on Apple Silicon** | MEDIUM | Kokoro TTS and Qwen3-TTS are both real and local-capable, but Chinese quality on M4 Pro has not been tested in this project. Needs evaluation with real scripts. |
| **Local LLM for scripts** | HIGH | Qwen 3 is well-established for bilingual content. Ollama runtime is proven on Apple Silicon. |
| **Audio processing stack** | HIGH | All tools are official Remotion packages with proven APIs. |
| **3D capabilities** | MEDIUM | `@remotion/three` exists and works, but render time impact on M4 Pro for 1080p 3D scenes has not been measured. Needs profiling. |
| **Chart / data viz** | HIGH | Recharts is the standard React chart library. `@remotion/shapes` provides SVG primitives. Both are well-documented. |
| **Image generation** | LOW | FLUX via ComfyUI on M4 is theoretically possible but has not been tested. This is explicitly supplementary and should not block the pipeline. |

---

## Sources

- npm registry (verified versions: remotion 4.0.448, @remotion/* 4.0.448, react 19.2.5, typescript 5.9.3, tailwindcss 4.2.2, recharts 3.8.1, @react-three/fiber 9.5.0, three 0.183.2) -- HIGH confidence
- [Remotion Official Docs - Third-Party Integrations](https://www.remotion.dev/docs/third-party-integration) -- HIGH confidence
- [Remotion Official Docs - GSAP Integration](https://www.remotion.dev/docs/gsap) -- HIGH confidence
- [Remotion Official Docs - Three.js](https://www.remotion.dev/docs/three) -- HIGH confidence
- [Remotion Official Docs - Captions](https://www.remotion.dev/docs/captions) -- HIGH confidence
- [Remotion Official Docs - Flickering](https://www.remotion.dev/docs/flickering) -- HIGH confidence
- [Remotion Official Skills Repository](https://github.com/remotion-dev/skills) -- HIGH confidence
- [Remotion template-prompt-to-video](https://github.com/remotion-dev/template-prompt-to-video) -- HIGH confidence
- [Remotion Performance Docs](https://www.remotion.dev/docs/performance) -- HIGH confidence
- [Kokoro TTS](https://huggingface.co/hexgrad/Kokoro-82M) -- MEDIUM confidence
- [Qwen3-TTS Open Source Announcement](https://www.reddit.com/r/LocalLLaMA/comments/1qjul5t/) -- MEDIUM confidence (newly released)
- [Ollama Node.js Client](https://www.npmjs.com/package/ollama) -- HIGH confidence
- Project package.json analysis (current state: remotion 4.0.434, 4 redundant edge-tts packages) -- HIGH confidence
