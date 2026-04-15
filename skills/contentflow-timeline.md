# Skill: Timeline Build

## Description
Build a frame-accurate timeline from scene list, allocating frames based on audio durations.

## Command
```bash
npx tsx src/cli/index.ts timeline --scenes <scenes.json> [options]
```

## Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `--scenes` | Yes | — | Input scenes.json path |
| `--output` | No | Beside scenes | Output timeline.json path |
| `--timing` | No | — | Audio timing JSON for duration data |

## Output
```json
{
  "totalFrames": 9000,
  "totalSeconds": 300,
  "fps": 30,
  "outputPath": "projects/my-project/timeline.json"
}
```

## Example
```bash
npx tsx src/cli/index.ts timeline --scenes projects/my-project/scenes.json
```
