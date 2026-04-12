# CreatorOS

## What This Is

CreatorOS 是一个基于 Remotion 的 AI 内容生产操作系统。输入一个技术主题，系统自动生成脚本、配音、视觉素材，最终通过 Remotion 渲染出 FilmStorm 级别的高质量视频（1080p+，酷炫动画，专业配音）。

首发场景为**技术教程视频（16:9）**，后续扩展到短视频（9:16）、科技宣传片、数据动画等。目标平台覆盖 B 站、YouTube、抖音、小红书等全平台。

## Core Value

Remotion 能力的全面运用 — 把 Remotion 的动画、转场、3D、字幕、图表、文字特效、音频同步等全部能力拉满，封装成可组合的 Skills，建立多风格模板库，让 AI 一键生成专业级视频。

## Current Milestone: v1.1 Polish & Gap Closure

**Goal:** Fix all known gaps from v1.0, polish the codebase, and verify the full pipeline works end-to-end.

**Target features:**
- StyleContext integration — connect style tokens to all components so --style produces visually different output
- TypeScript fixes — resolve DynamicVideo iris() call, transition types, unused imports
- Studio health check — all compositions load, all demo scenes render without errors
- Component registry cleanup — consistent catalog, map, and barrel exports
- E2E pipeline test — full run with Ollama + Kokoro, verify video output
- Code cleanup — dead code, unused packages, lint warnings
- Documentation refresh — CLAUDE.md, architecture docs current

## Requirements

### Validated

- ✓ 项目架构按 CreatorOS 模式重组 — v1.0
- ✓ 保留并扩展现有 Remotion 组件库（28+ 组件）— v1.0
- ✓ Remotion 全家桶能力封装（动画、转场、3D、字幕、图表、音频同步）— v1.0
- ✓ 多风格模板库（Apple Tech / Fast Code / Data Viz）— v1.0
- ✓ 本地 TTS 配音管线（Kokoro + M4 Pro 48G）— v1.0
- ✓ 技术主题 → 视频脚本 → 配音 → Remotion 渲染 一键生成流水线 — v1.0
- ✓ 1080p+ 高清输出，支持 16:9 和 9:16 — v1.0
- ✓ 视觉素材以代码生成为主（SVG/CSS/Remotion 组件）— v1.0

### Active

- [ ] StyleContext 实际生效 — 所有组件消费 style tokens，--style 参数产生视觉差异
- [ ] TypeScript 编译零错误 — DynamicVideo、SceneRenderer、VideoPipeline 全部类型安全
- [ ] Remotion Studio 全组件可预览 — 所有 composition 注册且无运行时报错
- [ ] 端到端管线可运行 — 单 CLI 命令生成完整视频（需要 Ollama + Kokoro 服务）

### Out of Scope

- 云端渲染服务（初期本地渲染） — 先跑通流程再考虑
- 实时协作编辑 — 单人内容生产系统
- 移动端 App — 纯桌面端工具
- 用户账号系统 — 本地工具，无需登录

## Context

### 现有代码库

CreatorOS v1.0 已交付完整的 AI 视频生产管线：
- 设计系统：`src/design-system/tokens.ts` + `animations.ts`
- 28+ Remotion 组件（图表、3D、效果、转场、字幕等）
- 完整管线：ScriptGenerator → TtsService → WhisperTranscriber → AudioMixer → ComponentSelector → VideoPipeline
- 3 种视觉风格模板（Apple Tech / Fast Code / Data Viz）
- 多分辨率输出（1080p/720p/4K/portrait）+ 多格式（MP4/WebM/GIF）
- 184 个单元测试通过
- Remotion 4.0.448 + React 19 + TypeScript 5.9 + Tailwind 4

### 技术环境

- 硬件：MacBook M4 Pro 48G 内存，可运行本地 AI 模型
- Ollama：本地 LLM/TTS 推理
- 已安装 Skillhub CLI，可搜索安装社区技能
- 现有代码使用 npm 包管理

### 架构愿景（来自想法.md）

项目本质是 Content Agent Workspace，不是传统程序：
- CLAUDE.md → 世界观/总控
- .claude/skills/ → 可复用能力模块（原子粒度）
- .claude/agents/ → 子代理
- workflows/ → 工作流模板（编排 Skills 的流水线）
- Skills 可互相调用、可组合

## Constraints

- **技术栈**: Remotion（核心）+ React + TypeScript + Tailwind — 视频渲染必须基于 Remotion
- **硬件**: M4 Pro 48G，本地渲染，需要合理控制渲染时间
- **TTS**: 优先本地模型（Ollama），不依赖付费云服务
- **图片素材**: 代码生成为主，AI 图片为辅
- **风格**: 视频必须有 FilmStorm 级别的视觉质量，不能看起来像模板

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Remotion 作为核心引擎 | 最成熟的 React 视频框架，API 丰富，社区活跃 | ✓ Good |
| 本地 TTS（Kokoro/Ollama） | 免费无限量，M4 Pro 48G 足够运行高质量模型 | ✓ Good |
| 代码生成视觉素材为主 | 与 Remotion 深度集成，像素级控制，无需外部 API | ✓ Good |
| 多风格模板库 | 不同内容类型需要不同视觉风格，自动匹配提升效率 | ⚠ Revisit — StyleContext created but not consumed by components |
| Skills + Agents + Workflows 架构 | 原子能力可组合，工作流可编排，系统可扩展 | ✓ Good |
| Zod schema 验证所有数据边界 | 管线各阶段数据验证，LLM 输出结构化 | ✓ Good |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-12 after v1.0 milestone — starting v1.1 Polish & Gap Closure*
