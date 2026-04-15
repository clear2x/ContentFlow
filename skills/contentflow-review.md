# Skill: Quality Review (Stage 9)

## Description
Automated video quality review using FFmpeg keyframe extraction + Ollama vision model analysis. Runs after rendering to verify layout, readability, and content quality.

## How It Works

```
video.mp4
    ↓
FFmpeg extracts ~30 evenly-spaced keyframes
    ↓
Each frame sent to Ollama vision model (llava/qwen2.5-vl)
    ↓
LLM evaluates per-frame: Layout, Readability, Visual Quality, Content Match
    ↓
review.json with scores + issues
```

## Command
```bash
# Run as part of full pipeline (automatic)
npx tsx src/cli/index.ts generate --topic "..." 

# Standalone review (after render)
npx tsx src/cli/index.ts review --project projects/2026-04-16-my-topic
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama API endpoint |
| `OLLAMA_VISION_MODEL` | `llava` | Multimodal model for frame review |

## Review Criteria

Each frame is scored 1-10 on 4 dimensions:

| Dimension | What it checks |
|-----------|---------------|
| **Layout** | Content positioning, nothing cut off or overflowing |
| **Readability** | Text size, spacing, crowding |
| **Visual Quality** | Professional appearance, colors, spacing |
| **Content Match** | Visual content appropriate for tech tutorial |

## Output

`09-review/review.json`:
```json
{
  "pass": true,
  "score": 8.2,
  "totalFrames": 30,
  "passedFrames": 28,
  "failedFrames": 2,
  "frames": [
    {
      "frameIndex": 0,
      "timestampSeconds": 0.5,
      "sceneIndex": 0,
      "score": 9,
      "issues": [],
      "passed": true
    }
  ],
  "summary": "Video passed quality review (avg score: 8.2/10, 28/30 frames passed)",
  "reviewedAt": "2026-04-16T12:00:00.000Z"
}
```

## Pass/Fail Threshold

- **Pass**: Average score >= 6/10
- **Fail**: Average score < 6/10 → review.json includes specific frame issues for Agent to fix

## Graceful Degradation

If no vision model is available:
- Stage is skipped (not an error)
- Individual frames that fail to analyze get neutral score (7/10)
- Manual review is recommended
