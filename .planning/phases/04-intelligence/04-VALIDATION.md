---
phase: 04
slug: intelligence
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-12
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run src/pipeline/__tests__/` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/pipeline/__tests__/`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | INT-01 | — | N/A | unit | `npx vitest run src/pipeline/__tests__/llm-client.test.ts` | ❌ W0 | ⬜ pending |
| 04-01-02 | 01 | 1 | INT-01 | — | N/A | unit | `npx vitest run src/pipeline/__tests__/script-generator.test.ts` | ❌ W0 | ⬜ pending |
| 04-02-01 | 02 | 1 | INT-02 | — | N/A | unit | `npx vitest run src/pipeline/__tests__/component-catalog.test.ts` | ❌ W0 | ⬜ pending |
| 04-03-01 | 03 | 1 | INT-03 | — | N/A | unit | `npx vitest run src/pipeline/__tests__/component-selector.test.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/pipeline/__tests__/llm-client.test.ts` — stubs for INT-01
- [ ] `src/pipeline/__tests__/script-generator.test.ts` — stubs for INT-01
- [ ] `src/pipeline/__tests__/component-catalog.test.ts` — stubs for INT-02
- [ ] `src/pipeline/__tests__/component-selector.test.ts` — stubs for INT-03

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| LLM generates valid VideoScript from topic | INT-01 | Requires running Ollama with Qwen 3 | Run `node src/pipeline/demo-script-gen.mjs` with topic "Ollama 本地部署指南", verify JSON output passes Zod validation |
| LLM selects correct components | INT-03 | Requires running Ollama | Run scene selector with sample VideoScript, verify SceneList JSON has reasonable component choices |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
