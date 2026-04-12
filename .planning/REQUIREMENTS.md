# Requirements: v1.1 Polish & Gap Closure

**Milestone:** v1.1
**Status:** Active
**Created:** 2026-04-12

## v1.1 Requirements

### Style Integration
- [ ] **STY-01**: All 21+ components consume StyleContext tokens instead of static imports from design-system/tokens.ts
- [ ] **STY-02**: Switching --style apple-tech vs --style fast-code produces visually different video output (different colors, fonts, animation speeds)
- [ ] **STY-03**: DynamicVideo background color reads from style context instead of hardcoded #000000

### TypeScript Quality
- [ ] **TS-01**: tsc --noEmit passes with zero errors across entire project
- [ ] **TS-02**: DynamicVideo iris() transition call uses correct argument count
- [ ] **TS-03**: SceneRenderer has no unused imports (useMemo, isPortrait)
- [ ] **TS-04**: VideoPipeline renderGif return type is correctly typed

### Studio Health
- [ ] **STU-01**: npm run dev starts Remotion Studio without errors
- [ ] **STU-02**: All registered compositions appear in Studio sidebar and can be previewed
- [ ] **STU-03**: Demo scenes render without runtime errors (charts, 3D, effects, transitions)

### Component Registry
- [ ] **REG-01**: componentCatalog, componentMap, and barrel exports are consistent (same component names in all three)
- [ ] **REG-02**: Test constants (EXPECTED_COMPONENTS, VALID_CONTENT_TYPES) match actual catalog entries

### E2E Pipeline
- [ ] **E2E-01**: npx tsx src/pipeline/run.ts --topic "test topic" --style apple-tech completes all stages (with Ollama + Kokoro running)
- [ ] **E2E-02**: Generated video file exists and is playable MP4

### Code Cleanup
- [ ] **CLN-01**: No unused imports across src/ files
- [ ] **CLN-02**: ESLint passes with zero warnings on src/
- [ ] **CLN-03**: All 184+ tests continue passing after cleanup

### Documentation
- [ ] **DOC-01**: CLAUDE.md reflects current architecture (28+ components, pipeline, styles)
- [ ] **DOC-02**: Component usage examples in CLAUDE.md match actual component APIs

## Future Requirements

- HDR output support
- Batch rendering queue
- Cloud rendering integration
- GLTF 3D model loading
- Custom shader effects

## Out of Scope

- New features or components — this is polish only
- Performance optimization beyond fixing obvious issues
- Platform-specific templates (Bilibili, YouTube Shorts)
- Mobile or responsive redesign

## Traceability

| Req ID | Phase | Status | Verified |
|--------|-------|--------|----------|
| STY-01 | Phase 8 | Pending | — |
| STY-02 | Phase 8 | Pending | — |
| STY-03 | Phase 8 | Pending | — |
| TS-01 | Phase 8 | Pending | — |
| TS-02 | Phase 8 | Pending | — |
| TS-03 | Phase 8 | Pending | — |
| TS-04 | Phase 8 | Pending | — |
| STU-01 | Phase 10 | Pending | — |
| STU-02 | Phase 10 | Pending | — |
| STU-03 | Phase 10 | Pending | — |
| REG-01 | Phase 8 | Pending | — |
| REG-02 | Phase 8 | Pending | — |
| E2E-01 | Phase 10 | Pending | — |
| E2E-02 | Phase 10 | Pending | — |
| CLN-01 | Phase 9 | Pending | — |
| CLN-02 | Phase 9 | Pending | — |
| CLN-03 | Phase 9 | Pending | — |
| DOC-01 | Phase 9 | Pending | — |
| DOC-02 | Phase 9 | Pending | — |
