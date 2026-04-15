# Skill: Video Render

## Description
Render a timeline to video (MP4/WebM) using Remotion.

## Command
```bash
npx tsx src/cli/index.ts render --project <dir> [options]
```

## Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `--project` | Yes | — | Project directory with timeline.json |
| `--output` | No | project/video.mp4 | Output video path |
| `--profile` | No | 1080p-landscape | Render profile |

## Available Profiles
- `1080p-landscape` — 1920×1080 H.264 MP4
- `1080p-portrait` — 1080×1920 H.264 MP4
- `4k-landscape` — 3840×2160 H.264 MP4
- `webm-1080p` — 1920×1080 VP9 WebM

## Output
Video file + JSON:
```json
{ "outputPath": "projects/my-project/video.mp4", "projectDir": "projects/my-project" }
```

## Example
```bash
npx tsx src/cli/index.ts render --project projects/my-project --profile 1080p-portrait
```
