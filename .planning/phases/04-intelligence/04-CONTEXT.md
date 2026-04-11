# Phase 4: Intelligence - Context

**Gathered:** 2026-04-11
**Status:** Ready for planning

<domain>
## Phase Boundary

AI 能写脚本和选组件 — 输入技术主题，LLM 生成结构化 VideoScript JSON 并自动选择合适的 Remotion 组件输出 SceneList JSON。本阶段交付：Ollama LLM 客户端、结构化脚本生成管线（Zod schema 验证）、组件元数据目录（machine-readable）、LLM 驱动的组件自动选择。

</domain>

<decisions>
## Implementation Decisions

### LLM 集成架构
- LLM 客户端：Ollama REST API（node:fetch，localhost:11434），无需额外 npm 包，保持 local-first
- 模型选择：Qwen 3（8B 或 14B），CLAUDE.md 技术栈已选定，中英双语最强
- Prompt 策略：结构化 system + user prompt — system 定义输出 JSON schema，user 提供主题和约束，要求 LLM 严格输出 JSON
- 错误处理：Zod 验证 + 1 次重试 — 解析失败重试一次并附带错误提示让 LLM 修正，仍失败则抛出明确错误

### 脚本 Schema 设计
- VideoScript 结构：segments 数组，每个 segment 包含 narration（中文旁白文本）、visualDescription（视觉描述）、durationHint（秒数）、segmentType（枚举类型）
- 语言策略：中文旁白 + 英文代码术语，符合 B 站技术视频风格
- 时长格式：秒数（数字），TimelineBuilder 负责帧转换
- Segment 类型枚举：`intro | code | data | metric | list | comparison | flow | summary`

### 组件目录设计
- 目录格式：静态 TypeScript registry（componentCatalog.ts），每个组件一个条目，含 Zod props schema、contentType 标签、描述、示例用法
- 内容类型标签：枚举分类 — `hero | section | code | list | feature | metric | data | comparison | flow | evolution | knowledge | transition | subtitle | product`
- 目录生成：手写元数据 — 组件数量有限（~20个），手写比自动生成更准确
- LLM 消费方式：目录序列化为结构化文本，内联嵌入 prompt，LLM 单次调用完成选择

### 组件自动选择
- 选择方式：LLM 单次选择 — 脚本 + 组件目录一起发给 LLM，输出 SceneList JSON
- 输出格式：SceneList JSON — `scenes: [{segmentIndex, componentName, props, transition?}]`，Zod schema 验证
- 无匹配 fallback：默认 FeatureCard（通用性强，可展示任何内容）
- Props 填充：LLM 填必填 + 可选默认值 — LLM 根据 visualDescription 填充所有必填 props，可选 props 不填则用组件默认值

### Claude's Discretion
- LLM 客户端的具体封装层级和接口设计
- Prompt 模板的具体措辞和结构
- 组件目录的具体 TypeScript 类型定义
- SceneList 与现有 TimelineBuilder 的集成细节
- 单元测试的具体用例设计

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- src/pipeline/TimelineBuilder.ts — 场景帧分配，SceneConfigSchema / FrameAllocationResultSchema 已定义
- src/config/index.ts — ProjectConfig 包含 TTSConfig，需扩展 LLMConfig
- src/components/new/index.ts — 18+ 组件导出，完整组件库
- src/components/new/Icons.tsx — 50+ SVG 图标，组件可用
- Zod 4.3.6 — 已安装，用于所有数据验证
- @remotion/install-whisper-cpp — 已安装，用于字幕同步

### Established Patterns
- 管线工具模式：独立 class + Zod schema + 单元测试（Vitest）
- FPS = 30，1920x1080
- 配置集中在 src/config/index.ts
- 组件包裹在 AbsoluteFill 中
- 文件命名：PascalCase 组件，camelCase 工具

### Integration Points
- src/pipeline/ — LLM 客户端和脚本生成工具位置
- src/config/index.ts — LLMConfig 需添加
- src/components/new/componentCatalog.ts — 新建组件目录
- src/pipeline/TimelineBuilder.ts — SceneList 输出需与此对接
- Root.tsx — 可能需要注册脚本生成 demo composition

</code_context>

<specifics>
## Specific Ideas

- ROADMAP 要求：topic → VideoScript JSON（Zod 验证通过）→ 组件目录（machine-readable）→ SceneList JSON（Zod 验证通过）
- 成功标准 1：输入 "Ollama 本地部署指南"，LLM 输出含 segments/narration/visualDescription/durationHint 的 VideoScript JSON
- 成功标准 2：每个 Remotion 组件有 props schema、contentType 标签、示例用法
- 成功标准 3：LLM 自动为每个 segment 选组件和配置 props，输出 SceneList JSON
- 组件库约 20 个组件需要编目
- 无需安装额外 npm 包（Ollama REST API 用 node:fetch）

</specifics>

<deferred>
## Deferred Ideas

- RAG 检索组件目录（过度工程化，v2 考虑）
- 多 LLM 模型动态切换（先固定 Qwen 3，后续扩展）
- 脚本质量评分和自动优化（v2）
- 用户偏好学习（记住用户常用的组件和风格）

</deferred>
