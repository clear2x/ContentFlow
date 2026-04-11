# Research Summary: CreatorOS (ContentFlow)

**Domain:** AI video production system (Remotion-based) for tech tutorial content
**Researched:** 2026-04-11
**Overall confidence:** HIGH

## Executive Summary

CreatorOS is an AI-powered content production system that transforms a tech topic into a FilmStorm-quality video through a fully automated pipeline. The system is built on Remotion 4.x as the rendering engine, with a Skills + Agents + Workflows architecture orchestrating the production stages: topic input, script generation, TTS voiceover, visual composition, and final render.

The project already has a substantial foundation: 15+ Remotion components (HeroTitle, CodeTerminal, FeatureGrid, MetricCard, ProcessFlow, etc.), a design system with Apple-style tokens, 50+ SVG icons, and 5 transition types. The critical gaps are: audio pipeline (TTS + sync + captions), data-driven scene composition (TransitionSeries orchestration), LLM integration for script generation, and multi-style template support.

The technology stack is clear: Remotion 4.0.448 (all @remotion/* packages must be version-locked), React 19, TypeScript 5.9, Tailwind 4, and Zod 4 for schema validation. Local AI runs through Ollama on M4 Pro 48G -- Qwen 3 for script generation, Kokoro TTS or Qwen3-TTS for voiceover. No cloud services, no database, no user accounts. The system is a local pipeline tool that transforms JSON data through sequential stages into rendered video.

The biggest risks are: (1) Chinese TTS quality on local models has not been validated and may not meet FilmStorm standards, (2) audio-video synchronization drift in long compositions if timing is calculated incorrectly, (3) GPU-bound effects (blur, backdrop-filter) in existing components will slow rendering significantly, and (4) over-engineering the Skills/Agents architecture before producing the first complete video.

## Key Findings

**Stack:** Remotion 4.0.448 + React 19 + TypeScript 5.9 + Tailwind 4 + Zod 4 + Ollama (Qwen 3 for scripts, Kokoro/Qwen3-TTS for voice). All @remotion/* packages must be the same version. Framer Motion and CSS animations are FORBIDDEN in Remotion.

**Architecture:** Content Agent Workspace with Skills (atomic capabilities), Agents (role-based orchestrators), Workflows (pipeline templates). Data flows as JSON documents through a checkpointed pipeline: Topic -> Script JSON -> SceneList JSON -> Composition -> Video.

**Critical pitfall:** The project currently has 4 redundant edge-tts packages (all online-only, conflicting with local-first requirement), existing components use GPU-bound CSS effects that will slow rendering, and font stacks lack CJK coverage for Chinese text. These must be fixed before any Chinese content rendering.

**Highest-risk area:** Local TTS Chinese quality. Chinese TTS is fundamentally harder than English (tones, homophones, tech term pronunciation). Must evaluate Kokoro and Qwen3-TTS on real Chinese tech scripts before committing.

## Implications for Roadmap

Based on research, suggested phase structure:

1. **Foundation: Clean up, upgrade, restructure** - Fix package.json (remove edge-tts, upgrade Remotion to 4.0.448, add missing packages). Audit existing components for GPU effects and CJK font gaps. Establish data contract types (Script JSON, SceneList JSON). Set up style template infrastructure.
   - Addresses: Component catalog (TS-7), Studio preview (TS-8)
   - Avoids: CSS animation pitfall, font rendering pitfall, GPU performance pitfall

2. **Core Pipeline: Scene composition + TTS + Audio sync** - Build TransitionSeries-based scene orchestration. Integrate local TTS (evaluate Kokoro first, then Qwen3-TTS). Implement audio-driven scene timing with `calculateMetadata()`. Build caption rendering with @remotion/captions.
   - Addresses: Scene composition (TS-1), TTS voiceover (TS-3), Audio-visual sync (TS-4), Subtitles (TS-5), Rendering (TS-6)
   - Avoids: Hardcoded duration pitfall, audio codec mismatch pitfall, sync drift pitfall

3. **Intelligence: Script generation + One-click pipeline** - Build LLM-aware component catalog metadata. Implement script generation via Qwen 3 + structured output (Zod-validated). Build scene-breakdown skill. Wire up the full pipeline from topic to video.
   - Addresses: Script generation (TS-2), One-click pipeline (D-1), LLM-aware catalog (D-3)
   - Avoids: Fragile pipeline pitfall (add checkpointing), template rigidity (prop-driven templates)

4. **Polish: Templates, charts, effects, multi-format** - Build multi-style template library (fast-code, data-viz, cinematic). Add chart components via Recharts + @remotion/shapes. Add light leaks and motion blur effects. Support 9:16 vertical format.
   - Addresses: Multi-style templates (D-2), Data visualization (D-5), Light leaks (D-9), Multi-format (D-7)
   - Avoids: Template explosion (composable templates, not one-per-content-type)

5. **Advanced: 3D scenes, optimization** - Optional phase. Add @remotion/three for 3D scenes. Profile and optimize render performance. Consider cloud rendering if local becomes insufficient.
   - Addresses: 3D integration (D-6)
   - Avoids: Memory growth pitfall (profile early), premature cloud rendering

**Phase ordering rationale:**
- Phase 1 must come first because existing code has issues that will block all subsequent work (wrong packages, missing CJK fonts, GPU-bound effects)
- Phase 2 is the core value unlock: without audio pipeline, the system is just a component library
- Phase 3 depends on Phase 2's audio pipeline and Phase 1's component catalog
- Phase 4 is polish that can be done incrementally after the pipeline works
- Phase 5 is optional; validate that the pipeline produces good videos first

**Research flags for phases:**
- Phase 2: TTS Chinese quality needs hands-on evaluation with real scripts. Allocate 2-3 days for TTS model comparison.
- Phase 3: LLM prompt engineering for structured script output needs iteration. Start with the official Remotion template-prompt-to-video as reference.
- Phase 5: 3D render performance on M4 Pro is unknown. Profile before committing.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All versions verified against npm. Compatibility matrix confirmed via official Remotion docs. |
| Features | HIGH | Feature landscape is well-defined based on existing component inventory and Remotion capabilities. |
| Architecture | HIGH | Skills + Agents + Workflows pattern matches both project vision and Remotion's data-driven composition model. |
| Pitfalls | HIGH | All pitfalls verified against official Remotion docs and GitHub issues. Codebase-specific issues identified by direct code audit. |
| TTS quality | MEDIUM | Models exist and claim Chinese support, but real quality on M4 Pro with tech content is untested. |
| Render performance | MEDIUM | GPU effects are known to be slow, but exact impact on M4 Pro for a full 5-minute video has not been measured. |

## Gaps to Address

- **TTS evaluation:** Must test Kokoro TTS and Qwen3-TTS on 5+ real Chinese tech scripts before Phase 2 begins. Pronunciation accuracy, naturalness, and speed control are the key metrics.
- **Render time benchmarking:** Run `npx remotion benchmark` on existing compositions to establish baseline. Measure impact of blur effects in HeroTitle specifically.
- **Remotion skills integration:** The official skills repo (github.com/remotion-dev/skills) should be installed before Phase 1 coding begins. It contains 30+ rule files that guide Remotion development patterns.
- **FFmpeg availability:** Verify FFmpeg is installed and accessible. Required for audio normalization and as a Remotion dependency.
