# Skill: Full Pipeline

## Description
Generate a complete video. Three input modes:
- **Topic only** → Agent researches and generates script
- **URL** → Agent reads webpage, supplements with research
- **File** → Agent reads file content (.pdf/.docx/.txt/.md)

Runs all stages: script generation → TTS → transcription → audio mixing → scene selection → timeline → render.

## Command
```bash
npx tsx src/cli/index.ts generate --topic "<topic>" [options]
```

## Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `--topic` | Yes | — | Video topic |
| `--style` | No | apple-tech | Style preset: apple-tech / fast-code / data-viz / anime-cozy |
| `--source` | No | — | Source file path (.pdf/.docx/.txt/.md) |
| `--output` | No | Auto | Project output directory |
| `--segments` | No | LLM decides | Target number of script segments |
| `--profile` | No | 1080p-landscape | Render profile |
| `--bgm` | No | — | Background music file path |
| `--podcast` | No | false | Podcast-style dual-host script |
| `--tts-backend` | No | edge | TTS backend: edge / kokoro / voxcpm |
| `--tts-voice` | No | Config default | Override voice ID |
| `--force` | No | false | Force re-run all stages |

## Three Scenarios

### Scenario 1: Topic only
User: "生成一个关于 Rust vs Go 性能对比的技术教程视频"
→ Agent researches topic → generates script → runs pipeline

### Scenario 2: URL provided
User: "根据 https://example.com/article 生成视频"
→ Agent reads webpage → supplements with research → generates script → runs pipeline

### Scenario 3: File provided
User: "根据 ./report.pdf 生成视频"
→ Agent reads file → generates script → runs pipeline
```bash
# Or use CLI directly with file
npx tsx src/cli/index.ts generate --topic "AI Report" --source ./report.pdf
```

## Output
Video file + JSON to stdout:
```json
{
  "projectId": "2026-04-16-rust-vs-go",
  "projectDir": "projects/2026-04-16-rust-vs-go",
  "outputPath": "projects/2026-04-16-rust-vs-go/video.mp4",
  "stages": [...]
}
```

## Examples

```bash
# Topic only
npx tsx src/cli/index.ts generate --topic "Rust vs Go 性能对比"

# From file with anime style
npx tsx src/cli/index.ts generate --topic "AI Agent 调研" --source ./report.pdf --style anime-cozy

# Podcast mode with VoxCPM2
npx tsx src/cli/index.ts generate --topic "React vs Vue 2026" --podcast --tts-backend voxcpm
```

## Resume Support
The pipeline auto-detects existing artifacts and skips completed stages. Use `--force` to re-run everything.
