---
phase: 03
slug: audio-pipeline
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-11
---

# Phase 03 -- Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.4 |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx vitest run src/pipeline/__tests__` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/pipeline/__tests__`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | AUD-01 | T-03-01, T-03-02 | Path traversal validated in outputPath; errors wrapped generically | unit | `npx vitest run src/pipeline/__tests__/tts-service.test.ts` | No -- W0 | pending |
| 03-01-02 | 01 | 1 | AUD-01 | T-03-01, T-03-02 | Ollama backend throws descriptive error; Kokoro unreachable throws with URL | unit | `npx vitest run src/pipeline/__tests__/tts-service.test.ts` | No -- W0 | pending |
| 03-02-01 | 02 | 2 | AUD-02, AUD-03 | T-03-05, T-03-06 | audioPath validated for ".."; Whisper binary/model errors give setup instructions | unit | `npx vitest run src/pipeline/__tests__/whisper-transcriber.test.ts` | No -- W0 | pending |
| 03-03-01 | 03 | 1 | AUD-04 | T-03-07 | N/A -- props from trusted pipeline, not user input | unit | `npx vitest run src/components/new/SubtitleOverlay.test.tsx` | No -- W0 | pending |
| 03-04-01 | 04 | 2 | AUD-05, AUD-06, AUD-07 | T-03-08, T-03-09, T-03-10 | execFile (not exec) for FFmpeg; paths validated; errors wrapped generically | unit | `npx vitest run src/pipeline/__tests__/audio-mixer.test.ts` | No -- W0 | pending |

*Status: pending · green · red · flaky*

---

## Wave 0 Requirements

- [ ] `src/pipeline/__tests__/tts-service.test.ts` -- stubs for AUD-01
- [ ] `src/pipeline/__tests__/whisper-transcriber.test.ts` -- stubs for AUD-02, AUD-03
- [ ] `src/components/new/SubtitleOverlay.test.tsx` -- stubs for AUD-04
- [ ] `src/pipeline/__tests__/audio-mixer.test.ts` -- stubs for AUD-05, AUD-06, AUD-07

All test files are created inline by their respective TDD tasks (tdd="true" in each plan). No separate Wave 0 plan is needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Kokoro TTS produces audible Chinese speech | AUD-01 | Requires running Python FastAPI server and human listening | Start Kokoro server, call synthesize(), play output WAV |
| Whisper.cpp transcribes real Chinese audio | AUD-02 | Requires Whisper model download and real audio file | Run transcribe() on TTS output, verify word accuracy |
| Audio-driven scene timing end-to-end | AUD-03 | Requires real TTS WAV + getAudioDurationInSeconds() call | Run integration verify in Plan 02 Task 2 |
| AudioMixer produces audible mixed output | AUD-07 | Requires FFmpeg + real audio files | Run mix() with voiceover + BGM, play output |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
