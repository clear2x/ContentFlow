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

## Component Reference

When selecting components for scenes, use this reference to choose the right one:

| Component | Best For | Props Example |
|-----------|----------|---------------|
| **HeroTitle** | Video intro, chapter opening | `{ title, subtitle, tags }` |
| **SectionTitle** | Chapter dividers | `{ title, sectionNumber, description }` |
| **ParagraphText** | Key explanations, body text | `{ text, keywords }` |
| **CodeTerminal** | Commands, code demos | `{ code, language, filename }` |
| **BarChart** | Comparing quantities | `{ data, title, xAxisLabel, yAxisLabel }` |
| **LineChart** | Trends over time | `{ data, title, lines }` |
| **PieChart** | Proportions/percentages | `{ data, title }` |
| **ComparisonCards** | Side-by-side comparison | `{ title, items: [{title, points, highlight}] }` |
| **ProcessFlow** | Step-by-step processes | `{ title, steps, currentStep }` |
| **AnimatedList** | Feature lists, key points | `{ items: [{title, description, icon}], variant }` |
| **FeatureGrid** | 3-6 features with icons | `{ features: [{icon, title, description}], columns }` |
| **MetricCard** | Single important number | `{ value, label, prefix, suffix }` |
| **MetricRow** | 2-4 metrics side by side | `{ metrics: [{value, label}] }` |
| **DataTable** | Tabular data | `{ headers, rows, title }` |
| **CalloutBox** | Tips, warnings, key takeaways | `{ title, content, variant }` |
| **BadgeRow** | Tech stack, tags | `{ badges: [{text, icon}] }` |
| **DividerSlide** | Quick section transitions | `{ title, subtitle }` |
| **HighlightQuote** | Quotes, expert statements | `{ quote, author, role }` |
| **EvolutionTree** | Version history, timeline | `{ title, versions }` |
| **KnowledgeWeb** | Concept relationships | `{ title, concepts, connections }` |
| **CausalGraph** | Cause-effect chains | `{ title, nodes, edges }` |
| **LayeredStack** | Architecture, tech stack layers | `{ title, layers }` |
| **TreeDiagram** | File trees, dependencies | `{ title, root }` |
| **ProgressBar** | Completion status, scores | `{ label, value, max }` |
| **GaugeChart** | Single percentage/score | `{ value, label, max }` |
| **DonutChart** | Proportions with center label | `{ data, centerLabel }` |
| **IconStat** | Quick stats with icons | `{ icon, value, label }` |
| **KeyValueList** | Config, env vars, settings | `{ title, items: [{key, value}] }` |
| **CodeDiff** | Before/after code changes | `{ filename, before, after }` |
| **TabView** | Compare multiple perspectives | `{ title, tabs: [{label, content}] }` |
| **SteppedTimeline** | Tutorial steps, events | `{ title, steps: [{time, title, description}] }` |
| **AccordionList** | FAQ, expandable details | `{ title, items: [{question, answer}] }` |
| **ScoreCard** | Ratings, grades | `{ title, scores: [{label, value}] }` |
| **ImageCaption** | Screenshots, diagrams | `{ imageUrl, caption }` |
| **NetworkTopology** | System architecture | `{ title, nodes, connections }` |
| **CountdownTimer** | Launches, milestones | `{ target, label }` |

### Variety Rules

- Avoid using the same component 3+ times consecutively
- Use at least 5 different components across all scenes
- Opening scene: HeroTitle
- Closing scene: summary with MetricRow or AnimatedList
- Data-heavy segments: use charts/tables, not text
- Complex topics: add visual aids (charts/diagrams/code)

## Example
```bash
npx tsx src/cli/index.ts scenes --script projects/my-project/script.json --style anime-cozy
```
