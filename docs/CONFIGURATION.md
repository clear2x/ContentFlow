# ⚙️ 配置文档

## 配置文件

主配置文件：`src/config/index.ts`，导出 `ProjectConfig` 接口和 `defaultConfig` 默认值。

### 配置结构

```typescript
interface ProjectConfig {
  project: { name: string; version: string };
  render: RenderConfig;    // 视频渲染参数
  pipeline: PipelineConfig; // 管道输出目录
  tts: TTSConfig;          // TTS 服务配置
  llm: LLMConfig;          // LLM 服务配置
}
```

### 默认值

| 分类 | 配置项 | 默认值 | 说明 |
|------|--------|--------|------|
| **渲染** | `width` | `1920` | 视频宽度 |
| | `height` | `1080` | 视频高度 |
| | `fps` | `30` | 帧率 |
| | `codec` | `"h264"` | 视频编码 |
| | `crf` | `18` | 质量系数（越小越好） |
| | `audioBitrate` | `"320k"` | 音频比特率 |
| **管道** | `outputDir` | `"projects"` | 产物目录 |
| **TTS** | `backend` | `"voxcpm"` | TTS 后端（`voxcpm` / `edge` / `kokoro`） |
| | `voice` | `"gentle young male voice, warm and clear"` | 默认声线（VoxCPM voice design 描述 或 Edge voice ID） |
| | `sampleRate` | `48000` | 采样率 |
| | `voxcpmDevice` | `"auto"` | VoxCPM2 设备（`auto` / `cpu` / `mps` / `cuda`） |
| | `voxcpmInferenceSteps` | `10` | VoxCPM2 推理步数（4-30，越高越好越慢） |
| | `voxcpmCfgValue` | `2.0` | VoxCPM2 引导系数（1.0-3.0） |
| **LLM** | `baseUrl` | `"http://127.0.0.1:11434"` | Ollama API 地址 |
| | `model` | `"qwen3:30b"` | 脚本生成模型 |
| | `temperature` | `0.3` | 生成温度 |

## 渲染预设

4 种预定义渲染预设，通过 `--profile` 指定：

| 预设 | 分辨率 | 编码 | 格式 |
|------|--------|------|------|
| `1080p-landscape` | 1920×1080 | H.264 | MP4 |
| `1080p-portrait` | 1080×1920 | H.264 | MP4 |
| `4k-landscape` | 3840×2160 | H.264 | MP4 |
| `webm-1080p` | 1920×1080 | VP9 | WebM |

## CLI 参数

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `--topic` | ✅ | — | 视频主题 |
| `--style` | ❌ | `apple-tech` | 风格预设 |
| `--profile` | ❌ | 默认配置 | 渲染预设 |
| `--source` | ❌ | — | 输入文档路径 |
| `--output` | ❌ | `projects/{id}` | 输出目录 |
| `--segments` | ❌ | LLM 决定 | 目标段落数 |
| `--tts-backend` | ❌ | `voxcpm` | TTS 后端（`voxcpm` / `edge` / `kokoro`） |
| `--tts-voice` | ❌ | 配置默认值 | 覆盖默认声线或 voice design 描述 |
| `--force` | ❌ | `false` | 强制重跑所有阶段 |
| `--benchmark` | ❌ | `false` | 性能基准测试 |

## 风格预设

| 预设 | 背景 | 主色 | 适用场景 |
|------|------|------|---------|
| `apple-tech` | `#000000` 纯黑 | `#007AFF` 蓝 | 科技产品、技术教程 |
| `fast-code` | `#0D1117` GitHub 黑 | `#39D353` 绿 | 编程教程、代码演示 |
| `data-viz` | `#FAFAFA` 浅灰 | `#FF6B00` 橙 | 数据分析、报告展示 |
| `anime-cozy` | `#FFF8F0` 奶油白 | `#FF8BA7` 樱花粉 | 轻松科普、入门教程 |

## 外部服务

| 服务 | 默认地址 | 用途 | 必需？ |
|------|---------|------|--------|
| **Ollama** | `http://127.0.0.1:11434` | LLM 推理（脚本生成、组件选择） | ✅ AI 管道必需 |
| **VoxCPM2** | 系统 PATH | 本地 TTS + Voice Design + 语音克隆（`pip install voxcpm`） | ✅ 默认 TTS 后端 |
| **Edge TTS** | 系统 PATH | 在线 TTS 语音合成（`pip install edge-tts`） | ❌ 可选后端 |
| **Kokoro TTS** | `http://localhost:8000` | 本地 TTS 语音合成（需启动 FastAPI 服务） | ❌ 可选后端 |
| **FFmpeg** | 系统 PATH | 音频处理、格式转换 | ✅ 必需 |

### 服务安装指南

#### 1. Ollama（LLM，必需）

```bash
# 安装 Ollama
# macOS: https://ollama.com/download
# 或 brew install ollama

# 拉取脚本生成模型
ollama pull qwen3:8b    # 8B 轻量版，8G 显存
ollama pull qwen3:30b   # 30B 高质量版，需 24G+ 显存

# 启动服务（默认端口 11434）
ollama serve
```

#### 2. TTS 后端（三选一）

**VoxCPM2（默认，本地 CLI，推荐 Apple Silicon）**
```bash
pip install voxcpm
# 首次运行自动下载模型权重（~4GB）
# Apple Silicon 自动使用 MPS 加速
# 使用时指定：--tts-backend voxcpm
```

VoxCPM2 支持 Voice Design（文字描述生成音色）：
```bash
npx tsx src/pipeline/run.ts \
  --topic "React 入门" \
  --style anime-cozy \
  --tts-voice "warm young female voice, cheerful and energetic"
```

**Edge TTS（在线）**
```bash
pip install edge-tts
# 无需额外配置，开箱即用
# 使用时指定：--tts-backend edge
```

**Kokoro TTS（本地 FastAPI）**
```bash
pip install kokoro-fastapi
python -m kokoro_fastapi  # 启动服务（默认端口 8000）
# 使用时指定：--tts-backend kokoro
```

#### 3. FFmpeg（必需）

```bash
# macOS
brew install ffmpeg

# Ubuntu/Debian
sudo apt install ffmpeg
```
