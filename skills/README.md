# ContentFlow Skills

ContentFlow video generation toolkit, packaged as universal skills for any AI agent.

## Quick Start

```bash
# 1. Install everything
bash scripts/setup.sh

# 2. Generate a video
npx tsx src/cli/index.ts generate --topic "Your Topic" --style apple-tech
```

## Skills

| Skill | Command | Description |
|-------|---------|-------------|
| [Full Pipeline](contentflow-generate.md) | `generate` | Topic → Research → Script → Storyboard → Scenes → Mix → Render → Review → Video |
| [Storyboard](contentflow-storyboard.md) | — | ASCII frame drafts, self-review, component selection (Agent stage, mandatory) |
| [TTS Synthesis](contentflow-tts.md) | `tts` | Text → Speech (WAV) |
| [Transcription](contentflow-transcribe.md) | `transcribe` | Audio → Word timestamps (JSON) |
| [Audio Mixing](contentflow-mix.md) | `mix` | Voiceover + BGM mixing |
| [Scene Generation](contentflow-scenes.md) | `scenes` | Script JSON → Scene list + Timeline JSON |
| [Video Render](contentflow-render.md) | `render` | Timeline → MP4/WebM video |
| [Quality Review](contentflow-review.md) | `review` | FFmpeg keyframes + Ollama vision quality check |

## Usage Pattern

### Scenario 1: Topic only

User says: "生成一个关于 Rust vs Go 的技术教程视频"

```
1. Agent researches topic using its own LLM
2. Agent generates script.json following schemas/script-schema.json
3. Agent draws ASCII storyboard for ALL frames (see contentflow-storyboard.md)
4. Agent self-reviews and adjusts storyboard until all frames pass
5. Agent calls: tts → transcribe → scenes → timeline → render
6. Agent returns video file path
```

### Scenario 2: URL provided

User says: "根据 https://example.com/article 生成视频"

```
1. Agent reads the webpage content
2. Agent researches to supplement the article
3. Agent generates script.json from the content
4. Agent draws ASCII storyboard and reviews all frames
5. Agent calls pipeline skills → video
```

### Scenario 3: File provided

User says: "根据 ./report.pdf 生成视频"

```
1. Agent reads the file (.pdf/.docx/.txt/.md)
2. Agent generates script.json from the content
3. Agent draws ASCII storyboard and reviews all frames
4. Agent calls pipeline skills → video
```

CLI also supports file input directly:
```bash
npx tsx src/cli/index.ts generate --topic "AI Report" --source ./report.pdf
```

## Style Presets

| Preset | Background | Accent | Use Case |
|--------|-----------|--------|----------|
| `apple-tech` | #000000 Black | #007AFF Blue | Tech products, tutorials |
| `fast-code` | #0D1117 GitHub Dark | #39D353 Green | Coding tutorials |
| `data-viz` | #FAFAFA Light Gray | #FF6B00 Orange | Data analysis, reports |
| `anime-cozy` | #FFF8F0 Cream | #FF8BA7 Pink | Casual tutorials, intros |

## TTS Backends

**IMPORTANT: Before calling TTS, always ask the user which TTS backend they want to use.**

| Backend | Install | Type | Quality |
|---------|---------|------|---------|
| `voxcpm` (default) | `pip install voxcpm` | Local CLI | High + Voice Design |
| `edge` | `pip install edge-tts` | Online | High (Microsoft Neural) |
| `kokoro` | `pip install kokoro-fastapi` | Local FastAPI | Good |

## JSON Schemas

- [VideoScript Schema](schemas/script-schema.json) — Input format for script generation

## File Structure

```
projects/{date}-{topic}/
├── 01-research/
│   └── research.md          # Agent-generated research document
├── 02-script/
│   └── script.json          # VideoScript (title, topic, segments, speakers)
├── 03-tts/
│   ├── timing.json          # Audio duration per segment
│   └── segment-0.wav        # TTS output per segment
├── 04-transcribe/
│   └── words/               # Word-level timestamps
├── 05-storyboard/
│   └── storyboard.json      # Agent ASCII frame drafts + review results
├── 06-scenes/
│   ├── scenes.json          # SceneList (componentName, props, transition)
│   └── timeline.json        # Frame allocation (totalFrames, scene configs)
├── 07-mix/
│   ├── mixed.json           # Mix configuration
│   └── mixed-segment-0.wav  # Mixed audio per segment
├── 08-render/
│   └── video.mp4            # Final output
└── 09-review/
    └── review.json          # Frame-by-frame quality report
```
