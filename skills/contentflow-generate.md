# Skill: Full Pipeline

## Description
Generate a complete video in **podcast-style dual-host format** (小文 + 路老师). Three input modes:
- **Topic only** → Agent researches and generates script
- **URL** → Agent reads webpage, supplements with research
- **File** → Agent reads file content (.pdf/.docx/.txt/.md)

All videos use two alternating speakers: **小文** (知性女主持人，提问驱动) and **路老师** (渊博男专家，深入讲解).

## Pipeline Stages (9 stages)

```
1. Research        — Agent 调研主题，生成内容文档 (01-research/research.md)
2. Script          — 生成播客双主持人脚本 (02-script/script.json)
3. TTS             — 合成配音 (03-tts/)
4. Transcribe      — Whisper 逐词转录 (04-transcribe/)
5. Storyboard      — ⚠️ Agent 画 ASCII 草图，自审调整 (05-storyboard/storyboard.json)
6. Scenes+Timeline — 基于草图选择组件 + 构建帧时间线 (06-scenes/)
7. Audio Mix       — 音频标准化 + BGM 混音 (07-mix/)
8. Render          — Remotion 渲染视频 (08-render/video.mp4)
9. Review          — FFmpeg 提帧 + Ollama 视觉审核 (09-review/review.json)
```

### Stage 1: Research (Agent Stage)

Agent 使用自己的 LLM + WebSearch 调研主题，产出内容文档。
- 产物：`01-research/research.md`
- 如果已存在，Pipeline 自动跳过

### Stage 5: Storyboard (Agent Stage, MANDATORY)

**此步骤由 Agent 自行完成，Pipeline 检查产物是否存在。**

Agent 必须按照 [Storyboard Skill](contentflow-storyboard.md) 完成：
1. 为所有 segment 画 ASCII 帧草稿
2. 按审查清单自审（布局、多样性、内容、节奏）
3. 调整不通过的帧
4. 将最终草稿写入 `05-storyboard/storyboard.json`
5. Pipeline 跳过此阶段（产物已由 Agent 写入）

### Stage 6: Scenes + Timeline

合并的组件选择和帧分配阶段：
- 基于脚本和分镜选择合适的视觉组件
- 使用原始 TTS 时长计算帧分配
- 产出：`06-scenes/scenes.json` + `06-scenes/timeline.json`

### Stage 9: Quality Review

自动化的视频质量审核：
- FFmpeg 从渲染后的视频中均匀提取关键帧（约 30 帧）
- 每帧发送给 Ollama 多模态模型（llava/qwen2.5-vl）
- LLM 评估排版合理性、文字可读性、视觉质量、内容匹配度
- 评分低于 6/10 的帧标记为需要改进
- 如果无多模态模型可用，此阶段优雅降级为跳过
- 产物：`09-review/review.json`

**环境变量：**
- `OLLAMA_VISION_MODEL` — 视觉审核模型（默认 `llava`）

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
| `--segments` | No | 30-45 | Target number of script segments |
| `--profile` | No | 1080p-landscape | Render profile |
| `--bgm` | No | — | Background music file path |
| `--tts-backend` | No | voxcpm | TTS backend: voxcpm / edge / kokoro |
| `--tts-voice` | No | Config default | Override voice ID |
| `--force` | No | false | Force re-run all stages |

## Three Scenarios

### Scenario 1: Topic only
User: "生成一个关于 Rust vs Go 性能对比的技术教程视频"
→ Agent researches → generates script → storyboard → pipeline → review → video

### Scenario 2: URL provided
User: "根据 https://example.com/article 生成视频"
→ Agent reads webpage → researches → generates script → storyboard → pipeline → video

### Scenario 3: File provided
User: "根据 ./report.pdf 生成视频"
→ Agent reads file → generates script → storyboard → pipeline → video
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
  "outputPath": "projects/2026-04-16-rust-vs-go/08-render/video.mp4",
  "stages": [...]
}
```

## Examples

```bash
# Topic only (podcast mode, 小文 + 路老师)
npx tsx src/cli/index.ts generate --topic "Rust vs Go 性能对比"

# From file with anime style
npx tsx src/cli/index.ts generate --topic "AI Agent 调研" --source ./report.pdf --style anime-cozy

# With Edge TTS backend
npx tsx src/cli/index.ts generate --topic "React vs Vue 2026" --tts-backend edge
```

## Resume Support
The pipeline auto-detects existing artifacts and skips completed stages. Use `--force` to re-run everything.
