# Skill: Audio Mixing

## Description
Mix voiceover segments with optional background music. Normalizes audio levels and applies ducking.

## Command
```bash
npx tsx src/cli/index.ts mix --project <dir> [options]
```

## Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `--project` | Yes | — | Project directory with audio/ |
| `--bgm` | No | — | Background music file (MP3/WAV) |

## Output
Mixed audio files in project directory + JSON:
```json
{ "mixedFiles": 10, "projectDir": "projects/my-project" }
```

## Example
```bash
npx tsx src/cli/index.ts mix --project projects/my-project --bgm ./assets/bgm.mp3
```
