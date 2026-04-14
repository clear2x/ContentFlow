# Plan 12-01 Summary: Schema + TTS Voice Routing (PODCAST-01)

**Status:** Completed
**Executed:** 2026-04-13
**Requirements:** PODCAST-01

## Changes Made

### VideoScriptSchema.ts
- Added `SpeakerSchema = z.enum(["host_male", "host_female"])` with `Speaker` type export
- Added `speaker: SpeakerSchema.optional()` to SegmentSchema
- Added `speakers: z.object({ male: z.string(), female: z.string() }).optional()` to VideoScriptSchema

### VideoPipeline.ts
- Added `SPEAKER_VOICE_MAP` constant: host_male → "zm_yunjian", host_female → "zf_xiaobei"
- Modified TTS stage to route voice based on `segment.speaker` via SPEAKER_VOICE_MAP
- Segments without speaker field use default voice (backward compatible)

### video-pipeline.test.ts
- Added 3 new tests: host_male speaker, alternating speakers, no speaker (backward compat)

## Test Results
- video-pipeline: 21/21 passed (18 existing + 3 new)
- Full suite: 193/194 passed (1 pre-existing flaky test)
