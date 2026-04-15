# Skill: TTS Synthesis

## Description
Convert text to speech audio (WAV file). Supports 3 backends: Edge TTS (online), Kokoro (local), VoxCPM2 (local + Voice Design).

## Command
```bash
npx tsx src/cli/index.ts tts --text "<text>" [options]
```

## Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `--text` | Yes | — | Text to synthesize |
| `--output` | No | Auto | Output WAV file path |
| `--voice` | No | zh-CN-XiaoyiNeural | Voice ID or voice design description |
| `--backend` | No | edge | TTS backend: edge / kokoro / voxcpm |
| `--control` | No | — | Voice design description (VoxCPM2 only) |
| `--speed` | No | 1.0 | Speech speed multiplier |

## Output
WAV audio file + JSON to stdout:
```json
{ "audioPath": "projects/tts_1234.wav", "durationSeconds": 5.23 }
```

## Examples

```bash
# Basic TTS with Edge TTS (default)
npx tsx src/cli/index.ts tts --text "你好世界，欢迎来到技术教程"

# Use VoxCPM2 with voice design
npx tsx src/cli/index.ts tts \
  --text "今天我们来聊一聊 Rust 语言" \
  --backend voxcpm \
  --control "warm young female voice, cheerful and energetic"

# Specify output path
npx tsx src/cli/index.ts tts \
  --text "欢迎观看" \
  --voice zh-CN-YunxiaNeural \
  --output projects/my-project/audio/segment-0.wav
```

## Available Voices (Edge TTS)

| Voice | Gender | Style |
|-------|--------|-------|
| `zh-CN-XiaoyiNeural` | Female | Cartoon/Lively |
| `zh-CN-YunxiaNeural` | Male | Cartoon/Cute |
| `zh-CN-XiaoxiaoNeural` | Female | Natural |
| `zh-CN-YunyangNeural` | Male | Professional |
