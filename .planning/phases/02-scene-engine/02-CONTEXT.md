# Phase 2: Scene Engine - Context

**Gathered:** 2026-04-11
**Status:** Ready for planning

<domain>
## Phase Boundary

多场景视频可编排 — 开发者可以用 TransitionSeries 组装多场景视频，场景时长由音频驱动动态计算。本阶段交付：TransitionSeries 场景引擎、calculateMetadata() 音频驱动时长、TimelineBuilder 帧数分配工具、Demo 场景视频。

</domain>

<decisions>
## Implementation Decisions

### Scene Composition API
- 使用 TransitionSeries（@remotion/transitions）替代现有 Series + 手动转场模式
- 每个场景为独立组件文件，放在 src/scenes/ 或 src/components/new/ 下
- 场景配置先内联在组件中，后续 Phase 4 (Intelligence) 再抽离为 schema

### Audio-Driven Duration
- 使用 getAudioDurationInSeconds()（@remotion/media-utils）读取音频时长
- TimelineBuilder 接受结构化场景配置（包含音频路径 + 最小/最大时长 + 场景类型）
- 无音频时 fallback 到默认固定时长（每个场景 3-5 秒），Studio 预览不依赖音频文件
- 帧数分配策略：按音频时长等比分配，剩余帧给最后一个场景

### Demo Scene & Integration
- Demo 复用现有 HeroTitle + FeatureGrid + MetricCard 三个组件
- 转场效果使用 fade（TransitionSeries 内置）
- Demo 放在 src/scenes/demo/ 目录，与 RemotionIntro 同级
- 创建静音占位 WAV 文件（1-2秒）用于 calculateMetadata 测试

### Claude's Discretion
- TimelineBuilder 的具体 API 设计和类型定义
- 场景组件的 props 接口设计
- Demo 场景的具体内容和时长分配
- 错误处理和边界情况（音频文件不存在、时长为 0 等）

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- src/design-system/tokens.ts — Design tokens (COLORS, FONTS, SIZES)
- src/design-system/animations.ts — Animation presets (SPRING_PRESETS)
- src/components/new/HeroTitle.tsx — Opening title component
- src/components/new/FeatureCard.tsx — Feature grid component (FeatureGrid export)
- src/components/new/MetricCard.tsx — Metric display component
- src/components/new/Transitions.tsx — Custom transitions (LightSweep, FadeTransition, etc.)
- src/components/new/Icons.tsx — 50+ SVG icons
- @remotion/transitions — Installed (4.0.448), provides TransitionSeries
- @remotion/media-utils — Installed (4.0.448), provides getAudioDurationInSeconds()

### Established Patterns
- 现有视频使用 Series + 手动 LightSweep 转场（RemotionIntro.tsx）
- 每个场景包裹在 AbsoluteFill 中，设置 backgroundColor: COLORS.background
- 场景组件无 props，自包含动画
- Composition 注册在 Root.tsx，使用 Folder 分组
- FPS = 30，1920x1080

### Integration Points
- Root.tsx — 新 Composition 注册点
- src/scenes/demo/ — Demo 场景目录
- src/components/new/index.ts — 组件导出
- src/pipeline/ — 管线工具目录（TimelineBuilder 应放这里）

</code_context>

<specifics>
## Specific Ideas

- ROADMAP 要求使用 TransitionSeries 组合 3+ 场景（HeroTitle + FeatureGrid + MetricCard）
- calculateMetadata() 必须从音频文件读取时长，动态设置 durationInFrames
- TimelineBuilder 输入多个音频文件路径，输出每个场景的精确帧数分配
- 所有新场景和组件必须在 Root.tsx 注册，Remotion Studio 可预览

</specifics>

<deferred>
## Deferred Ideas

- 场景配置 schema 抽离 — 等 Phase 4 (Intelligence) 再处理
- 多风格模板系统 — 等 Phase 5 (One-Click Pipeline)
- 自定义转场效果集成到 TransitionSeries — 当前使用内置 fade

</deferred>
