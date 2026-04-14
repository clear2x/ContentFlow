# Phase 12: Podcast Voice System - Context

**Gathered:** 2026-04-13
**Status:** Ready for planning

<domain>
## Phase Boundary

实现双人播客配音系统：(1) TtsService 根据说话人选择不同声音；(2) ScriptGenerator 生成播客风格的对话式脚本，两位主持人交替发言。

</domain>

<decisions>
## Implementation Decisions

### 语音分配
- 男性主持人使用 `zm_yunjian` 声音（Kokoro TTS）
- 女性主持人使用 `zf_xiaobei` 声音（Kokoro TTS）
- 说话人字段为 `speaker?: "host_male" | "host_female"`，附加在 Segment schema 上

### 脚本格式
- 脚本系统提示词改为播客风格：对话式交替、观点碰撞、互动感
- 每个 segment 的 narration 前缀带有说话人标识（如 "男：" / "女："），LLM 生成时标注
- speaker 字段由 LLM 在脚本生成时决定，不后处理

### TTS 集成
- TtsService.synthesize() 已支持 `options.voice` 参数覆盖默认声音
- Pipeline 在 TTS 阶段根据 segment 的 speaker 字段选择对应 voice
- 无 speaker 字段时使用默认声音（向后兼容）

### Claude's Discretion
- 具体的播客系统提示词措辞和格式
- 测试用例设计

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `TtsService.synthesize(text, { voice })` — 已支持 voice 参数覆盖（line 168）
- `ScriptGenerator.buildSystemPrompt()` — 可扩展为播客风格提示词
- `SegmentSchema` — Zod schema，需添加可选 `speaker` 字段
- `VideoPipeline` Stage 2 (TTS) — 循环调用 `ttsService.synthesize()`，可在此注入 voice 选择

### Integration Points
- `ScriptGenerator.generate()` 返回 `VideoScript.segments[]`，每个 segment 需要新增 `speaker` 字段
- `VideoPipeline.ts` TTS 阶段（Stage 2）读取 `segment` 信息，需要传递 speaker 到 voice 映射
- `TtsService` 的 `options.voice` 已存在，只需在 pipeline 中根据 speaker 选择 voice

### Voice Mapping
```typescript
const SPEAKER_VOICE_MAP: Record<string, string> = {
  host_male: "zm_yunjian",
  host_female: "zf_xiaobei",
};
```

</code_context>

<specifics>
## Specific Ideas

- SegmentSchema 添加 `speaker: z.enum(["host_male", "host_female"]).optional()`
- VideoScriptSchema 添加 `speakers?: z.object({ male: z.string(), female: z.string() }).optional()` 描述两位主持人
- ScriptGenerator 添加 `podcastMode?: boolean` 选项，切换到播客风格提示词
- Pipeline TTS 阶段：`const voice = SPEAKER_VOICE_MAP[segment.speaker] ?? config.voice`

</specifics>

<deferred>
## Deferred Ideas

- 主持人头像和名字视觉标识（Phase 14: PODCAST-03）
- 主持人角色自定义（名字、人设）

</deferred>
