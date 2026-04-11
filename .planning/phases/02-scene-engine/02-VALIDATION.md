---
phase: 2
slug: scene-engine
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-11
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest |
| **Config file** | vitest.config.ts — Wave 0 installs |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | FND-07 | N/A | unit | `npx vitest run src/pipeline/__tests__/timeline-builder.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 2 | FND-06 | N/A | integration | `npx remotion studio --log=error` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest` — install as dev dependency
- [ ] `vitest.config.ts` — configure for TypeScript + React
- [ ] `src/pipeline/__tests__/timeline-builder.test.ts` — stubs for TimelineBuilder unit tests

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| TransitionSeries scene transitions render correctly | FND-06 | Visual rendering requires human eye | Open Remotion Studio, play SceneEngineDemo composition, verify smooth fade transitions between scenes |
| Video has no blank frames at end | FND-07 | Requires rendered video playback | `npx remotion render src/index.ts SceneEngineDemo out/test.mp4`, play video, verify no black frames at end |

*If none: "All phase behaviors have automated verification."*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
