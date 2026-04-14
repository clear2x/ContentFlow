# Phase 14: Visual Polish & Speaker UI - Context

**Gathered:** 2026-04-13
**Status:** Ready for planning
**Source:** ROADMAP.md Phase 14 requirements

<domain>
## Phase Boundary

提升生成视频的视觉质量：(1) 说话人指示器（头像/名字）显示当前说话人；(2) 组件 props 质量提升，消除 fallback 默认值；(3) 连续场景不使用相同组件类型，确保视觉多样性。

</domain>

<decisions>
## Implementation Decisions

### 说话人指示器 (PODCAST-03)
- 在 SceneRenderer 或 DynamicVideo 中添加说话人指示器层
- 当 segment 有 speaker 字段时，显示说话人头像和名字
- 说话人切换时有过渡动画（fade/slide）
- 指示器位置固定在视频底部或角落，不遮挡主要内容
- 头像用 SVG 图形（不用 emoji），颜色区分男女

### Props 质量提升 (VISUAL-01)
- ComponentSelector 已有 visualData 驱动的 fallback（Phase 13 实现）
- 需要确保 LLM 生成高质量 props，减少 fallback 场景
- ComponentSelector 系统提示词增加"禁止使用默认值"指令
- 对 MetricCard 等组件，检查 props 是否包含有意义的值（非 0、非空字符串）

### 组件多样性 (VISUAL-03)
- ComponentSelector 在生成后检查连续场景的组件类型
- 如果两个连续场景使用相同组件，替换第二个为合适的替代组件
- 维护一个组件替代映射表（如 MetricCard ↔ MetricRow, FeatureCard ↔ AnimatedList）
- 确保 LLM 提示词中包含"不要连续使用相同组件"指令

### Claude's Discretion
- 说话人指示器的具体设计和位置
- 组件替代映射表的具体内容
- 视觉多样性检查的实现方式（LLM prompt 还是后处理）

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `SegmentSchema.speaker` — Phase 12 已添加 speaker 字段（host_male/host_female）
- `VideoScriptSchema.speakers` — Phase 12 已添加 speakers 元数据（male/female 名字）
- `ComponentSelector.buildSystemPrompt()` — 已有规则 7 使用 visualData
- `ComponentSelector.buildFallbackProps()` — 已有 visualData 驱动的 fallback
- `ComponentSelector.validateAndFixScene()` — 已有验证和修复逻辑
- `SceneRenderer.tsx` — 场景渲染组件，可在此添加说话人层
- `DynamicVideo.tsx` — 主 composition，使用 TransitionSeries
- `componentCatalog.ts` — 组件注册表，包含所有 28+ 组件的 Zod schemas

### Integration Points
- `SceneRenderer` 接收 scene config 和 segment 数据，可读取 segment.speaker
- `TimelineBuilder` 构建 timeline 时可传递 speaker 信息
- `ComponentSelector.select()` 返回 SceneList，后处理检查在此处
- `DynamicVideo` 渲染时通过 SceneRenderer，说话人层可在此注入

</code_context>

<specifics>
## Specific Ideas

- 说话人指示器：固定在视频左下角，显示名字和图标（男/女区分）
- Props 质量检查：在 validateAndFixScene 中增加 props 质量评分
- 组件多样性：后处理去重比 LLM 提示词更可靠
- 组件替代映射：MetricCard→MetricRow, FeatureCard→FeatureGrid, CodeTerminal→TypewriterScene

</specifics>

<deferred>
## Deferred Ideas

- 说话人头像使用真实 AI 生成图片
- 动态布局系统（根据组件类型自动调整布局）
- 场景级转场优化（根据内容类型选择转场效果）

</deferred>
