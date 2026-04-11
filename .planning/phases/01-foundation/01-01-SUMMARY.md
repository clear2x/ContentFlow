---
phase: "01-foundation"
plan: "01"
subsystem: dependencies
tags: [remotion, eslint, dependencies, cleanup]
dependency_graph:
  requires: []
  provides: [remotion-4.0.448, eslint-no-css-animations]
  affects: [all-remotion-components]
tech_stack:
  added:
    - "@remotion/renderer@4.0.448"
    - "@remotion/bundler@4.0.448"
  patterns:
    - exact-version-pinning
key_files:
  created: []
  modified:
    - package.json
    - eslint.config.mjs
key_decisions: []
metrics:
  duration: 127s
  completed_date: 2026-04-11
---

# Phase 1 Plan 01: Remotion Dependency Upgrade and ESLint Animation Guard Summary

Pinned all Remotion packages to 4.0.448, removed 4 redundant edge-tts packages, installed @remotion/renderer and @remotion/bundler, and added a custom ESLint rule that forbids CSS animations and Tailwind animate-* classes in Remotion component files.

## Tasks Completed

| # | Task | Commit | Status |
|---|------|--------|--------|
| 1 | Upgrade Remotion packages and clean dependencies | 6276784 | Done |
| 2 | Add ESLint rule to forbid CSS animations in Remotion code | bbbdf50 | Done |
| 3 | Verify Studio launch and lint pass | (no files changed) | Done |

## Changes Made

### package.json
- Updated 13 @remotion/* packages + remotion core from 4.0.434 to exact "4.0.448" (no caret/tilde)
- Removed 4 edge-tts packages: @bestcodes/edge-tts, @seepine/edge-tts, edge-tts, edge-tts-universal
- Added @remotion/renderer@4.0.448 and @remotion/bundler@4.0.448

### eslint.config.mjs
- Custom "no-css-animations" rule flags: `animation`, `animationName` properties, `@keyframes` in strings, Tailwind `animate-*` classes
- Targets src/**/*.{tsx,ts,jsx,js} at error level
- Verified: HeroTitle.tsx blur filters are NOT flagged (false positive check passed)

## Verification Results

| Check | Result |
|-------|--------|
| All Remotion packages at 4.0.448 | PASS (13 packages) |
| No edge-tts packages | PASS |
| @remotion/renderer + bundler present | PASS |
| ESLint no-css-animations rule works | PASS |
| HeroTitle.tsx not flagged (blur OK) | PASS |
| npx tsc --noEmit | WARN (pre-existing: unused import in demo, skills/ not excluded) |
| npx eslint src | WARN (pre-existing: 1 unused import error, 5 non-pure-animation warnings) |
| Remotion Studio launch | PASS (localhost:3000, built in 1804ms) |

## Deviations from Plan

None - plan executed exactly as written.

## Known Pre-existing Issues (Out of Scope)

- `skills/code2animation/` has TypeScript errors (missing modules: msedge-tts, puppeteer, lucide-react, @tailwindcss/vite) -- not in src/, tsconfig should exclude it
- `src/scenes/demo/RemotionBestPracticesIntro.tsx` has unused `Code` import
- 5 pre-existing `@remotion/non-pure-animation` warnings in AnimatedList, DataTable, ProcessFlow, ProductIntro

## Threat Flags

None - no new security-relevant surface introduced.

## Self-Check: PASSED

- package.json exists with correct versions: FOUND
- eslint.config.mjs exists with no-css-animations rule: FOUND
- Commit 6276784 exists: verified
- Commit bbbdf50 exists: verified
- Remotion Studio launches: verified
