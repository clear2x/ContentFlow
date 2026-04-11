# Feature Landscape

**Domain:** AI video production system (Remotion-based) for tech tutorial content
**Researched:** 2026-04-11

## Existing Inventory

The codebase already ships a substantial component library. Anything listed here should be considered partially built, not greenfield.

| Existing Component | Status |
|---|---|
| HeroTitle, SectionTitle | Built, demoed |
| CodeTerminal (typing, syntax highlight) | Built |
| AnimatedList, FeatureCard, FeatureGrid, MetricCard | Built |
| 5 transition types (Fade, Slide, LightSweep, ZoomBlur, CurtainReveal) | Built |
| DataTable, ProgressTable, HighlightQuote | Built |
| TypewriterText, MultiLineTypewriter | Built |
| CommentBubble, CommentBarrage, BottomComment, InteractionCounter | Built |
| CausalGraph, ComparisonCards, ProcessFlow, EvolutionTree, KnowledgeWeb | Built |
| ProductIntro | Built |
| 50+ SVG icons (Icons.tsx) | Built |
| Design tokens (colors, fonts, spacing, animation presets) | Built |
| RemotionIntroVideo (33s full composition, 5 scenes) | Built |

---

## Table Stakes

Features users expect from a professional AI video production tool. Missing any of these makes the product feel incomplete or unusable for its stated purpose.

### TS-1: Scene Composition Engine

| Aspect | Detail |
|---|---|
| **What** | Assemble multiple scenes into a single timed composition with transitions between them |
| **Why expected** | A video with one scene is a demo, not a product. Every professional video tool supports multi-scene timelines |
| **Complexity** | Medium |
| **Remotion support** | `<TransitionSeries>` (official, `@remotion/transitions`) handles scene sequencing and inter-scene transitions natively |
| **Current gap** | Individual scenes exist but are not orchestrated into a reusable composition pipeline |
| **Notes** | Each scene must declare its own `durationInFrames`. Transitions overlap scenes, so total duration is not a simple sum. Must support custom transition timing per scene boundary |

### TS-2: Script Generation (Topic to Structured Video Script)

| Aspect | Detail |
|---|---|
| **What** | Input: a tech topic (e.g., "Ollama 本地部署指南"). Output: a structured JSON script with scene definitions, narration text, visual cues, timing estimates |
| **Why expected** | The core value proposition is "one-click from topic to video." Without automated scripting, the system is just a component library |
| **Complexity** | High |
| **Remotion support** | Official docs describe a JSON-render pattern: LLM produces typed JSON that maps to a component catalog. The `template-prompt-to-video` repo demonstrates this end-to-end |
| **Current gap** | No script schema, no LLM integration, no prompt templates |
| **Notes** | Script schema must be versioned and stable. The LLM should receive the full component catalog as context so it can select appropriate scenes. Chinese-language output must be first-class |

### TS-3: TTS Voiceover Pipeline

| Aspect | Detail |
|---|---|
| **What** | Convert narration text to speech audio with configurable voice, speed, emotion, and per-segment timing |
| **Why expected** | Professional tutorial videos require narration. Manual voiceover defeats the automation purpose |
| **Complexity** | High |
| **Key models** | **Orpheus** (Ollama-native, emotional speech, Llama-3b backbone). **Qwen3-TTS** (strong Chinese-English bilingual, recently open-sourced). Alibaba Cloud TTS noted in project context |
| **Current gap** | No TTS integration at all. CLAUDE.md mentions "skip Edge TTS / ElevenLabs for now" |
| **Notes** | Chinese quality is the primary quality gate. Must produce per-word or per-sentence timestamps for subtitle sync. Audio file naming and storage conventions needed. Speed control is critical: narration speed determines scene duration, not the other way around |

### TS-4: Audio-Visual Synchronization

| Aspect | Detail |
|---|---|
| **What** | Align scene timing with voiceover audio so visuals match narration. This includes both total scene duration (driven by audio length) and in-scene cues (highlight text when narrator says it) |
| **Why expected** | Desynced audio and visuals are immediately noticeable and destroy perceived quality |
| **Complexity** | High |
| **Remotion support** | `<Audio>` component with `volume`, `trimBefore`, `trimAfter`. `useAudioData()` + `visualizeAudio()` for waveform analysis. `@remotion/captions` for timestamp data |
| **Current gap** | No audio handling whatsoever in the existing code |
| **Notes** | Two sync strategies: (1) **audio-driven** -- render audio first, measure duration, set scene length. (2) **script-driven** -- script specifies timing, TTS generates to match. Strategy 1 is simpler and more reliable. Recommend audio-first approach |

### TS-5: Subtitle / Caption Rendering

| Aspect | Detail |
|---|---|
| **What** | Render timed subtitles on screen with professional styling (word-by-word highlights, fade-in, position control) |
| **Why expected** | Bilibili and YouTube audiences heavily rely on subtitles. Chinese tech content without captions loses a large portion of viewers |
| **Complexity** | Medium |
| **Remotion support** | `@remotion/captions` (official package, `.srt` import, API for caption data). `remotion-subtitles` library offers 17 pre-built styled components. VANTA project demonstrates word-by-word karaoke-style captions |
| **Current gap** | No subtitle components exist |
| **Notes** | Need at least 3 caption styles: (1) bottom-center classic, (2) word-by-word highlight (TikTok style), (3) speaker-label style for multi-speaker. Must support both burned-in (rendered into video) and `.srt` export (for platform upload) |

### TS-6: 1080p Rendering with Configurable Output

| Aspect | Detail |
|---|---|
| **What** | Render final video to MP4 at 1080p (1920x1080, 30fps minimum) with configurable quality, bitrate, and codec |
| **Why expected** | 1080p is the minimum acceptable resolution for YouTube and Bilibili in 2026. Sub-1080p content is penalized by platform algorithms |
| **Complexity** | Low |
| **Remotion support** | `npx remotion render` with `--codec h264`, `--quality`, `--bitrate` flags. Composition width/height set at definition time |
| **Current gap** | Rendering works but is not automated in a pipeline |
| **Notes** | Default: H.264 MP4, CRF 18, 30fps. Must also support WebM (for web embedding) and GIF (for short previews). Export configuration should be declarative (YAML or JSON) |

### TS-7: Component Catalog and Design Tokens

| Aspect | Detail |
|---|---|
| **What** | A complete, documented set of reusable video components with consistent styling, animation behavior, and typed props |
| **Why expected** | Without a catalog, every video is hand-coded. The catalog is the foundation that makes both manual and AI-driven composition possible |
| **Complexity** | Medium (partially built) |
| **Current state** | 15+ components already built (see inventory above). Design tokens exist. Icons exist |
| **Remaining gaps** | Missing: chart components (BarChart, LineChart, PieChart), audio waveform visualization, 3D elements, animated captions, image/asset display components. Need component metadata schema (name, props, visual preview, category) for LLM catalog feeding |

### TS-8: Remotion Studio Preview

| Aspect | Detail |
|---|---|
| **What** | Live preview of compositions in Remotion Studio (localhost:3000) with real-time scrubbing, playback, and parameter adjustment |
| **Why expected** | Developers need instant feedback while building. Remotion Studio is the standard dev environment |
| **Complexity** | Low |
| **Remotion support** | Built-in. `npm run dev` launches Studio. `visualControl()` adds interactive sidebar controls |
| **Current state** | Working. All existing compositions are previewable |
| **Notes** | Should remain working at all times. Every new component must have a demo composition registered in Root.tsx |

---

## Differentiators

Features that set CreatorOS apart from generic Remotion templates and competing AI video tools. These deliver the "FilmStorm-level quality" and "one-click automation" promises.

### D-1: One-Click Pipeline (Topic to Video)

| Aspect | Detail |
|---|---|
| **What** | A single CLI command or agent invocation that takes a topic string and produces a rendered, narrated, subtitled video file |
| **Value** | Eliminates the entire manual workflow. This is the product's core differentiator over "just a Remotion component library" |
| **Complexity** | Very High |
| **Pipeline stages** | Topic -> LLM script generation -> TTS audio rendering -> Asset selection/generation -> Scene composition -> Audio-visual sync -> Subtitle overlay -> Final render |
| **Dependencies** | TS-2 (script), TS-3 (TTS), TS-4 (sync), TS-5 (subtitles), TS-6 (render), D-2 (templates) |
| **Notes** | Must be idempotent: same input + same config = same output. Pipeline config should be version-controlled. Each stage should be individually re-runnable (e.g., re-render with different voice without regenerating script) |

### D-2: Multi-Style Template Library

| Aspect | Detail |
|---|---|
| **What** | Pre-built visual styles that automatically apply color palettes, typography, animation timing, and component variants. At minimum: Apple Tech (dark minimal), Fast-paced Coding (high energy, terminal-heavy), Data Visualization (chart-centric, metric-forward), Cinematic (wide compositions, slow reveals) |
| **Value** | Different content types need different visual language. A data-heavy benchmark video should not look like a product introduction. Auto-matching content type to style is a key efficiency gain |
| **Complexity** | Medium |
| **Implementation** | Each style is a set of design token overrides + component variant selections + transition preferences + timing presets. Theme switching should be a single prop or config value |
| **Current state** | Only "Apple Tech" style exists (dark background, blue accent). No theme abstraction |
| **Notes** | Styles must be composable: a template can override individual tokens from a base style. Template metadata should declare compatible content types so the pipeline can auto-select |

### D-3: LLM-Aware Component Catalog

| Aspect | Detail |
|---|---|
| **What** | Machine-readable metadata for every component (props schema, visual preview, use cases, animation behavior) that LLMs can consume to select and configure the right scene components |
| **Value** | Without this, LLMs produce generic or broken compositions. With this, LLMs make intelligent design decisions matching content to components |
| **Complexity** | Medium |
| **Implementation** | JSON schema per component. Include: prop types with descriptions, visual thumbnail (rendered), example usage, content type tags, timing constraints |
| **Reference** | The JSON Render + Remotion pattern (Medium article by kenzic) demonstrates Claude selecting and populating scenes from a typed component catalog |
| **Notes** | This is the bridge between TS-2 (script generation) and the component library. Quality of this metadata directly determines quality of AI-generated videos |

### D-4: Audio Waveform Visualization

| Aspect | Detail |
|---|---|
| **What** | Animated waveform or frequency spectrum visualization synced to audio playback, usable as a decorative element or as a primary scene component |
| **Value** | Common in music videos and tech intros. Adds production value. Demonstrates Remotion's audio analysis capabilities |
| **Complexity** | Low-Medium |
| **Remotion support** | `useAudioData()` + `visualizeAudio()` provide raw audio spectrum data per frame. Building a visual component on top is straightforward |
| **Notes** | Multiple visual styles: classic waveform bars, circular spectrum, minimal line wave. Should accept any `<Audio>` source |

### D-5: Data Visualization Components

| Aspect | Detail |
|---|---|
| **What** | Animated chart components: BarChart, LineChart, PieChart, GaugeChart with animated data transitions, axis labels, legends |
| **Value** | Tech content frequently involves benchmarks, comparisons, and metrics. These are hard to do well manually. Animated charts are a clear quality signal |
| **Complexity** | Medium-High |
| **Remotion support** | `@remotion/shapes` provides SVG shape primitives (pie slices, rectangles). Core `interpolate()` + `spring()` drive animation. No pre-built chart library exists; must build from primitives |
| **Reference** | Remotion "Prompt to Motion Graphics" template includes chart patterns. `makePie()` from `@remotion/shapes` generates pie chart SVG paths |
| **Notes** | Must support animated transitions between data states (e.g., bar values changing over time). Chart data should be declarative (JSON input). Need a shared axis/legend system across chart types |

### D-6: 3D Scene Integration

| Aspect | Detail |
|---|---|
| **What** | Three.js-based 3D scenes integrated into video compositions: rotating objects, particle effects, 3D text, product visualizations |
| **Value** | Premium visual quality differentiator. Light leaks, particle systems, and 3D product shots elevate perceived production value dramatically |
| **Complexity** | High |
| **Remotion support** | `@remotion/three` provides `<ThreeCanvas>` and `useVideoTexture()`. Official `three-particles` example. Spline model import supported. Full React Three Fiber ecosystem available |
| **Notes** | Use sparingly. 3D significantly increases render time. Best for: intro sequences, product reveals, transition effects. Not for every scene. Render time impact must be measured on M4 Pro before committing |

### D-7: Multi-Format / Multi-Platform Export

| Aspect | Detail |
|---|---|
| **What** | Render the same content in multiple aspect ratios (16:9 YouTube, 9:16 TikTok/Douyin, 1:1 Instagram) and resolutions (1080p, 4K) from a single source composition |
| **Value** | Cross-platform content distribution is a real production need. Manual re-framing is tedious and error-prone |
| **Complexity** | Medium |
| **Remotion support** | Output scaling (`--scale` flag) for resolution. Separate compositions per aspect ratio. `@remotion/renderer` for batch rendering |
| **Notes** | Not just scaling -- 16:9 to 9:16 requires layout recomposition (repositioning elements, changing text sizes, adjusting spacing). Each template should declare responsive variants. 4K is nice-to-have; 1080p is the priority |

### D-8: Background Music and Sound Effects Layer

| Aspect | Detail |
|---|---|
| **What** | Layered audio mixing: background music bed, narration track, and per-scene sound effects (whoosh, click, pop) with independent volume control and ducking |
| **Value** | Professional videos always have audio design. Missing this makes videos feel flat and amateur |
| **Complexity** | Medium |
| **Remotion support** | Multiple `<Audio>` components with independent `volume` props (0-1, or per-frame function). Remotion Recorder's sound system uses `public/sounds` + config. Community best practice: voice at -6dB, SFX at -12dB, music at -20dB |
| **Notes** | Need a curated royalty-free music and SFX library. Music should auto-duck (lower volume) when narration is active. Sound effects should be triggered by scene transitions and key animation moments. All audio tracks must be local files (no streaming dependencies) |

### D-9: Light Leak and Visual Effects

| Aspect | Detail |
|---|---|
| **What** | Cinematic visual overlays: light leaks, lens flares, film grain, bokeh particles, glow effects |
| **Value** | FilmStorm-level quality requires these post-production touches. They are the difference between "React components on screen" and "professional video" |
| **Complexity** | Low-Medium |
| **Remotion support** | `@remotion/light-leaks` (official, WebGL-based). `three-particles` (official example). Custom CSS/SVG for grain and glow |
| **Notes** | Should be composable overlays that can be applied to any scene. Must be configurable (intensity, color, duration). Performance impact must be measured |

---

## Anti-Features

Features to explicitly NOT build. These are traps that waste effort and don't serve the project's goals.

### AF-1: Real-Time Video Editor GUI

| Why avoid | Building a visual timeline editor (like Premiere Pro or CapCut) is a massive undertaking with no relevance to an AI-driven pipeline. Remotion already ships Remotion Studio for preview |
|---|---|
| What to do instead | Use Remotion Studio for preview. Use CLI commands and config files for pipeline control. Use the agent/Skills architecture for orchestration |

### AF-2: Cloud Rendering Service

| Why avoid | Project explicitly scopes this out ("initial local rendering"). M4 Pro 48G is sufficient for 1080p. Cloud rendering adds billing, authentication, deployment complexity |
|---|---|
| What to do instead | Optimize local rendering on M4 Pro. Consider Lambda only if local render times exceed practical limits (e.g., 4K renders over 10 minutes) |

### AF-3: User Account System

| Why avoid | This is a local content production tool for a single creator. Auth, users, permissions add zero value |
|---|---|
| What to do instead | Single-user local config. No login, no database, no sessions |

### AF-4: Real-Time Collaboration

| Why avoid | Single-person workflow. No team editing, no conflict resolution, no WebSocket sync |
|---|---|
| What to do instead | Git-based versioning for scripts, templates, and configs. File-based project structure |

### AF-5: AI Image Generation Pipeline

| Why avoid | The project explicitly states "code-generated visuals as primary, AI images as supplementary." Building a full image generation pipeline (Stable Diffusion, DALL-E) is a scope expansion that distracts from the core Remotion strengths |
|---|---|
| What to do instead | SVG/CSS/Remotion component visuals as the default. Accept static image imports for supplementary use. Do not build image generation orchestration |

### AF-6: Mobile App

| Why avoid | Out of scope per project definition. Desktop-only tool |
|---|---|
| What to do instead | Web-based Studio preview on localhost. CLI for pipeline execution. No mobile interface |

### AF-7: Custom Video Player

| Why avoid | The output is standard MP4 files played on YouTube/Bilibili. A custom player is unnecessary complexity |
|---|---|
| What to do instead | `<RemotionPlayer>` for web embedding if needed. Standard MP4 output for platform upload |

### AF-8: Full Video Editing Timeline

| Why avoid | Remotion is programmatic, not timeline-based. Building a drag-and-drop timeline editor fundamentally misunderstands the architecture. Remotion's Editor Starter exists as a paid product for this use case |
|---|---|
| What to do instead | Script-driven scene orchestration. Edit the JSON script, not a timeline. The script IS the timeline |

---

## Feature Dependencies

```
TS-7 (Component Catalog)
  |
  +--> D-3 (LLM-Aware Catalog) --> TS-2 (Script Generation) --> D-1 (One-Click Pipeline)
  |                                                            |
  |                                                            +--> TS-3 (TTS Voiceover)
  |                                                            |       |
  |                                                            |       v
  |                                                            |   TS-4 (Audio-Visual Sync)
  |                                                            |       |
  |                                                            |       v
  |                                                            |   TS-5 (Subtitles)
  |                                                            |       |
  |                                                            |       v
  |                                                            |   TS-6 (Rendering)
  |                                                            |
  |                                                            +--> D-2 (Multi-Style Templates)
  |
  +--> D-5 (Data Viz Components)
  |
  +--> D-4 (Audio Waveform)
  |
  +--> D-6 (3D Scenes) -- optional, late-phase
  |
  +--> D-9 (Light Leaks / VFX)

D-7 (Multi-Format Export) --> depends on TS-6 (Rendering)
D-8 (Music / SFX Layer) --> depends on TS-4 (Audio-Visual Sync)
TS-1 (Scene Composition) --> depends on TS-7 (Component Catalog) + transitions
TS-8 (Studio Preview) --> standalone, always maintained
```

Key dependency chains:

1. **Pipeline chain**: Catalog -> LLM Catalog -> Script -> TTS -> Sync -> Subtitles -> Render -> One-Click Pipeline
2. **Visual chain**: Catalog -> Data Viz / 3D / VFX -> Template library
3. **Audio chain**: TTS -> Sync -> Music/SFX mixing
4. **Export chain**: Render -> Multi-Format

---

## MVP Recommendation

### Phase 1: Foundation (must ship first)

1. **TS-7** Component Catalog completion -- fill gaps in chart, caption, and asset display components
2. **TS-1** Scene Composition Engine -- TransitionSeries-based orchestration
3. **D-2** Multi-Style Template Library -- at least 2 styles (Apple Tech + one more)
4. **TS-8** Studio Preview -- ensure all new components have demo compositions

### Phase 2: Audio Pipeline (core value unlock)

5. **TS-3** TTS Voiceover Pipeline -- local Ollama (Orpheus or Qwen3-TTS)
6. **TS-4** Audio-Visual Synchronization -- audio-driven timing
7. **TS-5** Subtitle / Caption Rendering -- at least 2 styles
8. **D-8** Background Music and SFX Layer

### Phase 3: Intelligence (automation)

9. **D-3** LLM-Aware Component Catalog -- machine-readable metadata
10. **TS-2** Script Generation -- LLM + structured output
11. **D-1** One-Click Pipeline -- full orchestration

### Phase 4: Polish and Scale

12. **D-5** Data Visualization Components -- charts and graphs
13. **D-4** Audio Waveform Visualization
14. **D-9** Light Leak and Visual Effects
15. **D-7** Multi-Format Export
16. **D-6** 3D Scene Integration (optional, validate render performance first)

### Defer

- **D-6 3D Scenes**: High complexity, significant render time impact. Validate M4 Pro render performance before committing. 3D is impressive but not necessary for MVP
- **D-7 4K rendering**: 1080p is sufficient for initial launch. 4K quadruples render time and file size

---

## Sources

- [Remotion Official Docs - AI Integration](https://www.remotion.dev/docs/ai/) -- AI workflows, Claude Code, agent skills
- [Remotion Official Docs - Captions](https://www.remotion.dev/docs/captions/) -- `@remotion/captions` package, SRT import, transcription
- [Remotion Official Docs - TransitionSeries](https://www.remotion.dev/docs/transitions/transitionseries) -- Scene orchestration
- [Remotion Official Docs - Audio Volume](https://www.remotion.dev/docs/audio/volume) -- Per-frame volume control
- [Remotion Official Docs - Output Scaling](https://www.remotion.dev/docs/scaling) -- Multi-resolution rendering
- [Remotion Official Docs - Three.js](https://www.remotion.dev/docs/three) -- `@remotion/three`, `<ThreeCanvas>`, `useVideoTexture()`
- [Remotion Official Docs - Light Leaks](https://www.remotion.dev/docs/light-leaks) -- `@remotion/light-leaks` WebGL overlays
- [Remotion Official Docs - Performance](https://www.remotion.dev/docs/performance) -- Rendering optimization
- [Building AI-Generated Video with JSON Render and Remotion](https://medium.com/@kenzic/building-ai-generated-video-with-json-render-and-remotion-b9f1000ff7af) -- LLM + typed component catalog pattern
- [Remotion template-prompt-to-video](https://github.com/remotion-dev/template-prompt-to-video) -- Official prompt-to-video template
- [VANTA - Open Source AI Video Engine](https://github.com/itsjwill/vanta) -- Word-by-word caption rendering
- [IBM/chuk-motion](https://github.com/IBM/chuk-motion) -- Full component library with syntax highlighting + terminal
- [remotion-subtitles](https://github.com/ahgsql/remotion-subtitles) -- 17 styled subtitle components
- [Orpheus TTS on Ollama](https://ollama.com/legraphista/Orpheus) -- Local emotional TTS
- [Qwen3-TTS Open-Sourced](https://www.reddit.com/r/LocalLLaMA/comments/1qjul5t/qwen_have_opensourced_the_full_family_of_qwen3tts/) -- Chinese-English bilingual TTS
- [Remotion Official Docs - Sound Effects](https://www.remotion.dev/docs/audio/sfx) -- SFX handling
- [Remotion Official Docs - visualizeAudio](https://www.remotion.dev/docs/visualize-audio) -- Audio spectrum data
