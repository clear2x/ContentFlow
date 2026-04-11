---
phase: "03"
plan: "04"
subsystem: audio-pipeline
tags: [audio-mixing, ffmpeg, ducking, bgm, sfx]
dependency_graph:
  requires: ["03-01 (TtsService for voiceover WAV)"]
  provides: ["AudioMixer", "MixConfig", "MixResult"]
  affects: []
tech_stack:
  added: []
  patterns: ["FFmpeg CLI via child_process.execFile", "sidechaincompress for ducking"]
key_files:
  created:
    - "src/pipeline/AudioMixer.ts"
    - "src/pipeline/__tests__/audio-mixer.test.ts"
  modified: []
decisions:
  - id: "03-04-d1"
    summary: "Skipped .gitkeep for audio directories since public/assets/audio/ is gitignored"
    reason: "The .gitignore entry for public/assets/audio/ prevents committing .gitkeep files. Audio files are generated artifacts (TTS output, BGM, SFX), not source. The directories are created at runtime by AudioMixer.mkdirSync."
metrics:
  duration: "~6min"
  completed_date: "2026-04-11"
  tasks_completed: 1
  files_created: 2
  files_modified: 0
  commits:
    - hash: "e7133f1"
      message: "feat(03-04): implement AudioMixer with FFmpeg ducking"
---

# Phase 03 Plan 04: AudioMixer Summary

FFmpeg-based audio mixing pipeline that combines TTS voiceover, background music, and sound effects into a single 48kHz stereo WAV file with automatic ducking.

## What Was Built

- **AudioMixer** class with `mix(config)` method returning `MixResult`
- Configurable ducking via FFmpeg `sidechaincompress` filter (threshold, ratio, attack, release, bgmVolume)
- Supports voiceover-only, voiceover+BGM, and voiceover+BGM+SFX combinations
- Path traversal validation and missing file error handling
- Uses `execFile` (not `exec`) to prevent shell injection
- **8 unit tests** covering all mix combinations, error paths, and custom config

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] public/assets/audio/ directories are gitignored**
- **Found during:** Task 1 - git commit
- **Issue:** .gitignore blocks `public/assets/audio/` so .gitkeep files cannot be committed. Audio files are generated artifacts.
- **Fix:** AudioMixer.mkdirSync creates output directories at runtime. No .gitkeep needed.
- **Files modified:** None (documentation only)

## Verification Results

- 8/8 unit tests pass
- TypeScript compiles without errors in modified files
- Audio directories created at runtime via mkdirSync

## Checkpoint Note

Task 2 (real FFmpeg mixing verification) is a checkpoint:human-verify that requires:
1. Place test BGM and SFX files in public/assets/audio/
2. Run integration test with real TTS WAV + BGM
3. Play output and verify ducking behavior
4. Verify 48kHz output with ffprobe

This was deferred as it requires user-supplied audio files.

## Known Stubs

None. AudioMixer is fully implemented with comprehensive mocked tests.
