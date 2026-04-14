# Roadmap: CreatorOS

## Milestones

- **v1.0 CreatorOS** -- Phases 1-7 (shipped 2026-04-12)
- **v1.1 Polish & Gap Closure** -- Phases 8-10 (shipped 2026-04-12)
- **v1.2 Pipeline Audio & Quality Overhaul** -- Phases 11-14 (in progress)

## Phases

<details>
<summary>v1.0 CreatorOS (Phases 1-7) -- SHIPPED 2026-04-12</summary>

- [x] Phase 1: Foundation (3/3 plans) -- completed 2026-04-11
- [x] Phase 2: Scene Engine (2/2 plans) -- completed 2026-04-11
- [x] Phase 3: Audio Pipeline (4/4 plans) -- completed 2026-04-11
- [x] Phase 4: Intelligence (3/3 plans) -- completed 2026-04-12
- [x] Phase 5: One-Click Pipeline (3/3 plans) -- completed 2026-04-12
- [x] Phase 6: Visual Effects (2/2 plans) -- completed 2026-04-12
- [x] Phase 7: Output (2/2 plans) -- completed 2026-04-12

</details>

<details>
<summary>v1.1 Polish & Gap Closure (Phases 8-10) -- SHIPPED 2026-04-12</summary>

- [x] Phase 8: Fix Gaps (1/1 plan) -- StyleContext integration, TypeScript fixes, registry consistency
- [x] Phase 9: Polish (1/1 plan) -- ESLint cleanup, documentation refresh
- [x] Phase 10: Verify (1/1 plan) -- Studio health check, E2E pipeline verification

**Results:**
- 21 components migrated to dynamic style tokens (useStyleTokens)
- tsc --noEmit: 0 errors | eslint: 0 errors/warnings | vitest: 184/184 tests
- Remotion Studio: HTTP 200 | Pipeline stages 1-2: pass
- Known issue: @remotion/install-whisper-cpp upstream bug blocks Stage 3

</details>

### v1.2 Pipeline Audio & Quality Overhaul (In Progress)

**Milestone Goal:** Fix pipeline core issues so generated videos have correct audio, depth, and visual impact.

- [x] **Phase 11: Audio Pipeline Fix** - Fix TimelineBuilder staticFile bug, wire AudioMixer, add segment audio transitions (completed 2026-04-13)
- [x] **Phase 12: Podcast Voice System** - Multi-voice TTS with speaker-based voice selection, podcast-style script generation (completed 2026-04-13)
- [ ] **Phase 13: Content Depth & Script Enhancement** - Longer scripts (5-10 min), deeper content, source material support, visual data in script schema
- [ ] **Phase 14: Visual Polish & Speaker UI** - Speaker visual indicator, props quality improvement, component diversity

## Phase Details

### Phase 11: Audio Pipeline Fix
**Goal**: Pipeline correctly reads audio file durations and mixes audio into the final video
**Depends on**: Phases 1-10 (shipped)
**Requirements**: AUDIO-01, AUDIO-02, AUDIO-03
**Success Criteria** (what must be TRUE):
  1. Running the CLI with a topic produces a video where scene durations match the actual TTS audio lengths (not falling back to minDuration)
  2. Background music is mixed into the final video output, with volume ducking during narration
  3. Adjacent audio segments have smooth fade-in/fade-out transitions with no audible clicks or pops
  4. AudioMixer is called as part of the standard pipeline flow (not bypassed)
**Plans**: 2 plans

Plans:
- [x] 11-01-PLAN.md -- Fix TimelineBuilder staticFile bug + wire AudioMixer into pipeline (AUDIO-01, AUDIO-02)
- [x] 11-02-PLAN.md -- Add per-segment fade-in/fade-out transitions via FFmpeg afade (AUDIO-03)

### Phase 12: Podcast Voice System
**Goal**: Videos feature two alternating speakers with distinct voices in a conversational podcast format
**Depends on**: Phase 11
**Requirements**: PODCAST-01, PODCAST-02
**Success Criteria** (what must be TRUE):
  1. Generated script alternates between two speakers (host_male and host_female) with conversational tone and opinion clashes
  2. TTS audio uses different voices for each speaker (e.g., zf_xiaobei for female, zm_yunjian for male)
  3. Final video has audibly distinct voices between segments, making it clear two people are speaking
**Plans**: 2 plans

Plans:
- [x] 12-01-PLAN.md -- Add speaker field to Segment schema + wire voice routing in pipeline TTS stage (PODCAST-01)
- [x] 12-02-PLAN.md -- Add podcast mode to ScriptGenerator + CLI --podcast flag (PODCAST-02)

### Phase 13: Content Depth & Script Enhancement
**Goal**: Generated videos run 5-10 minutes with rich, detailed content including examples, code demos, and data comparisons
**Depends on**: Phase 11
**Requirements**: CONTENT-01, CONTENT-02, CONTENT-03, VISUAL-02
**Success Criteria** (what must be TRUE):
  1. Running the CLI produces scripts with 20-40 segments targeting 300-600 seconds of content
  2. Script segments contain concrete examples, code snippets, and data points (not just surface-level introductions)
  3. Using --source or --source-url flags successfully pulls external content into the generated script
  4. Script schema includes structured visual data (titles, metric values, code blocks) that downstream components can render directly
**Plans**: 2 plans

Plans:
- [x] 13-01-PLAN.md -- Add visualData schema + enhance ScriptGenerator prompts for depth and length (CONTENT-01, CONTENT-02, CONTENT-03, VISUAL-02)
- [x] 13-02-PLAN.md -- Integrate visualData into ComponentSelector for precise props generation (VISUAL-02)

### Phase 14: Visual Polish & Speaker UI
**Goal**: Video visuals show who is speaking and display varied, high-quality component layouts with no fallback defaults
**Depends on**: Phase 12, Phase 13
**Requirements**: PODCAST-03, VISUAL-01, VISUAL-03
**Success Criteria** (what must be TRUE):
  1. A speaker indicator (avatar/name) appears on screen and updates to reflect the current speaker at each segment
  2. No component in the final video displays obvious fallback values (e.g., MetricCard showing value=0, FeatureCard with empty description)
  3. No two consecutive scenes use the same component type, creating visual variety throughout the video
**Plans:** 2 plans

Plans:
- [x] 14-01-PLAN.md — SpeakerIndicator component + DynamicVideo integration (PODCAST-03)
- [x] 14-02-PLAN.md — Props quality checks + component diversity enforcement (VISUAL-01, VISUAL-03)

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Foundation | v1.0 | 3/3 | Complete | 2026-04-11 |
| 2. Scene Engine | v1.0 | 2/2 | Complete | 2026-04-11 |
| 3. Audio Pipeline | v1.0 | 4/4 | Complete | 2026-04-11 |
| 4. Intelligence | v1.0 | 3/3 | Complete | 2026-04-12 |
| 5. One-Click Pipeline | v1.0 | 3/3 | Complete | 2026-04-12 |
| 6. Visual Effects | v1.0 | 2/2 | Complete | 2026-04-12 |
| 7. Output | v1.0 | 2/2 | Complete | 2026-04-12 |
| 8. Fix Gaps | v1.1 | 1/1 | Complete | 2026-04-12 |
| 9. Polish | v1.1 | 1/1 | Complete | 2026-04-12 |
| 10. Verify | v1.1 | 1/1 | Complete | 2026-04-12 |
| 11. Audio Pipeline Fix | v1.2 | 2/2 | Complete | 2026-04-13 |
| 12. Podcast Voice System | v1.2 | 2/2 | Complete | 2026-04-13 |
| 13. Content Depth & Script Enhancement | v1.2 | 2/2 | Complete | 2026-04-13 |
| 14. Visual Polish & Speaker UI | v1.2 | 2/2 | Complete | 2026-04-13 |
