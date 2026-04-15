# 🚀 快速开始

## 环境要求

- **Node.js** >= 18（推荐 v22 LTS）
- **npm** >= 10
- **Git**
- **Ollama**（AI 管道必需，用于脚本生成和组件选择）
- **FFmpeg**（音频处理必需）

完整 AI 管道还需要：
- [Ollama](https://ollama.com/) 已安装并拉取模型（如 `ollama pull qwen3:8b`）
- TTS 后端（三选一）：Edge TTS（默认）、Kokoro TTS、VoxCPM2

## 安装

```bash
git clone https://github.com/clear2x/ContentFlow.git
cd ContentFlow
npm install
```

验证安装：

```bash
npm run lint
```

输出无错误即表示环境就绪。

## 首次运行

启动 Remotion Studio：

```bash
npm run dev
```

打开 `http://localhost:3000`，浏览所有组件 Demo，交互式预览和逐帧拖动。

渲染单个组合为 MP4：

```bash
npx remotion render src/index.ts DemoHeroTitle out/video.mp4
```

## 生成 AI 视频

### 1. 安装 LLM（必需）

```bash
# 安装 Ollama — https://ollama.com/download
# 拉取脚本生成模型
ollama pull qwen3:8b
```

### 2. 安装 TTS 后端（三选一）

```bash
# 选项 A: Edge TTS（默认，在线，开箱即用）
pip install edge-tts

# 选项 B: Kokoro TTS（本地 FastAPI 服务）
pip install kokoro-fastapi && python -m kokoro_fastapi

# 选项 C: VoxCPM2（本地 CLI，支持 Voice Design，推荐 Apple Silicon）
pip install voxcpm
```

### 3. 生成视频

```bash
# 使用默认 Edge TTS
npx tsx src/pipeline/run.ts \
  --topic "Ollama 本地部署指南" \
  --style apple-tech

# 使用 VoxCPM2 后端 + 动漫风格
npx tsx src/pipeline/run.ts \
  --topic "AI Agent 调研" \
  --source "./report.pdf" \
  --style anime-cozy \
  --tts-backend voxcpm

# 自定义 Voice Design 声线描述
npx tsx src/pipeline/run.ts \
  --topic "React 入门教程" \
  --style anime-cozy \
  --tts-backend voxcpm \
  --tts-voice "warm young female voice, cheerful and energetic"
```

## 常见问题

| 问题 | 解决方案 |
|------|---------|
| 端口 3000 被占用 | `npx remotion studio --port=3001` |
| TypeScript 报错 | 确认 Node.js >= 18，删除 `node_modules` 重新 `npm install` |
| Ollama 未运行 | 启动 Ollama 应用或运行 `ollama serve` |
| `tsx` 未找到 | `npm install -g tsx` |

## 下一步

- [架构文档](ARCHITECTURE.md) — 系统架构、组件图、数据流
- [配置文档](CONFIGURATION.md) — 环境变量、配置文件、风格预设
- [开发指南](DEVELOPMENT.md) — 本地开发、代码规范、测试
