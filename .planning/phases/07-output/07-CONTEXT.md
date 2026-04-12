# Phase 7: Output - Context

**Gathered:** 2026-04-12
**Status:** Ready for planning

<domain>
## Phase Boundary

视频可交付 — 多分辨率、多格式输出，M4 Pro 渲染性能优化到位。本阶段交付：多分辨率适配（16:9 + 9:16）、H.264 MP4 导出、4K 渲染、WebM/GIF 格式支持、M4 Pro 性能基准测试。

</domain>

<decisions>
## Implementation Decisions

### Multi-Resolution
- 分辨率配置：1920x1080（16:9）和 1080x1920（9:16）— composition props 驱动
- 布局适配：通过 useVideoConfig() 读取 width/height，组件使用相对定位和百分比布局
- 宽高比检测：导出辅助函数 isPortrait() / isLandscape() 供组件使用

### Output Formats
- H.264 MP4：CRF 18, 30fps, AAC audio — 标准高质量输出
- WebM (VP9)：作为备选格式导出
- GIF：使用 FFmpeg 从 MP4 转换，可配置帧率和质量
- 4K (3840x2160)：通过 Remotion scale 参数或 composition 配置实现

### Render Performance
- 基准测试：`npx remotion benchmark` 在 M4 Pro 上运行
- 并发优化：自动检测最优并发数
- 目标：1080p 30秒视频 < 3 分钟渲染
- 使用 @remotion/renderer 的 programmatic API 控制并发

### Integration Points
- VideoPipeline.run() 已有 programmatic render 集成
- RenderConfig 已在 src/config/index.ts 定义
- 新增 RenderProfile 类型封装分辨率+格式+质量组合

### Claude's Discretion
- 具体的 composition props 结构设计
- 基准测试的详细指标和报告格式
- GIF 转换的具体 FFmpeg 参数
- 4K 渲染的优化策略
- 单元测试的具体用例

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- src/config/index.ts — RenderConfig (width, height, fps, codec, crf, audioCodec, audioBitrate)
- src/pipeline/VideoPipeline.ts — 已有 programmatic render 通过 @remotion/renderer
- src/Root.tsx — Composition 注册
- src/compositions/DynamicVideo.tsx — 动态视频组合

### Established Patterns
- FPS = 30, 默认 1920x1080
- Zod schema 验证所有配置
- useVideoConfig() 获取当前分辨率
- 项目 config 集中管理

### Integration Points
- src/config/index.ts — 扩展 RenderConfig
- src/pipeline/VideoPipeline.ts — 集成多格式输出
- src/Root.tsx — 注册多分辨率 composition
- src/pipeline/run.ts — CLI 参数扩展

</code_context>

<specifics>
## Specific Ideas

- ROADMAP 要求：同一 composition 渲染 16:9 和 9:16，布局自动适配
- ROADMAP 要求：1080p H.264 MP4，CRF 18，30fps
- ROADMAP 要求：4K 渲染可完成，输出质量明显高于 1080p
- ROADMAP 要求：MP4、WebM、GIF 三种格式
- ROADMAP 要求：M4 Pro 上 benchmark 测试，1080p 30秒 < 3 分钟

</specifics>

<deferred>
## Deferred Ideas

- HDR 输出 — v2
- 批量渲染队列 — v2
- 云端渲染集成 — v2
- 实时预览流 — v2

</deferred>
