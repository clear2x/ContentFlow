# Phase 13: Content Depth & Script Enhancement - Context

**Gathered:** 2026-04-13
**Status:** Ready for planning

<domain>
## Phase Boundary

提升生成视频的内容深度：(1) 脚本支持 5-10 分钟时长（20-40 segments）；(2) 每个 segment 内容更深入，包含具体例子、代码演示、数据对比；(3) --source/--source-url 端到端可用；(4) 脚本 schema 包含结构化视觉数据驱动组件显示真实内容。

</domain>

<decisions>
## Implementation Decisions

### 脚本长度 (CONTENT-01)
- ScriptGenerator 系统提示词更新：targetSegmentCount 扩展到 20-40
- 每个 segment 的 durationHint 范围扩大到 5-30 秒（当前 1-30）
- 系统提示词要求每个 segment 内容更丰富，1-3 句话不够，需要 3-8 句话

### 内容深度 (CONTENT-02)
- 系统提示词要求 LLM 包含：具体例子、代码片段、数据对比、真实场景
- visualDescription 字段扩展为结构化数据，而不仅是文字描述
- 新增 segment 级别的 `visualData` 可选字段，包含 metricValues、codeSnippet、dataTable 等结构化数据

### 外部素材 (CONTENT-03)
- --source 和 --source-url 已在 run.ts 中实现（读取文件或 fetch URL）
- ScriptGenerator.generate() 已支持 sourceContent 参数
- 需要确保端到端可用：CLI 参数 → 文件读取 → LLM 提示词 → 脚本生成

### 视觉数据 (VISUAL-02)
- 在 SegmentSchema 中添加 `visualData` 可选字段，类型为 discriminated union：
  - `{ kind: "metric", label: string, value: number, suffix?: string }`
  - `{ kind: "code", language: string, code: string }`
  - `{ kind: "table", headers: string[], rows: string[][] }`
  - `{ kind: "heading", text: string }`
- ComponentSelector 的 props 生成 prompt 中使用 visualData 生成更精确的 props
- 当 visualData 存在时，优先使用结构化数据；否则 fallback 到 visualDescription 文本

### Claude's Discretion
- 具体的系统提示词措辞调整
- visualData 的 Zod schema 设计细节
- 测试用例设计

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ScriptGenerator.buildSystemPrompt()` — 当前限制 60-180 秒，需扩展到 300-600 秒
- `ScriptGeneratorOptions.targetSegmentCount` — 已存在，直接使用
- `ScriptGeneratorOptions.sourceContent` — 已存在，已传递到 buildUserPrompt()
- `run.ts` --source / --source-url — 已实现文件读取和 URL fetch
- `ComponentSelector` — 使用 LLM 生成 props，可扩展 prompt 包含 visualData

### Integration Points
- `VideoScriptSchema.SegmentSchema` — 需添加 visualData 可选字段
- `ComponentSelector.select(script)` — 接收 VideoScript，可读取 segment.visualData
- `TimelineBuilder.build(sceneConfigs)` — sceneConfigs 来自 script.segments + audioTimings
- `VideoPipeline` Stage 1 (Script) — 传递 targetSegmentCount 和 sourceContent

</code_context>

<specifics>
## Specific Ideas

- SegmentSchema 添加 `visualData: z.union([MetricVisual, CodeVisual, TableVisual, HeadingVisual]).optional()`
- buildSystemPrompt 中 "60-180 seconds" 改为 "300-600 seconds"
- buildSystemPrompt 添加 "每个 segment 必须包含具体的数据、例子或代码"
- ComponentSelector prompt 中添加 visualData 的 JSON 表示

</specifics>

<deferred>
## Deferred Ideas

- 自动内容长度适配（根据主题复杂度自动决定 segment 数量）
- 多轮对话式内容生成（先生成大纲，再填充细节）

</deferred>
