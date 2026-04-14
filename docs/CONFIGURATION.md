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
| **TTS** | `backend` | `"kokoro"` | TTS 后端 |
| | `voice` | `"zf_xiaobei"` | 默认声线 |
| | `sampleRate` | `48000` | 采样率 |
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

| 服务 | 默认地址 | 用途 |
|------|---------|------|
| **Ollama** | `http://127.0.0.1:11434` | LLM 推理（脚本生成、组件选择） |
| **Kokoro TTS** | `http://localhost:8000` | 语音合成 |
| **FFmpeg** | 系统 PATH | 音频处理、格式转换 |
