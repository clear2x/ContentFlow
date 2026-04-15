<div align="center">

# 🎬 ContentFlow

**AI 驱动的技术教程视频生成引擎**

基于 [Remotion](https://remotion.dev) 的专业视频组件库 + AI 自动化管道，
输入一个技术主题，自动生成脚本 → 配音 → 视觉组件 → 渲染输出 FilmStorm 级别的高质量视频。

[![Remotion 4.0](https://img.shields.io/badge/Remotion-4.0.448-007AFF?style=flat-square&logo=remotion)](https://remotion.dev)
[![React 19](https://img.shields.io/badge/React-19.2.3-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![Vitest](https://img.shields.io/badge/Tests-235%20%E2%9C%85-6DA13F?style=flat-square&logo=vitest)](https://vitest.dev)

[English](README_EN.md) · [快速开始](#-快速开始) · [组件一览](#-组件一览-28) · [视频管道](#-ai-视频生成管道) · [贡献指南](CONTRIBUTING.md)

</div>

---

## ✨ 核心特性

| 特性 | 说明 |
|------|------|
| 🎨 **28+ 专业视频组件** | HeroTitle、CodeTerminal、FeatureGrid、BarChart、PieChart、ProcessFlow 等开箱即用 |
| 🤖 **7 阶段 AI 管道** | 主题 → 脚本 → TTS → 转录 → 组件选择 → 时间线 → 渲染，全自动化 |
| 🎭 **4 套风格预设** | Apple Tech（极简黑）、Fast Code（开发者）、Data Viz（数据可视化）、Anime Cozy（动漫温馨） |
| 🖼️ **50+ SVG 图标** | 基于 Heroicons + Lucide，商用免费，告别 Emoji |
| 🎙️ **本地 TTS 配音** | 支持 Edge TTS、Kokoro TTS、VoxCPM2，中英双语声线，支持语音克隆 |
| 📝 **逐词字幕同步** | Whisper.cpp 转录 → 逐词时间戳 → 卡拉OK式字幕覆盖 |
| 🎬 **专业转场动画** | Fade、Slide、LightSweep、ZoomBlur、CurtainReveal 等 5+ 种转场 |
| 📊 **数据可视化** | 基于 Recharts 的 BarChart、LineChart、PieChart + CausalGraph、KnowledgeWeb |
| 🏗️ **Three.js 3D 场景** | 通过 @remotion/three 支持 3D 内容 |
| 🎞️ **帧精确动画** | 所有动画基于 `useCurrentFrame()` + `spring()`，无 CSS 动画闪烁 |
| 📄 **文档输入** | 支持 PDF、DOCX、纯文本作为脚本来源 |
| 🔌 **完全本地运行** | M4 Pro 48G 本地渲染，不依赖云服务 |

---

## 📸 效果展示

<table>
<tr>
<td align="center"><b>Apple Tech 风格</b></td>
<td align="center"><b>Anime Cozy 风格</b></td>
</tr>
<tr>
<td>

**深色极简 + 蓝色主色调**

- 背景 `#000000`
- 主色 `#007AFF`
- 大字体 Hero 标题
- 专业数据图表

</td>
<td>

**温馨动漫 + 樱花粉主色调**

- 背景 `#FFF8F0` 奶油白
- 主色 `#FF8BA7` 樱花粉
- 浮动星光粒子装饰
- 圆润大圆角卡片

</td>
</tr>
</table>

---

## 🚀 快速开始

### 一键安装（交互式）

```bash
git clone https://github.com/clear2x/ContentFlow.git
cd ContentFlow
bash scripts/setup.sh
```

安装脚本会交互式引导你完成：

1. **选择你的 AI Agent** — Claude Code / Codex / 其他
2. **选择安装范围** — 全局（`~/.claude/skills/`）或当前项目（`.claude/skills/`）
3. **自动安装** — Node.js 依赖、Python TTS 后端、语音模型、FFmpeg 检查

安装完成后，你的 Agent 自动获得视频生成技能。

### 三种使用方式

安装后，直接告诉你的 Agent：

**场景一：给定主题**
```
请帮我生成一个关于 "Rust vs Go 性能对比" 的技术教程视频
```
Agent 自动调研主题 → 生成脚本 → 调用 ContentFlow 技能生成视频。

**场景二：给定网页链接**
```
请帮我生成一个关于 "https://example.com/rust-guide" 的技术教程视频
```
Agent 读取网页内容 → 结合调研 → 生成脚本 → 生成视频。

**场景三：给定文件**
```
请帮我根据 ./report.pdf 生成一个技术教程视频
```
Agent 读取文件内容（支持 .pdf/.docx/.txt/.md）→ 生成脚本 → 生成视频。

### 手动 CLI

不通过 Agent，也可以直接用 CLI：

```bash
# 完整管道
npx tsx src/cli/index.ts generate --topic "Rust vs Go" --style apple-tech

# 从文件生成
npx tsx src/cli/index.ts generate --topic "AI 调研" --source ./report.pdf

# 单独调用某个技能
npx tsx src/cli/index.ts tts --text "你好世界" --output hello.wav
npx tsx src/cli/index.ts scenes --script script.json --output scenes.json
npx tsx src/cli/index.ts render --project ./projects/my-project

# 查看所有技能
npx tsx src/cli/index.ts help
```

### TTS 语音后端

| 后端 | 安装 | 特点 |
|------|------|------|
| Edge TTS（默认） | `pip install edge-tts` | 在线，开箱即用，微软神经语音 |
| Kokoro TTS | `pip install kokoro-fastapi` | 本地 FastAPI 服务 |
| VoxCPM2 | `pip install voxcpm` | 本地 CLI，支持 Voice Design 语音设计 |

### 预览组件

```bash
npm run dev
```

打开 `http://localhost:3000`，在 Remotion Studio 中浏览所有组件 Demo。

---

## 🧩 组件一览（28+）

### 📝 标题与文本

| 组件 | 用途 | 亮点 |
|------|------|------|
| **HeroTitle** | 开场标题 | 揭示动画 + 光晕扫描 + 浮动粒子 |
| **SectionTitle** | 章节标题 | 章节编号 + 进度条 |
| **TypewriterText** | 打字机效果 | 逐字揭示 |
| **CommentBubble** | 对话气泡 | 头像 + 气泡动画 |
| **SubtitleOverlay** | 字幕覆盖 | 逐词同步 / 卡拉OK模式 |

### 📊 数据与图表

| 组件 | 用途 | 亮点 |
|------|------|------|
| **BarChart** | 柱状图 | 生长动画 + 数值标签 |
| **LineChart** | 折线图 | 渐进式路径绘制 |
| **PieChart** | 饼图 | 弹簧展开 + 百分比标签 |
| **DataTable** | 数据表格 | 斑马纹 + 行入场动画 |
| **MetricCard** | 数据指标 | 数字滚动计数 |
| **CausalGraph** | 因果关系图 | 节点连线 + 动画边 |
| **KnowledgeWeb** | 知识图谱 | 中心辐射布局 |
| **EvolutionTree** | 演进树 | 版本时间线 |

### 🃏 卡片与布局

| 组件 | 用途 | 亮点 |
|------|------|------|
| **FeatureGrid** | 特性网格 | Icon + 标题 + 描述卡片 |
| **FeatureCard** | 特性卡片 | 独立卡片组件 |
| **ComparisonCards** | 对比卡片 | 左右对比 + 高亮 |
| **AnimatedList** | 动画列表 | 交错入场 + 勾选动画 |
| **ProductIntro** | 产品介绍 | 全屏产品展示 |
| **HighlightQuote** | 高亮引用 | 强调引言 |
| **DataHighlight** | 数据标注 | 强调数据点 |

### 🔧 流程与架构

| 组件 | 用途 | 亮点 |
|------|------|------|
| **ProcessFlow** | 流程图 | 步骤状态 + 进度条 |
| **CodeTerminal** | 代码终端 | macOS 风格 + 逐行打字 + 语法高亮 |

### 🎨 视觉特效

| 组件 | 用途 | 亮点 |
|------|------|------|
| **Transitions** | 场景转场 | Fade / Slide / LightSweep / ZoomBlur / CurtainReveal |
| **ThreeScene** | 3D 场景 | Three.js via @remotion/three |
| **MotionBlurWrapper** | 运动模糊 | CameraMotionBlur 特效 |
| **LightLeakOverlay** | 光泄漏 | 电影级光效 |
| **LottieAnimation** | Lottie 动画 | JSON 动画播放 |
| **AnimeDecorOverlay** | 动漫装饰 | 浮动星光 + 散景光斑 |

### 🖼️ 图标库（50+）

基于 [Heroicons](https://heroicons.com/)（MIT）和 [Lucide](https://lucide.dev/)（ISC），商用免费。

```tsx
import { Zap, Lock, Computer, Shield, Bot } from './components/new/Icons';

<Zap size={24} color="#007AFF" strokeWidth={2} />
```

---

## 🛠️ AI 视频生成管道

ContentFlow 的核心是一个 **7 阶段顺序管道**，每个阶段产出经过 Zod 校验的 JSON 产物：

```
┌──────────────┐    ┌──────────────┐    ┌───────────────────┐
│ 1️⃣ 脚本生成    │───→│ 2️⃣ TTS 合成    │───→│ 3️⃣ Whisper 转录    │
│ ScriptGenerator│    │ TtsService   │    │ WhisperTranscriber│
│ (Ollama/Qwen) │    │(Kokoro/Edge/ │    │ (whisper.cpp)     │
│               │    │  VoxCPM2)    │    │                   │
└──────────────┘    └──────────────┘    └───────────────────┘
                                                │
┌──────────────┐    ┌──────────────┐    ┌───────────────────┐
│ 6️⃣ 时间线构建  │←───│ 5️⃣ 组件选择    │←───│ 4️⃣ 音频混合       │
│ TimelineBuilder│    │ComponentSelector│   │ AudioMixer        │
│ (帧精确分配)   │    │ (LLM+Catalog) │    │ (FFmpeg)          │
└──────────────┘    └──────────────┘    └───────────────────┘
        │
        ▼
┌──────────────┐
│ 7️⃣ 视频渲染    │
│ VideoPipeline │
│ (Remotion)    │
└──────────────┘
```

### 管道产物

每个阶段产出带 Zod 校验的 JSON 文件：

| 阶段 | 产物 | 格式 |
|------|------|------|
| 脚本生成 | `script.json` | `{ title, topic, segments: [...] }` |
| TTS 合成 | `audio/segment-*.wav` + `timing.json` | WAV + JSON |
| Whisper 转录 | `audio/words/segment-*-words.json` | 逐词时间戳 |
| 音频混合 | `audio/mixed.json` | 混音配置 |
| 组件选择 | `scenes.json` | `{ scenes: [{ componentName, props }] }` |
| 时间线 | `timeline.json` | 帧分配 + 总帧数 |
| 渲染 | `video.mp4` | MP4 / WebM / GIF |

### 断点续传

管道自动检测已有产物，跳过已完成阶段。使用 `--force` 强制重跑所有阶段。

---

## 🎨 风格系统

4 套精心设计的视觉预设：

| 预设 | 风格 | 背景 | 主色 | 适用场景 |
|------|------|------|------|---------|
| `apple-tech` | Apple 极简 | `#000000` 纯黑 | `#007AFF` 蓝 | 科技产品、技术教程 |
| `fast-code` | 开发者风格 | `#0D1117` GitHub 黑 | `#39D353` 绿 | 编程教程、代码演示 |
| `data-viz` | 数据可视化 | `#FAFAFA` 浅灰 | `#FF6B00` 橙 | 数据分析、报告展示 |
| `anime-cozy` | 动漫温馨 | `#FFF8F0` 奶油白 | `#FF8BA7` 樱花粉 | 轻松科普、入门教程 |

```tsx
// 通过 --style 参数选择
npx tsx src/pipeline/run.ts --topic "..." --style anime-cozy
```

所有组件通过 `useStyleTokens()` Hook 动态读取风格令牌，无需硬编码颜色。

---

## 🏗️ 项目架构

```
ContentFlow/
├── src/
│   ├── components/new/     # 28+ 视频组件 + 50+ 图标
│   ├── compositions/       # Remotion 编排层
│   ├── pipeline/           # 7 阶段 AI 管道
│   ├── styles/             # 4 套风格预设
│   ├── design-system/      # 设计令牌 + 动画预设
│   ├── config/             # 渲染配置 + 渲染预设
│   └── scenes/demo/        # Demo 组合
├── projects/               # 管道生成的项目产物
├── docs/                   # 详细文档
├── CLAUDE.md               # Claude Code 开发指南
└── LICENSE                 # MIT 许可证
```

详见 [架构文档](docs/ARCHITECTURE.md)。

---

## 📐 开发指南

### 常用命令

```bash
npm run dev          # 🖥️ 启动 Remotion Studio 预览
npm run build        # 📦 打包用于生产渲染
npm run lint         # 🔍 ESLint + TypeScript 类型检查
npm run test         # 🧋试行全部测试 (235 tests)
npm run test:watch   # 👀 测试监听模式
npm run upgrade      # ⬆️ 升级 Remotion 全家桶
```

### 创建新组件

```tsx
// src/components/new/MyComponent.tsx
import { useCurrentFrame, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export const MyComponent: React.FC = () => {
  const frame = useCurrentFrame();
  const { colors, fonts, sizes } = useStyleTokens();

  const opacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: colors.background }}>
      <div style={{ opacity, color: colors.text, fontSize: sizes.h1 }}>
        Hello ContentFlow!
      </div>
    </AbsoluteFill>
  );
};
```

### 动画准则

| ✅ 推荐 | ❌ 禁止 |
|---------|---------|
| `useCurrentFrame()` | CSS `@keyframes` |
| `spring()` | Tailwind `animate-*` |
| `interpolate()` | Framer Motion |
| Remotion easing 函数 | `setTimeout` / `setInterval` |

> Remotion 逐帧渲染模式下，CSS 动画会导致闪烁。始终使用 Remotion 的帧驱动 API。

---

## 🤖 AI Agent 技能包

ContentFlow 打包为通用技能，任何 AI Agent（Claude Code、Codex、OpenClaw 等）都能使用。

### 一键安装

```bash
bash scripts/setup.sh
```

### 技能列表

| 技能 | 命令 | 说明 |
|------|------|------|
| 完整管道 | `npx tsx src/cli/index.ts generate --topic "xxx"` | Topic → 视频 |
| TTS 合成 | `npx tsx src/cli/index.ts tts --text "你好"` | 文本 → 语音 |
| 音频转录 | `npx tsx src/cli/index.ts transcribe --input audio.wav` | WAV → 逐词时间戳 |
| 音频混合 | `npx tsx src/cli/index.ts mix --project ./dir` | 混音 + BGM |
| 场景生成 | `npx tsx src/cli/index.ts scenes --script script.json` | 脚本 → 场景列表 |
| 时间线 | `npx tsx src/cli/index.ts timeline --scenes scenes.json` | 场景 → 帧时间线 |
| 视频渲染 | `npx tsx src/cli/index.ts render --project ./dir` | 时间线 → MP4 |

### Agent 使用模式

Agent 可以用**自己的大模型**做调研和脚本生成，然后调用 ContentFlow 技能处理 Agent 做不了的事：

```
Agent (Claude/Codex/OpenClaw)
  ├── 大模型调研 topic        ← Agent 自己做
  ├── 生成 script.json        ← Agent 自己做（参考 skills/schemas/script-schema.json）
  └── 调用 ContentFlow 技能  ← Agent 调用 CLI
        ├── tts               文本 → 语音
        ├── transcribe        语音 → 时间戳
        ├── scenes            脚本 → 视觉组件
        ├── timeline          组件 → 帧分配
        └── render            帧分配 → MP4 视频
```

所有技能说明在 [`skills/`](skills/README.md) 目录下，Agent 读取即可理解如何使用。

---

## 🧪 测试

```bash
npm run test                              # 运行全部测试
npx vitest run src/pipeline/__tests__/    # 只运行管道测试
npx vitest run --coverage                 # 生成覆盖率报告
```

235 个测试覆盖管道各阶段、组件 Schema、风格注册表、渲染预设等。详见 [测试文档](docs/TESTING.md)。

---

## 🛣️ 路线图

- [ ] 📱 短视频支持（9:16 竖屏，抖音/小红书）
- [ ] 🌐 Web UI 可视化编辑器
- [x] 🔊 VoxCPM2 TTS 后端（Voice Design + 语音克隆）
- [ ] 🔊 更多 TTS 声线（Qwen3-TTS 本地）
- [ ] 🎥 多机位 / 多角色播客视频
- [ ] 🌍 多语言支持（英文、日文）
- [ ] ☁️ 云渲染支持（Lambda / Cloud Run）
- [ ] 📦 NPM 组件包独立发布

---

## 🤝 贡献

欢迎贡献！请阅读 [贡献指南](CONTRIBUTING.md)。

```bash
# 1. Fork 并克隆
git clone https://github.com/your-username/ContentFlow.git

# 2. 创建特性分支
git checkout -b feat/my-awesome-feature

# 3. 开发并测试
npm run lint && npm run test

# 4. 提交 PR
```

---

## 📄 许可证

[MIT License](LICENSE) © 2026 ContentFlow

### 致谢

- [Remotion](https://remotion.dev) — React 视频渲染引擎
- [Recharts](https://recharts.org) — React 图表库
- [Heroicons](https://heroicons.com) — SVG 图标（MIT）
- [Lucide](https://lucide.dev) — SVG 图标（ISC）
- [Ollama](https://ollama.com) — 本地 LLM 运行时
- [Whisper.cpp](https://github.com/ggerganov/whisper.cpp) — 语音转录
- [Kokoro TTS](https://huggingface.co/hexgrad/Kokoro-82M) — 轻量 TTS

---

<div align="center">

**如果觉得有用，请给个 ⭐ Star！**

</div>
