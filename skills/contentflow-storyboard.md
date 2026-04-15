# Skill: Storyboard (ASCII Frame Drafts)

## Description

**MANDATORY STEP before scene generation.** After generating `script.json`, you MUST draw ASCII frame drafts for ALL segments, review them, adjust until satisfied, then convert to `scenes.json`.

This is the most important quality control step. Do NOT skip it. Do NOT go directly from script to scenes.

## Why Storyboard?

Think of this like designing a web page layout before coding. You wouldn't write HTML/CSS without knowing what the page should look like. Similarly, you shouldn't generate video scenes without visualizing each frame first.

The ASCII draft process catches problems early:
- Text too crowded? Fix it here.
- Data points unclear? Fix it here.
- Same component 5 times in a row? Fix it here.
- Missing a summary frame? Fix it here.

## Complete Workflow

```
script.json
    ↓
Step 1: Draw ASCII drafts for ALL frames
    ↓
Step 2: Self-review against checklist
    ↓
Step 3: Adjust any problematic frames
    ↓
Step 4: Repeat 2-3 until all frames pass
    ↓
Step 5: Write storyboard.json to 05-storyboard/
    ↓
Output: projects/{name}/05-storyboard/storyboard.json
```

## ASCII Frame Format

For EACH segment in script.json, draw one frame like this:

```
Frame {N}/{total} | Segment: {segmentType} | Speaker: {speaker}
Component: {ComponentName}
┌─────────────────────────────────────────────────────┐
│                                                     │
│  [Visual content sketch - text, charts, code, etc.]  │
│                                                     │
│  - Show actual text/numbers that will appear         │
│  - Sketch chart shapes with ASCII bars/lines         │
│  - Mark icon positions with [icon]                   │
│  - Indicate layout with positioning                  │
│                                                     │
└─────────────────────────────────────────────────────┘
Key content: {what makes this frame unique}
Transition: {fade | slide | lightSweep}
```

## ASCII Drawing Patterns by Component Type

### HeroTitle (Opening titles)
```
Component: HeroTitle
┌─────────────────────────────────────────────────────┐
│                                                     │
│           "Rust vs Go 性能对比"                      │
│          深度解析：谁更快？谁更安全？                  │
│                                                     │
│        [性能] [安全] [生态] [工具链]                   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### BarChart (Bar comparisons)
```
Component: BarChart
┌─────────────────────────────────────────────────────┐
│      编译速度对比 (ms, 越低越好)                      │
│                                                     │
│  Rust   ██████████████████████████  45ms            │
│  Go     ██████████████████          68ms            │
│  Python ████████████████████████████████████  120ms  │
│  Node   ████████████████████████    89ms            │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### ProcessFlow (Step-by-step)
```
Component: ProcessFlow
┌─────────────────────────────────────────────────────┐
│  安装 Ollama 的步骤                                  │
│                                                     │
│  [✓ 下载] ──→ [✓ 安装] ──→ [→ 配置] ──→ [○ 运行]   │
│                                                     │
│  当前: 设置环境变量                                  │
└─────────────────────────────────────────────────────┘
```

### CodeTerminal (Code display)
```
Component: CodeTerminal
┌─────────────────────────────────────────────────────┐
│  ● ● ●  install.sh                                  │
│  ─────────────────────────────────                  │
│  $ curl -fsSL https://ollama.com/install.sh | sh    │
│  $ ollama pull qwen3:8b                             │
│  $ ollama run qwen3:8b                              │
│                                                     │
│  >>> Hello! I am Qwen.                              │
└─────────────────────────────────────────────────────┘
```

### ComparisonCards (Side-by-side)
```
Component: ComparisonCards
┌─────────────────────────────────────────────────────┐
│   Rust vs Go: 内存管理                               │
│                                                     │
│  ┌─── Rust ──────┐  ┌─── Go ───────┐              │
│  │ 所有权系统      │  │ GC 自动回收    │              │
│  │ 零成本抽象      │  │ 简单易用       │              │
│  │ 编译期检查      │  │ 运行时开销     │              │
│  └───────────────┘  └───────────────┘              │
└─────────────────────────────────────────────────────┘
```

### MetricCard / IconStat (Numbers)
```
Component: MetricCard
┌─────────────────────────────────────────────────────┐
│                                                     │
│              99.9%                                   │
│           准确率                                      │
│      行业领先水平                                     │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### ParagraphText (Body text)
```
Component: ParagraphText
┌─────────────────────────────────────────────────────┐
│                                                     │
│  Rust 的所有权系统从根本上解决了内存安全问题。        │
│  与 C++ 的智能指针不同，Rust 在编译期就保证了         │
│  内存安全，无需运行时垃圾回收。                       │
│                                                     │
│  关键词: [所有权] [借用] [生命周期]                    │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### CalloutBox (Tips/Warnings)
```
Component: CalloutBox
┌─────────────────────────────────────────────────────┐
│  💡 Pro Tip                                         │
│  ─────────                                         │
│  使用 cargo clippy 可以在编译期发现常见的             │
│  性能问题和代码异味。建议在 CI 中启用。               │
└─────────────────────────────────────────────────────┘
```

### LayeredStack (Architecture)
```
Component: LayeredStack
┌─────────────────────────────────────────────────────┐
│        Web App 架构                                  │
│                                                     │
│     ┌──────────────────────┐                        │
│     │   Browser / Client   │                        │
│     ├──────────────────────┤                        │
│     │   CDN / Nginx        │                        │
│     ├──────────────────────┤                        │
│     │   API Server         │                        │
│     ├──────────────────────┤                        │
│     │   Cache / Redis      │                        │
│     ├──────────────────────┤                        │
│     │   Database           │                        │
│     └──────────────────────┘                        │
└─────────────────────────────────────────────────────┘
```

## Self-Review Checklist

After drawing ALL frames, review EVERY item:

### Layout Quality
- [ ] Each frame has NO more than 6 lines of visible text
- [ ] Charts have NO more than 5-6 data points
- [ ] Code blocks have NO more than 8 lines
- [ ] Every frame has a clear visual focal point
- [ ] Nothing feels crowded or empty

### Variety
- [ ] NO component used 3+ times consecutively
- [ ] At least 5 different components used across all frames
- [ ] Opening frame uses HeroTitle
- [ ] Closing frame summarizes key takeaways
- [ ] Data-heavy segments use charts/tables, not just text

### Content Quality
- [ ] Every chart shows REAL numbers (not placeholder)
- [ ] Every code block is syntactically correct
- [ ] Comparison frames show specific differences
- [ ] Callout/tip frames provide actionable advice
- [ ] Text matches the narration content

### Pacing
- [ ] First 3 frames hook the viewer (question/surprise/data)
- [ ] No more than 2 text-only frames in a row
- [ ] Complex topics have a visual aid (chart/diagram/code)
- [ ] Speaker transitions feel natural (not forced alternation)

## Component Reference

When choosing components, use this quick reference:

| Component | Best For | Avoid When |
|-----------|----------|------------|
| **HeroTitle** | Video intro, chapter opening | Needs data/code |
| **SectionTitle** | Chapter dividers | First frame (use HeroTitle) |
| **ParagraphText** | Key explanations, text-heavy segments | Has data to show |
| **CodeTerminal** | Showing commands, code demos | More than 8 lines |
| **BarChart** | Comparing quantities across categories | Only 1-2 items |
| **LineChart** | Showing trends over time | Categorical comparison |
| **PieChart** | Showing proportions/percentages | More than 5 slices |
| **ComparisonCards** | Side-by-side comparison of 2-3 things | More than 3 items |
| **ProcessFlow** | Step-by-step processes | Not sequential |
| **AnimatedList** | Feature lists, key points | Has data values |
| **FeatureGrid** | 3-6 features with icons | Only 1-2 features |
| **MetricCard** | Single important number | Multiple metrics (use MetricRow) |
| **MetricRow** | 2-4 metrics side by side | Only 1 metric |
| **DataTable** | Tabular data, config display | Simple key-value pairs |
| **CalloutBox** | Tips, warnings, key takeaways | Regular content |
| **BadgeRow** | Tech stack, tags, skill lists | Needs description text |
| **DividerSlide** | Quick section transitions | Needs content (use SectionTitle) |
| **HighlightQuote** | Quotes, expert statements | Regular content |
| **EvolutionTree** | Version history, timeline | Not chronological |
| **KnowledgeWeb** | Concept relationships | Simple linear flow |
| **CausalGraph** | Cause-effect chains | Not causal |
| **LayeredStack** | Architecture, tech stack layers | Sequential flow |
| **TreeDiagram** | File trees, dependency trees | Flat data |
| **ProgressBar** | Completion status, scores | Only 1 item |
| **GaugeChart** | Single percentage/score | Multiple values |
| **DonutChart** | Proportions with center label | More than 6 categories |
| **IconStat** | Quick stats with icons | Complex data |
| **KeyValueList** | Config, env vars, settings | Tabular data with many columns |
| **CodeDiff** | Before/after code changes | Static code |
| **TabView** | Compare multiple perspectives | Only 1 view |
| **SteppedTimeline** | Tutorial steps, historical events | Not sequential |
| **AccordionList** | FAQ, expandable details | Short answers |
| **ScoreCard** | Ratings, grades, evaluations | Raw numbers only |
| **ImageCaption** | Screenshots, diagrams | Text-only content |
| **NetworkTopology** | System architecture, infrastructure | Abstract concepts |
| **CountdownTimer** | Launches, benchmarks, milestones | Regular metrics |

## Alternative Components (for variety)

When you catch yourself using the same component repeatedly, swap to an alternative:

| If you used... | Try instead... |
|----------------|---------------|
| BarChart | DataTable, ComparisonCards, MetricRow |
| AnimatedList | FeatureGrid, BadgeRow, ParagraphText |
| MetricCard | IconStat, DataHighlight, GaugeChart |
| ParagraphText | CalloutBox, HighlightQuote, AnimatedList |
| CodeTerminal | CodeDiff, TypewriterText |
| ComparisonCards | DataTable, BarChart |
| ProcessFlow | SteppedTimeline, LayeredStack |

## Output: storyboard.json

After all frames pass review, write the final ASCII drafts and review results to `05-storyboard/storyboard.json`:

```json
{
  "frames": [
    {
      "segmentIndex": 0,
      "componentName": "HeroTitle",
      "asciiDraft": "ASCII art for this frame...",
      "props": {
        "title": "Rust vs Go 性能对比",
        "subtitle": "深度解析：谁更快？谁更安全？",
        "tags": ["性能", "安全", "生态", "工具链"]
      },
      "transition": "fade",
      "reviewPassed": true,
      "reviewNotes": "Clean opening frame with strong visual hierarchy"
    }
  ],
  "reviewSummary": {
    "totalFrames": 30,
    "passedFrames": 28,
    "adjustedFrames": 2,
    "reviewRounds": 2
  }
}
```

Pipeline Stage 6 (Scenes + Timeline) reads this file to select components and build the frame timeline.

## Important Notes

1. **Draw ALL frames before reviewing any.** This gives you the full picture.
2. **Be honest in self-review.** Don't accept "good enough" — every frame should be clear and purposeful.
3. **Adjust and redraw.** If a frame doesn't pass, redraw it with a different component or layout.
4. **Real content only.** Use actual data, actual code, actual text from the script. No "Lorem ipsum" or placeholders.
5. **When no existing component fits**, you can generate a custom Remotion component directly. Write a React component using `useCurrentFrame()`, `interpolate()`, `spring()`, and `AbsoluteFill` from Remotion, following the same animation patterns as existing components.
