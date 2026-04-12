# Roadmap: CreatorOS

## Overview

CreatorOS 将 ContentFlow 从一个 Remotion 组件库升级为一个完整的 AI 视频生产系统。路线图从修复现有代码库的关键问题（CJK 字体、GPU 效果、CSS 动画 lint）开始，然后逐步构建场景编排引擎、TTS 音频管线、AI 智能层、视觉增强效果，最终实现一键生成管线和多格式输出。七个阶段覆盖 27 个 v1 需求，每个阶段交付一个可验证的完整能力。

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - 升级 Remotion、修复 CJK 字体/GPU 效果/CSS 动画 lint、重组项目结构 (completed 2026-04-11)
- [x] **Phase 2: Scene Engine** - 构建 TransitionSeries 场景编排引擎和音频驱动时间线工具 (completed 2026-04-11)
- [x] **Phase 3: Audio Pipeline** - TTS 配音、字幕同步、背景音乐、音效系统、音频混音管线 (completed 2026-04-11)
- [x] **Phase 4: Intelligence** - 脚本生成、LLM 可读组件目录、组件自动选择 (completed 2026-04-12)
- [x] **Phase 5: One-Click Pipeline** - 一键生成管线和多风格模板库 (completed 2026-04-12)
- [ ] **Phase 6: Visual Effects** - 数据可视化、3D 场景、运动模糊、光效、Lottie 动画
- [x] **Phase 7: Output** - 多分辨率/多格式输出、4K 支持、M4 Pro 渲染优化 (completed 2026-04-12)

## Phase Details

### Phase 1: Foundation
**Goal**: 项目基础稳固 — Remotion 升级到最新版，CJK 字体正确渲染，GPU 密集效果已修复，CSS 动画被 lint 规则禁止，项目结构按 CreatorOS 模式重组
**Depends on**: Nothing (first phase)
**Requirements**: FND-01, FND-02, FND-03, FND-04, FND-05
**Success Criteria** (what must be TRUE):
  1. `npm run dev` 启动 Remotion Studio，所有现有组件正常预览，无 console 报错
  2. 包含中文字符的 HeroTitle 渲染出正确的 Noto Sans SC 字体（非方块或系统 fallback）
  3. HeroTitle 光效使用 clip-path 或预渲染替代 blur(80px)，Studio 预览帧率 > 20fps
  4. ESLint 报错任何在 src/components/ 中使用 CSS animation、@keyframes、Tailwind animate-* 的代码
  5. 项目目录包含 skills/、workflows/、src/pipeline/、src/config/ 等 CreatorOS 结构，现有组件可正常导入
**Plans**: 3 plans

Plans:
- [x] 01-01-PLAN.md — Upgrade Remotion to 4.0.448, remove edge-tts packages, add ESLint no-css-animations rule (FND-01, FND-04)
- [x] 01-02-PLAN.md — Add Noto Sans SC CJK font, replace GPU-intensive blur effects with gradients (FND-02, FND-03)
- [x] 01-03-PLAN.md — Create CreatorOS directory structure and typed config module (FND-05)

### Phase 2: Scene Engine
**Goal**: 多场景视频可编排 — 开发者可以用 TransitionSeries 组装多场景视频，场景时长由音频驱动动态计算
**Depends on**: Phase 1
**Requirements**: FND-06, FND-07
**Success Criteria** (what must be TRUE):
  1. 使用 TransitionSeries 组合 3 个以上场景（HeroTitle + FeatureGrid + MetricCard），渲染出完整视频，场景间有转场效果
  2. calculateMetadata() 从音频文件读取时长，动态设置 composition 的 durationInFrames，视频末尾无空白帧
  3. TimelineBuilder 输入多个音频文件路径，输出每个场景的精确帧数分配，总计帧数等于总音频帧数
  4. 所有新场景和组件在 Root.tsx 中注册，Remotion Studio 可预览
**Plans**: 2 plans
**UI hint**: yes

Plans:
- [x] 02-01-PLAN.md — TimelineBuilder utility with Zod schemas, Vitest setup, silent WAV placeholder (FND-07)
- [x] 02-02-PLAN.md — TransitionSeries demo composition with 3 scenes, calculateMetadata, Root.tsx registration (FND-06)

### Phase 3: Audio Pipeline
**Goal**: 视频有声音 — 从文字生成配音、字幕、背景音乐和音效，所有音频正确同步到视觉时间线
**Depends on**: Phase 2
**Requirements**: AUD-01, AUD-02, AUD-03, AUD-04, AUD-05, AUD-06, AUD-07
**Success Criteria** (what must be TRUE):
  1. 输入中文旁白文本，Kokoro TTS 生成 WAV 音频文件，音质可接受（中文字词发音正确、语速自然）
  2. TTS 输出包含逐词时间戳（JSON word-level 帧号格式），字幕高亮与配音逐词同步
  3. 场景时长由 TTS 音频时长决定 — 配音 3.2 秒的场景精确对应 96 帧（30fps），无音画偏移
  4. 字幕组件渲染逐词高亮效果，支持底部居中和卡拉 OK 两种风格
  5. 背景音乐和转场音效与配音混合，配音响度优先（ducking），最终输出单轨音频
**Plans**: 4 plans
**UI hint**: yes

Plans:
- [x] 03-01-PLAN.md — TTS service with Kokoro FastAPI backend, config pivot from Ollama (AUD-01)
- [x] 03-02-PLAN.md — Whisper.cpp transcription with word-to-frame timestamp conversion (AUD-02, AUD-03)
- [x] 03-03-PLAN.md — SubtitleOverlay component with standard and karaoke modes (AUD-04)
- [x] 03-04-PLAN.md — AudioMixer with FFmpeg ducking, BGM, SFX pipeline (AUD-05, AUD-06, AUD-07)

### Phase 4: Intelligence
**Goal**: AI 能写脚本和选组件 — 输入技术主题，LLM 生成结构化脚本并自动选择合适的 Remotion 组件
**Depends on**: Phase 2
**Requirements**: INT-01, INT-02, INT-03
**Success Criteria** (what must be TRUE):
  1. 输入 "Ollama 本地部署指南" 等技术主题，LLM 输出 VideoScript JSON（包含 segments、narration、visualDescription、durationHint），Zod schema 验证通过
  2. 每个 Remotion 组件有 machine-readable 元数据（props schema、内容类型标签、示例用法），LLM 可读取
  3. LLM 根据脚本内容自动为每个 segment 选择组件和配置 props，输出 SceneList JSON，Zod schema 验证通过
**Plans**: 3 plans

Plans:
- [x] 04-01-PLAN.md — LlmClient + VideoScriptSchema + ScriptGenerator with Ollama structured output (INT-01)
- [x] 04-02-PLAN.md — Component catalog registry with Zod props schemas and prompt serialization (INT-02)
- [x] 04-03-PLAN.md — ComponentSelector with single-pass LLM selection and fallback logic (INT-03)

### Phase 5: One-Click Pipeline
**Goal**: 一键从主题到视频 — 单次调用完成 脚本生成 -> TTS -> 场景编排 -> 渲染 全流程，并支持多种视觉风格
**Depends on**: Phase 3, Phase 4
**Requirements**: INT-04, INT-05
**Success Criteria** (what must be TRUE):
  1. 单个 CLI 命令或 Skill 调用输入主题字符串，输出渲染完成的 MP4 视频文件，包含配音和字幕
  2. 管线各阶段可独立重运行（如只换配音不重生成脚本），中间产物持久化到 projects/{id}/ 目录
  3. 至少 3 种视觉风格模板可用（Apple Tech、Fast Code、Data Viz），切换风格只需修改一个配置参数
  4. 同一脚本在不同风格模板下渲染出的视频视觉差异明显（不同配色、字体、动画节奏）
**Plans**: 3 plans

Plans:
- [x] 05-01-PLAN.md — StyleRegistry with 3 visual style presets (Apple Tech, Fast Code, Data Viz) with Zod-validated token overrides (INT-05)
- [x] 05-02-PLAN.md — DynamicVideo composition with component map, SceneRenderer, TransitionSeries, and subtitle overlay (INT-04)
- [x] 05-03-PLAN.md — VideoPipeline orchestrator, CLI entry point, resume support, and Remotion programmatic render (INT-04, INT-05)

### Phase 6: Visual Effects
**Goal**: 视觉效果拉满 — 数据可视化图表、3D 场景、运动模糊、电影级光效、Lottie 动画全部可用
**Depends on**: Phase 2
**Requirements**: VIS-01, VIS-02, VIS-03, VIS-04, VIS-05
**Success Criteria** (what must be TRUE):
  1. BarChart、LineChart、PieChart 组件接受 JSON 数据输入，渲染带动画的图表（柱状图增长、折线图描绘、饼图展开）
  2. ThreeCanvas 集成 Three.js 3D 场景，至少一个 demo 渲染出旋转 3D 物体，渲染时间在可接受范围内（< 5 分钟/30 秒视频）
  3. @remotion/motion-blur 效果可应用于运动元素，视觉上呈现自然运动模糊
  4. @remotion/light-leaks 电影光效叠加层可用于任意场景，可调节强度和颜色
  5. @remotion/lottie 加载并渲染 Lottie JSON 动画文件，帧同步正确
**Plans**: 2 plans

Plans:
- [x] 06-01-PLAN.md — Install packages, build BarChart/LineChart/PieChart with Recharts, register in catalog (VIS-01) [DONE]
- [x] 06-02-PLAN.md — ThreeScene 3D, MotionBlurWrapper, LightLeakOverlay, LottieAnimation, demo compositions (VIS-02, VIS-03, VIS-04, VIS-05)
**UI hint**: yes

### Phase 7: Output
**Goal**: 视频可交付 — 多分辨率、多格式输出，M4 Pro 渲染性能优化到位
**Depends on**: Phase 5, Phase 6
**Requirements**: OUT-01, OUT-02, OUT-03, OUT-04, OUT-05
**Success Criteria** (what must be TRUE):
  1. 同一 composition 可渲染 1920x1080（16:9 教程）和 1080x1920（9:16 短视频），布局自动适配不溢出
  2. 1080p 渲染输出 H.264 MP4，CRF 18，30fps，文件大小和码率符合平台要求
  3. 4K (3840x2160) 渲染可完成，输出质量明显高于 1080p
  4. 支持导出 MP4、WebM、GIF 三种格式，每种格式可配置质量参数
  5. `npx remotion benchmark` 跑在 M4 Pro 上，识别最优并发数，1080p 30 秒视频渲染时间 < 3 分钟
**Plans**: 2 plans
**UI hint**: yes

Plans:
- [x] 07-01-PLAN.md — RenderProfile system, layout utilities, multi-format VideoPipeline, multi-resolution CLI, Root.tsx 9:16 composition (OUT-01, OUT-02, OUT-03, OUT-04)
- [x] 07-02-PLAN.md — BenchmarkRunner with concurrency sweep, responsive SceneRenderer, integration verification (OUT-05)

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7
Note: Phase 4 (Intelligence) and Phase 3 (Audio) can be partially parallelized since Phase 4 only depends on Phase 2, not Phase 3. Phase 6 (Visual Effects) also only depends on Phase 2. However, for clarity, execute sequentially unless parallel execution is explicitly configured.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 3/3 | Complete    | 2026-04-11 |
| 2. Scene Engine | 2/2 | Complete    | 2026-04-11 |
| 3. Audio Pipeline | 4/4 | Complete    | 2026-04-11 |
| 4. Intelligence | 3/3 | Complete    | 2026-04-12 |
| 5. One-Click Pipeline | 3/3 | Complete    | 2026-04-12 |
| 6. Visual Effects | 1/2 | Executing  | - |
| 7. Output | 2/2 | Complete   | 2026-04-12 |
