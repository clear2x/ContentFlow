# Requirements: CreatorOS v1.2

**Defined:** 2026-04-13
**Core Value:** Remotion 能力的全面运用 — 让 AI 一键生成专业级视频

## v1.2 Requirements

### 音频管线修复 (AUDIO)

- [ ] **AUDIO-01**: TimelineBuilder 使用绝对文件路径读取音频时长，而非在 CLI 上下文调用 staticFile()
- [ ] **AUDIO-02**: AudioMixer 接入 VideoPipeline 管线，实现背景音乐混入和音量标准化
- [ ] **AUDIO-03**: 每个 segment 的音频之间添加淡入淡出过渡，避免生硬切换

### 双人播客配音 (PODCAST)

- [ ] **PODCAST-01**: TtsService 支持多角色语音，每个 segment 根据说话人（host_male / host_female）选择不同声音合成
- [ ] **PODCAST-02**: ScriptGenerator 生成播客风格脚本 — 对话式交替发言、观点碰撞、有互动感，而非单人旁白
- [ ] **PODCAST-03**: 视频中显示当前说话人标识（头像/名字），视觉上区分两位主持人

### 内容深度提升 (CONTENT)

- [ ] **CONTENT-01**: 脚本系统提示词支持 5-10 分钟视频，segment 数量增加到 20-40 个
- [ ] **CONTENT-02**: 每个 segment 内容更深入，包含具体例子、代码演示、数据对比，而非表面介绍
- [ ] **CONTENT-03**: 支持从文档/URL 提取内容作为脚本素材（已有 --source/--source-url 参数，需确保端到端可用）

### 视觉质量优化 (VISUAL)

- [ ] **VISUAL-01**: ComponentSelector 的 props 生成 prompt 更精细，消除 fallback 场景（如 MetricCard value=0）
- [ ] **VISUAL-02**: 脚本 schema 包含具体排版指令（标题内容、数据值、代码片段），驱动组件显示真实内容
- [ ] **VISUAL-03**: 连续场景避免使用同一组件，增加组件组合和视觉变化

## Out of Scope

| Feature | Reason |
|---------|--------|
| 云端 TTS 服务 | 项目约束要求本地优先，Kokoro 已满足需求 |
| 实时语音合成 | 离线渲染管线，不需要实时 |
| 自动配乐选择 | BGM 由用户指定，暂不做智能匹配 |
| 视频字幕样式自定义 | SubtitleOverlay 已有基础功能，样式定制延后 |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUDIO-01 | Phase 11 | Pending |
| AUDIO-02 | Phase 11 | Pending |
| AUDIO-03 | Phase 11 | Pending |
| PODCAST-01 | Phase 12 | Pending |
| PODCAST-02 | Phase 12 | Pending |
| PODCAST-03 | Phase 14 | Pending |
| CONTENT-01 | Phase 13 | Pending |
| CONTENT-02 | Phase 13 | Pending |
| CONTENT-03 | Phase 13 | Pending |
| VISUAL-01 | Phase 14 | Pending |
| VISUAL-02 | Phase 13 | Pending |
| VISUAL-03 | Phase 14 | Pending |

**Coverage:**
- v1.2 requirements: 12 total
- Mapped to phases: 12/12
- Unmapped: 0

---
*Requirements defined: 2026-04-13*
*Last updated: 2026-04-13 after roadmap creation*
