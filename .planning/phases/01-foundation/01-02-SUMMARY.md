---
phase: 01-foundation
plan: 02
subsystem: design-system
tags: [remotion, google-fonts, noto-sans-sc, cjk, performance, radial-gradient]

# Dependency graph
requires:
  - phase: 01-01
    provides: "@remotion/google-fonts at 4.0.448 with NotoSansSC export available"
provides:
  - "Noto Sans SC CJK font loaded at module level in tokens.ts"
  - "FONTS.display and FONTS.text fallback chains include Noto Sans SC as first entry"
  - "GPU-intensive filter blur effects replaced with radial gradient alternatives"
  - "All large blur(>20px) removed from filter property, backdropFilter preserved"
affects: [scene-engine, visual-effects]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Multi-stop radial gradients as blur replacement for soft glow effects"
    - "CJK font-first fallback chain for bilingual content"

key-files:
  created: []
  modified:
    - src/design-system/tokens.ts
    - src/components/new/HeroTitle.tsx
    - src/components/new/ProductIntro.tsx
    - src/components/new/ComparisonCards.tsx

key-decisions:
  - "Use large radial gradient (800x600) with multi-stop alpha falloff instead of blur(80px) for HeroTitle glow"
  - "Keep backdropFilter blur entries (<=20px) as they are acceptable for glassmorphism"
  - "Place Noto Sans SC first in font-family so CJK chars render correctly, SF Pro still handles Latin"

patterns-established:
  - "Soft glow pattern: large div + radial-gradient with 0%/30%/70% alpha stops instead of filter blur"
  - "CJK font loading: import from @remotion/google-fonts, call loadFont() at module level"

requirements-completed: [FND-02, FND-03]

# Metrics
duration: 5min
completed: 2026-04-11
---

# Phase 1 Plan 2: CJK Font + GPU Performance Summary

**Noto Sans SC CJK font loading via @remotion/google-fonts with radial gradient replacements for all GPU-intensive filter blur effects**

## Performance

- **Duration:** 5 min
- **Started:** 2026-04-11T14:08:59Z
- **Completed:** 2026-04-11T14:13:59Z
- **Tasks:** 3 (2 auto + 1 checkpoint verified)
- **Files modified:** 4

## Accomplishments
- Noto Sans SC loaded at module level in tokens.ts via @remotion/google-fonts, added as first entry in FONTS.display and FONTS.text fallback chains
- HeroTitle blur(80px) glow replaced with 800x600 multi-stop radial gradient with soft alpha transitions
- ProductIntro blur(30px) replaced with expanded radial gradient
- ComparisonCards blur(20px) replaced with larger radial gradient with alpha falloff
- All backdropFilter blur entries preserved (small radius, acceptable for glassmorphism)
- Human verified CJK rendering, Studio performance (>20fps), and visual quality of glow effects

## Task Commits

Each task was committed atomically:

1. **Task 1: Add Noto Sans SC CJK font via @remotion/google-fonts** - `79053d4` (feat)
2. **Task 2: Replace GPU-intensive blur effects with performant alternatives** - `2ad6574` (perf)
3. **Task 3: Verify CJK rendering and performance in Remotion Studio** - checkpoint approved by human

## Files Created/Modified
- `src/design-system/tokens.ts` - Added NotoSansSC import/loadFont, updated FONTS.display and FONTS.text with Noto Sans SC as first font
- `src/components/new/HeroTitle.tsx` - Replaced filter blur(80px) with 800x600 radial gradient glow effect
- `src/components/new/ProductIntro.tsx` - Replaced filter blur(30px) with expanded radial gradient
- `src/components/new/ComparisonCards.tsx` - Replaced filter blur(20px) with larger radial gradient

## Decisions Made
- **Radial gradient over clip-path for glow effects**: Radial gradients provide the soft, organic falloff needed for glow effects. Clip-path produces harder edges unsuitable for light sweeps.
- **Noto Sans SC first in font-family**: Placing CJK font first ensures Chinese characters render with Noto Sans SC. SF Pro still handles Latin characters since Noto Sans SC includes Latin glyphs but SF Pro is preferred for Latin aesthetics.
- **Preserve backdropFilter blur**: backdropFilter blur at <=20px on small elements is not GPU-intensive and is the correct approach for glassmorphism. Only `filter: blur()` on large decorative elements needed replacement.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 1 Foundation is now complete (all 3 plans done: 01-01, 01-03, 01-02)
- CJK font rendering and GPU performance are no longer blockers
- Scene Engine (Phase 2) can proceed with TransitionSeries and audio-driven timing

## Self-Check: PASSED

- FOUND: 79053d4 (Task 1 commit)
- FOUND: 2ad6574 (Task 2 commit)
- FOUND: .planning/phases/01-foundation/01-02-SUMMARY.md
- FOUND: Noto Sans SC in tokens.ts
- PASS: No large filter blur remaining in src/components/new/

---
*Phase: 01-foundation*
*Completed: 2026-04-11*
