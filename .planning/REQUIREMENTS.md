# Requirements: CreatorOS

**Defined:** 2026-04-11
**Core Value:** Remotion 能力的全面运用 — 全家桶能力封装为可组合 Skills，建立多风格模板库，一键生成专业级视频

## v1 Requirements

### Foundation — 基础层

- [x] **FND-01**: Upgrade Remotion to 4.0.448 with all official packages (renderer, bundler, three, motion-blur, shapes, lottie, light-leaks, captions, google-fonts)
- [x] **FND-02**: Fix CJK font fallback in tokens.ts (add Noto Sans SC via @remotion/google-fonts)
- [x] **FND-03**: Audit and fix GPU-intensive effects (HeroTitle blur → CSS clip-path or pre-rendered)
- [x] **FND-04**: Add ESLint rule to forbid CSS animations and Tailwind animate-* classes in Remotion code
- [x] **FND-05**: Reorganize project structure to CreatorOS pattern (skills/, agents/, workflows/, templates/)
- [x] **FND-06**: Scene composition engine using TransitionSeries with dynamic duration via calculateMetadata()
- [x] **FND-07**: TimelineBuilder utility for audio-driven scene duration calculation

### Audio — TTS 与音频

- [x] **AUD-01**: Local TTS integration via Ollama (Qwen3-TTS or Orpheus) with pluggable voice backend
- [x] **AUD-02**: TTS produces per-word timestamps for subtitle sync
- [ ] **AUD-03**: Audio-driven scene timing (render audio first → measure duration → set scene length)
- [x] **AUD-04**: Professional subtitle rendering (word-by-word highlights, fade-in, position control)
- [x] **AUD-05**: Background music integration with volume mixing
- [x] **AUD-06**: Sound effects system (whoosh, click, pop for transitions)
- [x] **AUD-07**: Audio mixing pipeline (voiceover + music + SFX → final mix)

### Intelligence — 智能层

- [ ] **INT-01**: Script generation pipeline (topic → structured JSON with scenes, narration, visual cues)
- [ ] **INT-02**: LLM-readable component catalog (machine-readable metadata for each component)
- [ ] **INT-03**: LLM auto-selects components from catalog based on script content
- [x] **INT-04**: One-click generation pipeline (topic → script → TTS → compose → render → export)
- [x] **INT-05**: Multi-style template library (Apple tech, fast-paced coding, data viz, cinematic)

### Visual — 视觉效果

- [ ] **VIS-01**: Data visualization components (animated bar charts, line charts, pie charts via @remotion/shapes)
- [x] **VIS-02**: 3D scene support via @remotion/three + React Three Fiber
- [x] **VIS-03**: Motion blur effects via @remotion/motion-blur
- [x] **VIS-04**: Light leak overlays via @remotion/light-leaks for cinematic quality
- [x] **VIS-05**: Lottie animation support via @remotion/lottie for complex pre-built animations

### Output — 输出

- [x] **OUT-01**: Multi-resolution support (16:9 for tutorials, 9:16 for short videos)
- [x] **OUT-02**: 1080p rendering with configurable quality/bitrate
- [x] **OUT-03**: 4K output support (2160p)
- [x] **OUT-04**: Multiple export formats (MP4, WebM, GIF)
- [x] **OUT-05**: Benchmark and optimize render concurrency for M4 Pro

## v2 Requirements

### Advanced Automation

- **AUTO-01**: Batch video generation (multiple topics → multiple videos)
- **AUTO-02**: Content calendar integration
- **AUTO-03**: Platform-specific optimization (B站 vs YouTube vs 抖音)

### Advanced Visuals

- **VIS-10**: Skia 2D graphics rendering via @remotion/skia
- **VIS-11**: Rive animation integration
- **VIS-12**: AI image generation integration (local FLUX via Ollama or ComfyUI)

### Distribution

- **DIST-01**: Auto-upload to platforms (B站, YouTube)
- **DIST-02**: Thumbnail generation
- **DIST-03**: Video SEO metadata generation

## Out of Scope

| Feature | Reason |
|---------|--------|
| Cloud rendering service | 先跑通本地流程再考虑云端 |
| Real-time collaboration | 单人内容生产系统 |
| Mobile app | 纯桌面端工具 |
| User accounts | 本地工具，无需登录 |
| Edge TTS / ElevenLabs | 优先本地 Ollama 方案 |
| Paid cloud APIs | M4 Pro 48G 足够本地运行 |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FND-01 | Phase 1: Foundation | Complete |
| FND-02 | Phase 1: Foundation | Complete |
| FND-03 | Phase 1: Foundation | Complete |
| FND-04 | Phase 1: Foundation | Complete |
| FND-05 | Phase 1: Foundation | Complete |
| FND-06 | Phase 2: Scene Engine | Complete |
| FND-07 | Phase 2: Scene Engine | Complete |
| AUD-01 | Phase 3: Audio Pipeline | Complete |
| AUD-02 | Phase 3: Audio Pipeline | Complete |
| AUD-03 | Phase 3: Audio Pipeline | Pending |
| AUD-04 | Phase 3: Audio Pipeline | Complete |
| AUD-05 | Phase 3: Audio Pipeline | Complete |
| AUD-06 | Phase 3: Audio Pipeline | Complete |
| AUD-07 | Phase 3: Audio Pipeline | Complete |
| INT-01 | Phase 4: Intelligence | Pending |
| INT-02 | Phase 4: Intelligence | Pending |
| INT-03 | Phase 4: Intelligence | Pending |
| INT-04 | Phase 5: One-Click Pipeline | Complete |
| INT-05 | Phase 5: One-Click Pipeline | Complete |
| VIS-01 | Phase 6: Visual Effects | Pending |
| VIS-02 | Phase 6: Visual Effects | Complete |
| VIS-03 | Phase 6: Visual Effects | Complete |
| VIS-04 | Phase 6: Visual Effects | Complete |
| VIS-05 | Phase 6: Visual Effects | Complete |
| OUT-01 | Phase 7: Output | Complete |
| OUT-02 | Phase 7: Output | Complete |
| OUT-03 | Phase 7: Output | Complete |
| OUT-04 | Phase 7: Output | Complete |
| OUT-05 | Phase 7: Output | Complete |

**Coverage:**
- v1 requirements: 27 total
- Mapped to phases: 27
- Unmapped: 0 ✓

---
*Requirements defined: 2026-04-11*
*Last updated: 2026-04-11 after roadmap creation*
