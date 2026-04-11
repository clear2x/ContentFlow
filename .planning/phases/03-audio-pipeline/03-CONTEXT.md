# Phase 3: Audio Pipeline - Context

**Gathered:** 2026-04-11
**Status:** Ready for planning

<domain>
## Phase Boundary

视频有声音 — 从文字生成配音、字幕、背景音乐和音效，所有音频正确同步到视觉时间线。本阶段交付：Ollama TTS 集成（Kokoro 模型）、Whisper.cpp 逐词时间戳、SubtitleOverlay 字幕组件（双模式）、FFmpeg 音频混音管线、背景音乐和音效系统。

</domain>

<decisions>
## Implementation Decisions

### TTS 集成策略
- 主力 TTS 模型：Kokoro（82M 轻量级，config 已预设 model: "kokoro"）。先测试中文质量，不够好再切 Qwen3-TTS
- 逐词时间戳：TTS 生成音频后用 Whisper.cpp 做强制对齐，输出 word-level timestamps（AUD-02）
- TTS 调用方式：Ollama REST API（localhost:11434/api/generate），Node.js fetch 调用，输出保存为 WAV
- TTS 生成时机：Remotion 渲染前的预生成步骤，独立 Node.js 脚本，不在 React 组件内调用

### 字幕与配音同步
- 时间戳格式：JSON word-level，每个词带 start/end 帧号，比 SRT 更灵活，直接用于 Remotion 帧驱动
- 字幕渲染风格：双模式 — 底部居中（标准）+ 卡拉 OK（逐词高亮变色），通过 prop 切换
- 字幕字体：Noto Sans SC，与 Phase 1 CJK 字体一致，已加载
- 字幕组件 API：SubtitleOverlay 组件，接受 captions prop（word 数组 + 时间戳），用 useCurrentFrame() 驱动高亮，与 @remotion/captions 类型兼容

### 音频混音管线
- 混音工具：FFmpeg CLI（系统已安装），用 child_process 调用 ffmpeg 混音，输出单轨 WAV
- Ducking 行为：自动 ducking — 配音活跃时音乐自动降音（-15dB），配音结束后渐回，阈值和幅度可配置
- 背景音乐来源：内置 royalty-free 音乐，放在 public/assets/audio/music/，3-5 首不同风格
- 音效系统：预设音效库（whoosh/click/pop），放在 public/assets/audio/sfx/，转场组件按类型自动匹配

### 音频文件组织与管线集成
- 生成音频存储路径：projects/{id}/audio/，与现有 PipelineConfig.audioDir 一致
- 文件命名约定：{sceneId}_{type}.{ext}（如 hero_voiceover.wav, hero_subtitles.json）
- 与 TimelineBuilder 集成：直接复用 — TTS 生成的音频路径传入 SceneConfig.audioPath
- Whisper.cpp 安装：@remotion/install-whisper-cpp（官方 Remotion 包，Metal 加速）

### Claude's Discretion
- TTS 服务的具体封装层级和错误处理策略
- SubtitleOverlay 组件的动画细节（淡入、位置偏移等）
- FFmpeg 混音命令的具体参数（采样率、比特率、编码器）
- Ducking 的具体时间窗口和渐变曲线
- 背景音乐和音效文件的具体选择和来源

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- src/pipeline/TimelineBuilder.ts — 音频驱动场景时长分配，已支持 audioPath + min/max duration
- src/config/index.ts — ProjectConfig 包含 TTSConfig（model: "kokoro", backend: "ollama", ollamaBaseUrl）
- @remotion/captions (4.0.448) — 已安装，提供 caption 数据类型、parseCaptions、serializeCaptions
- @remotion/media-utils (4.0.448) — 已安装，提供 getAudioDurationInSeconds、visualizeAudio
- src/design-system/tokens.ts — COLORS、FONTS（Noto Sans SC 已配置）
- src/design-system/animations.ts — SPRING_PRESETS、entrance animations

### Established Patterns
- FPS = 30，1920x1080
- 场景组件包裹在 AbsoluteFill 中
- Composition 注册在 Root.tsx
- Zod schemas 用于数据验证（TimelineBuilder 已使用）
- Vitest 用于单元测试（src/pipeline/__tests__/）

### Integration Points
- src/pipeline/ — 管线工具目录（TTS 服务、混音器应放这里）
- src/components/new/ — SubtitleOverlay 组件位置
- src/config/index.ts — TTSConfig 已定义，可能需要扩展
- public/assets/audio/ — 音频资源目录（音乐、音效）
- Root.tsx — 字幕 demo composition 注册点

</code_context>

<specifics>
## Specific Ideas

- ROADMAP 要求：TTS 生成 WAV 音频 + 逐词时间戳 + 场景时长由音频驱动 + 字幕逐词高亮 + 音频混音
- 成功标准 3：配音 3.2 秒 = 96 帧（30fps），无音画偏移 — TimelineBuilder 已支持此计算
- 成功标准 4：字幕支持底部居中和卡拉 OK 两种风格
- 成功标准 5：背景音乐 + 转场音效 + 配音混合，配音响度优先（ducking）
- 需要先安装 TTS 模型到 Ollama（当前无 TTS 模型）
- 需要安装 @remotion/install-whisper-cpp（当前未安装）

</specifics>

<deferred>
## Deferred Ideas

- 多风格模板的音乐自动匹配 — 等 Phase 5 (One-Click Pipeline)
- AI 生成音乐 — 需要额外工具链，v2 考虑
- 语音克隆 — Qwen3-TTS 支持，但当前不需要
- 实时音频预览 — 当前为预生成模式

</deferred>
