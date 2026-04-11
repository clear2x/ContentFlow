# CreatorOS

## What This Is

CreatorOS 是一个基于 Remotion 的 AI 内容生产操作系统。输入一个技术主题，系统自动生成脚本、配音、视觉素材，最终通过 Remotion 渲染出 FilmStorm 级别的高质量视频（1080p+，酷炫动画，专业配音）。

首发场景为**技术教程视频（16:9）**，后续扩展到短视频（9:16）、科技宣传片、数据动画等。目标平台覆盖 B 站、YouTube、抖音、小红书等全平台。

## Core Value

Remotion 能力的全面运用 — 把 Remotion 的动画、转场、3D、字幕、图表、文字特效、音频同步等全部能力拉满，封装成可组合的 Skills，建立多风格模板库，让 AI 一键生成专业级视频。

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] 项目架构按 CreatorOS 模式重组（Skills + Agents + Workflows + Rules）
- [ ] 保留并扩展现有 Remotion 组件库（HeroTitle、CodeTerminal、动画等）
- [ ] Remotion 全家桶能力封装为原子 Skills（动画、转场、3D、字幕、图表、文字特效、音频同步）
- [ ] 多风格模板库（Apple 科技风、快节奏编程风、数据可视化风等），按内容类型自动匹配
- [ ] 本地 TTS 配音管线（Ollama + M4 Pro 48G）
- [ ] 技术主题 → 视频脚本 → 配音 → Remotion 渲染 一键生成流水线
- [ ] 1080p+ 高清输出，支持 16:9（教程）和 9:16（短视频）
- [ ] 视觉素材以代码生成为主（SVG/CSS 动画/Remotion 组件），少量 AI 图片辅助

### Out of Scope

- 云端渲染服务（初期本地渲染） — 先跑通流程再考虑
- 实时协作编辑 — 单人内容生产系统
- 移动端 App — 纯桌面端工具
- 用户账号系统 — 本地工具，无需登录

## Context

### 现有代码库

ContentFlow 已有基础的 Remotion 组件库：
- 设计系统：`src/design-system/tokens.ts` + `animations.ts`
- 核心组件：HeroTitle、SectionTitle、CodeTerminal、AnimatedList、FeatureCard、MetricCard、Transitions
- 50+ SVG 图标库（Icons.tsx）
- Apple 风格设计语言（#000000 背景 + #007AFF 强调色）
- Remotion 4.0.434 + React 19 + Tailwind 4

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
| Remotion 作为核心引擎 | 最成熟的 React 视频框架，API 丰富，社区活跃 | — Pending |
| 本地 TTS（Ollama） | 免费无限量，M4 Pro 48G 足够运行高质量模型 | — Pending |
| 代码生成视觉素材为主 | 与 Remotion 深度集成，像素级控制，无需外部 API | — Pending |
| 多风格模板库 | 不同内容类型需要不同视觉风格，自动匹配提升效率 | — Pending |
| Skills + Agents + Workflows 架构 | 原子能力可组合，工作流可编排，系统可扩展 | — Pending |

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
*Last updated: 2026-04-11 after initialization*
