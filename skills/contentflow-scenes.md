# Skill: Scene Generation

## Description
Generate a scene list from a video script JSON. Uses LLM to select appropriate visual components (charts, code terminals, lists, etc.) for each segment.

## Command
```bash
npx tsx src/cli/index.ts scenes --script <script.json> [options]
```

## Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `--script` | Yes | — | Input script.json path |
| `--output` | No | Beside script | Output scenes.json path |
| `--style` | No | apple-tech | Style preset |

## Input Format
Script JSON must follow [schemas/script-schema.json](schemas/script-schema.json).

## Output
```json
{ "sceneCount": 15, "outputPath": "projects/my-project/scenes.json" }
```

Scene entry format:
```json
{
  "scenes": [
    {
      "segmentIndex": 0,
      "componentName": "HeroTitle",
      "props": { "title": "...", "tags": [...] },
      "transition": "fade"
    }
  ]
}
```

## Example
```bash
npx tsx src/cli/index.ts scenes --script projects/my-project/script.json --style anime-cozy
```
