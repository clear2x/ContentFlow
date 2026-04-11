# Phase 5: One-Click Pipeline - Context

**Gathered:** 2026-04-12
**Status:** Ready for planning

<domain>
## Phase Boundary

一键从主题到视频 — 单次 CLI 命令完成 脚本生成 → TTS → 场景编排 → 渲染 全流程，支持多种视觉风格。本阶段交付：管线编排器（顺序步骤+恢复）、项目目录管理（中间产物持久化）、3 种视觉风格模板（Apple Tech/Fast Code/Data Viz）。

</domain>

<decisions>
## Implementation Decisions

### Pipeline Architecture
- Pipeline 入口：Node.js CLI 脚本 — `npx tsx src/pipeline/run.ts --topic "..." --style apple-tech`
- 编排模式：顺序步骤执行 — 每步骤检查前置产物、执行、持久化输出，天然支持 resume
- 错误处理：按步骤中断+恢复 — 失败步骤记录错误，下次运行从失败步骤开始
- 进度报告：Console 进度条 — 每步骤显示名称和耗时

### Project Structure & Artifacts
- Project ID 格式：时间戳主题 — `projects/2026-04-12-ollama-guide/`，可排序可读
- 产物文件格式：每阶段一个 JSON — `script.json`（VideoScript）、`audio/`（WAV+timing）、`scenes.json`（SceneList）
- 产物版本策略：简单覆盖 — 最新胜出
- Resume 机制：跳过已有产物的阶段 — 检测文件存在且有效则跳过

### Visual Style Templates
- 模板定义格式：TypeScript config 文件 — 每个风格一个 `styles/apple-tech.ts`
- 风格切换机制：单 `style` 参数 — `--style apple-tech`，pipeline 自动加载对应模板覆盖默认 design tokens
- 3 种默认风格：Apple Tech（深色+蓝色+缓慢动画）、Fast Code（深色+绿色+快速动画）、Data Viz（浅色+橙色+数据驱动动画）
- 风格应用时机：render 配置阶段 — SceneList 不受影响，只在最终 render 时通过 composition props 注入风格 token

### Claude's Discretion
- Pipeline 各步骤的具体封装层级
- 产物文件的具体 JSON schema
- 风格模板的具体 token 覆盖值
- Remotion render 的具体调用方式（programmatic vs CLI）
- 单元测试的具体用例

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- src/pipeline/ScriptGenerator.ts — 主题 → VideoScript JSON（Phase 4）
- src/pipeline/ComponentSelector.ts — VideoScript + 目录 → SceneList JSON（Phase 4）
- src/pipeline/LlmClient.ts — Ollama REST API wrapper（Phase 4）
- src/pipeline/TtsService.ts — 文本 → WAV 音频（Phase 3）
- src/pipeline/WhisperTranscriber.ts — 音频 → word-level timestamps（Phase 3）
- src/pipeline/AudioMixer.ts — 混音管线（Phase 3）
- src/pipeline/TimelineBuilder.ts — 音频时长 → 帧分配（Phase 2）
- src/components/new/componentCatalog.ts — 组件目录（Phase 4）
- src/config/index.ts — ProjectConfig 含 LLMConfig、TTSConfig
- src/design-system/tokens.ts — COLORS、FONTS、SIZES、DURATIONS（风格覆盖的基础）

### Established Patterns
- 管线工具模式：独立 class + Zod schema + 单元测试
- Remotion Composition：AbsoluteFill 包裹，useCurrentFrame 驱动动画
- FPS = 30，1920x1080
- Zod schemas 用于数据验证

### Integration Points
- src/pipeline/run.ts — Pipeline CLI 入口（新建）
- src/pipeline/VideoPipeline.ts — 管线编排器（新建）
- src/styles/ — 风格模板目录（新建）
- projects/ — 项目输出目录（新建）
- @remotion/renderer + @remotion/bundler — 程序化渲染（需要安装）

</code_context>

<specifics>
## Specific Ideas

- ROADMAP 要求：单 CLI 命令 → 主题字符串 → 渲染完成的 MP4，含配音字幕
- 成功标准 2：管线各阶段可独立重运行（如只换配音不重生成脚本）
- 成功标准 3：至少 3 种视觉风格模板
- 成功标准 4：不同风格渲染出视觉差异明显的视频
- 需要安装 @remotion/renderer 和 @remotion/bundler（programmatic render）
- 风格切换需要覆盖 COLORS、FONTS、DURATIONS 等 design tokens

</specifics>

<deferred>
## Deferred Ideas

- 批量视频生成（多主题 → 多视频）— v2
- 内容日历集成 — v2
- 平台特定优化（B站 vs YouTube）— v2

</deferred>
