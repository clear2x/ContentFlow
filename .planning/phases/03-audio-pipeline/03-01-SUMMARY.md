---
phase: "03"
plan: "01"
subsystem: audio-pipeline
tags: [tts, kokoro, fastapi, audio-generation]
dependency_graph:
  requires: []
  provides: ["TtsService", "TTSConfig.kokoroBaseUrl", "Kokoro FastAPI server"]
  affects: ["03-02 (WhisperTranscriber)", "03-04 (AudioMixer)"]
tech_stack:
  added: ["kokoro-onnx (Python)", "FastAPI", "uvicorn"]
  patterns: ["HTTP fetch to local TTS server", "WAV header parsing"]
key_files:
  created:
    - "src/pipeline/TtsService.ts"
    - "src/pipeline/__tests__/tts-service.test.ts"
    - "scripts/setup-kokoro.sh"
    - "scripts/kokoro-server.py"
  modified:
    - "src/config/index.ts"
decisions:
  - id: "03-01-d1"
    summary: "Pivoted from Ollama REST API to Kokoro FastAPI local server"
    reason: "Ollama has no native TTS audio API (GitHub #11021). Kokoro-onnx provides Python FastAPI server with 54 voices including 3 Chinese."
  - id: "03-01-d2"
    summary: "Used fetch() for HTTP calls instead of a dedicated HTTP client"
    reason: "Kokoro server is local (localhost:8000), simple POST with JSON body returning WAV binary. No need for axios or got."
  - id: "03-01-d3"
    summary: "Implemented WAV header parser instead of ffprobe for duration"
    reason: "Avoids spawning external process. Parses RIFF/fmt/data chunks directly from ArrayBuffer."
metrics:
  duration: "~25min"
  completed_date: "2026-04-11"
  tasks_completed: 3
  files_created: 4
  files_modified: 1
  commits:
    - hash: "662e1a5"
      message: "feat(03-01): add TtsService interface contracts and update TTSConfig"
    - hash: "aae43a3"
      message: "feat(03-01): implement TtsService.synthesize() with Kokoro FastAPI backend"
    - hash: "cfdccdd"
      message: "chore(03-01): add Kokoro TTS setup and smoke test script"
    - hash: "8ffc191"
      message: "fix: add Kokoro FastAPI wrapper server and update setup script"
---

# Phase 03 Plan 01: TTS Service Abstraction Summary

Local TTS synthesis via Kokoro-onnx FastAPI server with pluggable backend abstraction, WAV header parsing, and comprehensive unit tests.

## What Was Built

- **TtsService** class with `synthesize()` and `healthCheck()` methods
- **TTSConfig** updated: backend defaults to `"kokoro"`, added `kokoroBaseUrl` and `sampleRate` fields
- **Kokoro FastAPI server** (Python) with 54 voices including Chinese (zf_xiaobei, zf_xiaoxiao, zf_xiaoni)
- **Setup script** for one-command install + model download + server start
- **10 unit tests** covering happy path, error paths, path traversal, and health check

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Kokoro server API required lang parameter for Chinese**
- **Found during:** Task 2 verification (checkpoint)
- **Issue:** Initial smoke test used `voice: "default"` which produced English output. Chinese voices require `lang: "cmn"` parameter.
- **Fix:** Updated kokoro-server.py to pass `lang` parameter from request body, updated setup script smoke test to use `zf_xiaobei` voice with `lang: "cmn"`.
- **Files modified:** `scripts/kokoro-server.py`, `scripts/setup-kokoro.sh`
- **Commit:** `8ffc191`

**2. [Rule 1 - Bug] Created dedicated kokoro-server.py wrapper**
- **Found during:** Task 2 verification
- **Issue:** `python3 -m kokoro.server` may not exist or may have different API. Created a dedicated wrapper server that uses kokoro-onnx directly.
- **Fix:** Wrote `scripts/kokoro-server.py` that imports kokoro-onnx, loads model+voices, and serves FastAPI endpoints at /tts, /health, /voices.
- **Files modified:** `scripts/kokoro-server.py` (new), `scripts/setup-kokoro.sh` (updated to use wrapper)
- **Commit:** `8ffc191`

## Auth Gates

None. Kokoro server runs locally without authentication.

## Verification Results

- All 10 unit tests pass (mocked HTTP + fs)
- TypeScript compiles without errors
- Kokoro server verified running at localhost:8000 with 54 voices
- Chinese TTS output confirmed working (zf_xiaobei, zf_xiaoxiao, zf_xiaoni voices)
- TtsService.synthesize() produces valid WAV file with correct duration
- Health check endpoint responds correctly

## Known Stubs

None. TtsService is fully implemented for the Kokoro backend. Ollama and Edge backends correctly throw descriptive errors.
