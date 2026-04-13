# Phase 11: Audio Pipeline Fix - Context

**Gathered:** 2026-04-13
**Status:** Ready for planning

<domain>
## Phase Boundary

修复音频管线的三个核心问题：(1) TimelineBuilder 在 CLI 上下文错误调用 staticFile() 导致音频时长匹配失败；(2) AudioMixer 已实现但从未被调用；(3) segment 间音频无过渡效果。

</domain>

<decisions>
## Implementation Decisions

### Audio Integration Approach
- AudioMixer 在 TTS 之后、Timeline 之前介入（per-segment 混音）
- BGM 通过 CLI 参数 `--bgm <path>` 指定，可选
- 音频淡入淡出时长 0.3 秒（9 frames at 30fps）
- staticFile 修复方案：直接用 path.resolve() 绝对路径

### Claude's Discretion
具体的 FFmpeg filter 参数调优、错误处理策略、以及测试用例设计。

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `AudioMixer` class (`src/pipeline/AudioMixer.ts`) — 完整的 FFmpeg 混音器，支持 BGM ducking、SFX、WAV header 解析。已实现但从未被调用。
- `getAudioDurationInSeconds` from `@remotion/media-utils` — 可接受绝对路径读取音频时长
- TtsService 返回 `TtsResult` 包含 `audioPath` 和 `durationSeconds`

### Established Patterns
- Pipeline stages 通过 artifact 文件（script.json, timing.json 等）实现 resume
- 每个阶段检查文件是否存在来决定 skip 还是执行
- FFmpeg 通过 `execFile`（非 exec）调用，避免 shell injection

### Integration Points
- `VideoPipeline.ts` Stage 2 (TTS) 生成 `audioTimings[]`，Stage 5 (Timeline) 消费
- `TimelineBuilder.build()` 在 Stage 5 被调用，接收 `SceneConfig[]`
- `DynamicVideo.tsx` 通过 `<Audio src={staticFile(audioPath)} />` 播放音频
- `run.ts` CLI 入口解析 `--bgm` 等参数

</code_context>

<specifics>
## Specific Ideas

- TimelineBuilder.build() 第 76 行需要把 `staticFile(config.audioPath)` 改成 `path.resolve(config.audioPath)` 或类似的绝对路径方案
- AudioMixer.mix() 接受单个 voiceoverPath + 可选 bgmPath，需要扩展为批量处理或 per-segment 调用
- 淡入淡出可以通过 FFmpeg `afade` filter 在 AudioMixer 中实现，或在 TtsService 后处理

</specifics>

<deferred>
## Deferred Ideas

- 自动配乐选择（BGM 智能匹配）延后
- 音频波形可视化组件延后

</deferred>
