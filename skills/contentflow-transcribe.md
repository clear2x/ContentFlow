# Skill: Transcription

## Description
Transcribe audio file to word-level timestamps using Whisper.cpp. Used for subtitle sync.

## Command
```bash
npx tsx src/cli/index.ts transcribe --input <audio.wav> [options]
```

## Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `--input` | Yes | — | Input WAV file |
| `--output` | No | Auto (beside input) | Output JSON path |
| `--language` | No | Auto | Language hint (zh, en) |

## Output
JSON array to stdout:
```json
{ "words": 42, "outputPath": "audio/segment-0-words.json", "wordCount": 42 }
```

Word timestamp format:
```json
[{ "word": "你好", "start": 0.12, "end": 0.45 }, ...]
```

## Example
```bash
npx tsx src/cli/index.ts transcribe --input projects/my-project/audio/segment-0.wav
```
