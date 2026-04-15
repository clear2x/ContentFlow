# Skill: TTS Synthesis

## Description
Convert text to speech audio (WAV file). Supports 3 backends: VoxCPM2 (default, local + Voice Design), Edge TTS (online), Kokoro (local).

All videos use **podcast-style dual-host format** with two speakers:
- **小文** (host_female) — 知性女主持人，沉稳温和
- **路老师** (host_male) — 知识渊博男专家，声音富有磁性

The pipeline automatically selects the correct voice for each segment based on the `speaker` field in the script.

## IMPORTANT: Ask User Before TTS
**Before calling TTS, always ask the user which TTS backend they want to use.** Present the options:
- **VoxCPM2** (default) — Local, Voice Design, best quality on Apple Silicon
- **Edge TTS** — Online, fast, Microsoft Neural voices
- **Kokoro TTS** — Local FastAPI server

If the user doesn't specify, default to VoxCPM2.

## Command
```bash
npx tsx src/cli/index.ts tts --text "<text>" [options]
```

## Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `--text` | Yes | — | Text to synthesize |
| `--output` | No | Auto | Output WAV file path |
| `--backend` | No | voxcpm | TTS backend: voxcpm / edge / kokoro |
| `--voice` | No | Backend default | Voice ID (Edge TTS) or voice design description (VoxCPM2) |
| `--control` | No | — | Voice design description (VoxCPM2 only) |
| `--speed` | No | 1.0 | Speech speed multiplier |

## Output
WAV audio file + JSON to stdout:
```json
{ "audioPath": "projects/tts_1234.wav", "durationSeconds": 5.23 }
```

## Examples

```bash
# VoxCPM2 — 路老师 voice (default male expert)
npx tsx src/cli/index.ts tts \
  --text "Rust 的所有权系统从根本上解决了内存安全问题" \
  --backend voxcpm \
  --control "deep mature male voice, magnetic and resonant, authoritative yet warm, like a knowledgeable professor"

# VoxCPM2 — 小文 voice (female host)
npx tsx src/cli/index.ts tts \
  --text "路老师，那 Rust 和 Go 在并发模型上有什么本质区别呢？" \
  --backend voxcpm \
  --control "elegant mature female voice, calm and intellectual, warm and reassuring, like a thoughtful journalist"

# Edge TTS — male expert
npx tsx src/cli/index.ts tts \
  --text "欢迎来到今天的节目" \
  --backend edge \
  --voice zh-CN-YunyangNeural

# Specify output path
npx tsx src/cli/index.ts tts \
  --text "欢迎观看" \
  --output projects/my-project/audio/segment-0.wav
```

## Podcast Host Voices

### 小文 (host_female) — 知性女主持人

| Backend | Voice |
|---------|-------|
| **VoxCPM2** | `elegant mature female voice, calm and intellectual, warm and reassuring, like a thoughtful journalist` |
| **Edge TTS** | `zh-CN-XiaoxiaoNeural` (晓晓 — 自然知性) |

### 路老师 (host_male) — 知识渊博男专家

| Backend | Voice |
|---------|-------|
| **VoxCPM2** | `deep mature male voice, magnetic and resonant, authoritative yet warm, like a knowledgeable professor` |
| **Edge TTS** | `zh-CN-YunyangNeural` (云扬 — 深沉磁性) |

## Other Available Voices (Edge TTS)

| Voice | Gender | Style |
|-------|--------|-------|
| `zh-CN-XiaoyiNeural` | Female | Cartoon/Lively |
| `zh-CN-YunxiaNeural` | Male | Cartoon/Cute |
| `zh-CN-XiaoxiaoNeural` | Female | Natural |
| `zh-CN-YunyangNeural` | Male | Professional |
