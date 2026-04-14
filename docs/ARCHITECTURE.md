# 🏗️ 架构文档

## 系统概览

ContentFlow 是一个基于 Remotion 的 AI 视频生成系统。输入一个技术主题，系统自动生成结构化脚本（Ollama/Qwen）、合成配音（Kokoro TTS）、转录逐词时间戳（Whisper.cpp）、选择视觉组件、构建帧精确时间线，最终渲染为 MP4/WebM/GIF —— 全部在 Apple Silicon 上本地运行，不依赖云服务。

架构遵循**顺序管道模式**，共 7 个阶段，每个阶段产出经过 Zod 校验的 JSON 产物。渲染层使用 Remotion 的 `TransitionSeries` API 组合场景，包含帧精确动画、转场、字幕覆盖和音频同步。

## 组件图

```
┌──────────────┐     ┌──────────────┐     ┌───────────────────┐
│ CLI (run.ts) │────→│ VideoPipeline│────→│ ScriptGenerator   │
└──────────────┘     │  (编排器)     │────→│ TtsService        │
                     │              │────→│ WhisperTranscriber│
                     │              │────→│ AudioMixer        │
                     │              │────→│ ComponentSelector │
                     │              │────→│ TimelineBuilder   │
                     │              │────→│ StyleRegistry     │
                     └──────┬───────┘
                            │ inputProps
                            ▼
                     ┌──────────────┐
                     │ DynamicVideo │  ← Remotion 主组合
                     │  Composition │
                     └──────┬───────┘
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
       ┌────────────┐ ┌──────────┐ ┌──────────┐
       │SceneRenderer│ │Subtitle  │ │  Audio   │
       │(组件解析)   │ │Overlay   │ │(音频同步)│
       └──────┬─────┘ │(逐词字幕)│ └──────────┘
              │        └──────────┘
              ▼
       ┌────────────┐
       │componentMap│ → 28+ 组件
       └────────────┘
```

## 数据流

典型视频生成请求的数据流：

1. **CLI 调用** — `run.ts` 解析命令行参数（`--topic`、`--style`、`--profile` 等），构建 `PipelineRunConfig`
2. **阶段 1：脚本生成** — `ScriptGenerator` 向 Ollama 发送结构化请求，LLM 响应经 `VideoScriptSchema` 校验
3. **阶段 2：TTS 合成** — `TtsService` 将每段旁白发送到 TTS 服务，产出 WAV 文件
4. **阶段 3：Whisper 转录** — `WhisperTranscriber` 运行 whisper.cpp 提取逐词时间戳
5. **阶段 4：音频混合** — `AudioMixer` 通过 FFmpeg 混音、标准化、BGM 压缩
6. **阶段 5：组件选择** — `ComponentSelector` 将脚本和组件目录发送给 LLM，选择最佳组件并生成 props
7. **阶段 6：时间线构建** — `TimelineBuilder` 根据音频时长分配帧数，计算转场重叠
8. **阶段 7：视频渲染** — `VideoPipeline` 通过 `@remotion/renderer` 渲染最终视频

**断点续传**：每个阶段检测已有产物，存在则跳过（除非 `--force`）。

## 核心抽象

| 抽象 | 类型 | 位置 | 说明 |
|------|------|------|------|
| `VideoScript` | Zod Schema | `pipeline/schemas/` | 脚本数据契约：标题、主题、段落数组 |
| `SceneList` | Zod Schema | `pipeline/schemas/` | 组件-段落映射：场景数组 |
| `FrameAllocationResult` | Zod Schema | `pipeline/TimelineBuilder.ts` | 逐场景帧分配 + 总帧数 |
| `VideoPipeline` | Class | `pipeline/VideoPipeline.ts` | 管道编排器，串联 7 个阶段 |
| `DynamicVideo` | React 组件 | `compositions/DynamicVideo.tsx` | Remotion 主组合 |
| `SceneRenderer` | React 组件 | `compositions/SceneRenderer.tsx` | 组件名 → React 组件解析 |
| `StyleRegistry` | Class | `styles/registry.ts` | 风格预设注册表 |
| `LlmClient` | Class | `pipeline/LlmClient.ts` | Ollama REST API 封装 |

## 目录结构

```
src/
├── components/new/       # 28+ 视频组件 + 50+ SVG 图标
│   ├── index.ts          # 桶导出
│   ├── componentCatalog.ts # 组件注册表（含 Zod Schema）
│   ├── Icons.tsx         # 50+ SVG 图标
│   └── *.tsx             # 各组件实现
├── compositions/         # Remotion 编排层
│   ├── DynamicVideo.tsx  # 主组合：TransitionSeries + 字幕 + 音频
│   ├── SceneRenderer.tsx # 组件名解析 + StyleContext
│   └── componentMap.ts   # 字符串 → 组件映射
├── pipeline/             # 7 阶段视频生成管道
│   ├── run.ts            # CLI 入口
│   ├── VideoPipeline.ts  # 管道编排器
│   ├── ScriptGenerator.ts
│   ├── TtsService.ts
│   ├── WhisperTranscriber.ts
│   ├── AudioMixer.ts
│   ├── ComponentSelector.ts
│   ├── TimelineBuilder.ts
│   └── schemas/          # Zod 数据契约
├── styles/               # 动态主题系统
│   ├── registry.ts       # StyleRegistry + useStyleTokens Hook
│   ├── apple-tech.ts     # Apple 风格预设
│   ├── fast-code.ts      # 开发者风格预设
│   ├── data-viz.ts       # 数据可视化预设
│   └── anime-cozy.ts     # 动漫温馨预设
├── design-system/        # 静态设计令牌（组件默认值）
│   ├── tokens.ts         # 颜色、字体、尺寸、间距
│   └── animations.ts     # Spring 预设、入场动画
└── config/               # 渲染配置
    ├── index.ts          # ProjectConfig 定义
    └── render-profiles.ts # 4 种渲染预设
```

## 设计决策

- **`design-system/` vs `styles/`**：前者是静态默认值，后者是动态主题覆盖。组件在 Studio 中可独立运行，同时支持管道驱动的风格切换。
- **`compositions/` 独立于 `components/`**：编排层是 Remotion 特有的（TransitionSeries、Audio），组件是纯视觉 React 组件，不感知管道。
- **`pipeline/schemas/`**：所有管道数据契约集中管理，每个阶段边界都有对应的 Zod Schema。
