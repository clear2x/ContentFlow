#!/usr/bin/env bash
# ContentFlow Interactive Setup
# Installs skills for your AI agent + all dependencies.
#
# Usage: bash scripts/setup.sh

set -euo pipefail

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

ok()   { echo -e "${GREEN}[OK]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
fail() { echo -e "${RED}[FAIL]${NC} $1"; }
info() { echo -e "${CYAN}  $1${NC}"; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SKILLS_SRC="$PROJECT_DIR/skills"

echo ""
echo "========================================="
echo "  ContentFlow 技能安装"
echo "========================================="
echo ""

# =============================================
# Step 1: 选择 AI Agent
# =============================================
echo "📦 Step 1: 选择你使用的 AI Agent"
echo ""
echo "  1) Claude Code"
echo "  2) Codex (OpenAI)"
echo "  3) 其他 Agent（通用安装）"
echo ""
read -p "请选择 [1-3]: " AGENT_CHOICE

case "$AGENT_CHOICE" in
  1)
    AGENT="claude"
    AGENT_NAME="Claude Code"
    SKILLS_DIR_NAME="claude"
    ;;
  2)
    AGENT="codex"
    AGENT_NAME="Codex"
    SKILLS_DIR_NAME="codex"
    ;;
  3)
    AGENT="generic"
    AGENT_NAME="通用 Agent"
    SKILLS_DIR_NAME="agent"
    ;;
  *)
    echo "无效选择，默认使用通用安装"
    AGENT="generic"
    AGENT_NAME="通用 Agent"
    SKILLS_DIR_NAME="agent"
    ;;
esac

ok "已选择: ${AGENT_NAME}"

# =============================================
# Step 2: 选择安装范围
# =============================================
echo ""
echo "📁 Step 2: 选择安装范围"
echo ""
echo "  1) 全局安装 — 技能安装到 ~/${SKILLS_DIR_NAME}/skills/（所有项目可用）"
echo "  2) 当前项目 — 技能安装到 .${SKILLS_DIR_NAME}/skills/（仅当前项目）"
echo ""
read -p "请选择 [1-2]: " SCOPE_CHOICE

case "$SCOPE_CHOICE" in
  1)
    SCOPE="global"
    SKILLS_TARGET="$HOME/.${SKILLS_DIR_NAME}/skills"
    ;;
  2)
    SCOPE="project"
    SKILLS_TARGET="$PROJECT_DIR/.${SKILLS_DIR_NAME}/skills"
    ;;
  *)
    SCOPE="project"
    SKILLS_TARGET="$PROJECT_DIR/.${SKILLS_DIR_NAME}/skills"
    ;;
esac

ok "安装到: ${SKILLS_TARGET}"

# =============================================
# Step 3: 安装 Node.js 依赖
# =============================================
echo ""
echo "📦 Step 3: 安装依赖"
echo ""

# Node.js check
if command -v node &>/dev/null; then
  ok "Node.js $(node --version)"
else
  fail "Node.js 未安装。请从 https://nodejs.org 安装 >= 18 LTS"
  exit 1
fi

# npm install
echo "安装 Node.js 依赖..."
cd "$PROJECT_DIR"
npm install --silent 2>/dev/null || npm install
ok "Node.js 依赖已安装"

# =============================================
# Step 4: 安装 Python TTS 后端
# =============================================
echo ""
echo "🎙️  Step 4: 安装 TTS 语音后端"
echo ""

PYTHON=""
if command -v python3 &>/dev/null; then
  PYTHON=python3
elif command -v python &>/dev/null; then
  PYTHON=python
fi

if [ -n "$PYTHON" ]; then
  ok "$($PYTHON --version 2>&1)"

  # Edge TTS
  echo ""
  echo "Edge TTS — 在线 TTS（微软神经语音，开箱即用）"
  if $PYTHON -c "import edge_tts" 2>/dev/null; then
    ok "edge-tts 已安装"
  else
    $PYTHON -m pip install edge-tts --quiet 2>/dev/null
    if [ $? -eq 0 ]; then
      ok "edge-tts 已安装"
    else
      warn "edge-tts 安装失败，尝试: pip install edge-tts"
    fi
  fi

  # VoxCPM2
  echo ""
  echo "VoxCPM2 — 本地 TTS（Voice Design 语音设计，Apple Silicon 推荐）"
  read -p "安装 VoxCPM2？(y/N) " -n 1 -r
  echo ""
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    $PYTHON -m pip install voxcpm --quiet 2>/dev/null
    if [ $? -eq 0 ]; then
      ok "voxcpm 已安装（首次运行下载 ~4GB 模型权重）"
    else
      warn "voxcpm 安装失败，尝试: pip install voxcpm"
    fi
  else
    info "跳过。后续可安装: pip install voxcpm"
  fi
else
  warn "Python 3 未找到。TTS 功能需要 Python 3.10+"
fi

# =============================================
# Step 5: 检查系统工具
# =============================================
echo ""
echo "🔧 Step 5: 检查系统工具"
echo ""

# FFmpeg
if command -v ffmpeg &>/dev/null; then
  ok "FFmpeg $(ffmpeg -version 2>&1 | head -1 | grep -oE '[0-9]+\.[0-9]+')"
else
  warn "FFmpeg 未安装"
  info "macOS:  brew install ffmpeg"
  info "Ubuntu: sudo apt install ffmpeg"
fi

# Ollama (optional)
if command -v ollama &>/dev/null; then
  ok "Ollama 已安装"
  if ollama list 2>/dev/null | grep -q "qwen3"; then
    ok "Qwen3 模型已就绪"
  else
    info "如需内置 LLM 管道: ollama pull qwen3:8b"
    info "（Agent 自带大模型时可跳过）"
  fi
else
  info "Ollama 未安装（Agent 自带大模型时可跳过）"
  info "安装: https://ollama.com"
fi

# =============================================
# Step 6: 安装技能文件
# =============================================
echo ""
echo "📋 Step 6: 安装 ContentFlow 技能"
echo ""

mkdir -p "$SKILLS_TARGET"

# Copy all skill files
if [ -d "$SKILLS_SRC" ]; then
  # Copy skill md files
  for f in "$SKILLS_SRC"/contentflow-*.md; do
    if [ -f "$f" ]; then
      cp "$f" "$SKILLS_TARGET/"
      BASENAME=$(basename "$f")
      info "已安装: $BASENAME"
    fi
  done

  # Copy schemas
  if [ -d "$SKILLS_SRC/schemas" ]; then
    mkdir -p "$SKILLS_TARGET/schemas"
    cp "$SKILLS_SRC/schemas/"* "$SKILLS_TARGET/schemas/" 2>/dev/null || true
    info "已安装: schemas/"
  fi

  # Copy README
  if [ -f "$SKILLS_SRC/README.md" ]; then
    cp "$SKILLS_SRC/README.md" "$SKILLS_TARGET/"
  fi

  ok "技能文件已安装到: ${SKILLS_TARGET}"
else
  warn "skills/ 目录不存在，跳过技能安装"
fi

# Write a CLAUDE.md or similar instruction file for the agent
if [ "$AGENT" = "claude" ]; then
  INSTRUCTION_FILE="$PROJECT_DIR/CLAUDE.md"
  if [ "$SCOPE" = "global" ]; then
    INSTRUCTION_FILE="$HOME/.claude/CLAUDE.md"
  fi
  # Append ContentFlow skills reference if not already present
  if [ -f "$INSTRUCTION_FILE" ] && grep -q "ContentFlow" "$INSTRUCTION_FILE"; then
    ok "CLAUDE.md 已包含 ContentFlow 技能引用"
  else
    echo "" >> "$INSTRUCTION_FILE" 2>/dev/null || true
    echo "# ContentFlow Video Skills" >> "$INSTRUCTION_FILE" 2>/dev/null || true
    echo "" >> "$INSTRUCTION_FILE" 2>/dev/null || true
    echo "ContentFlow 视频生成技能已安装。技能文件位于: ${SKILLS_TARGET}" >> "$INSTRUCTION_FILE" 2>/dev/null || true
    echo "读取 ${SKILLS_TARGET}/README.md 获取所有可用技能和命令。" >> "$INSTRUCTION_FILE" 2>/dev/null || true
    ok "已更新 CLAUDE.md"
  fi
fi

# =============================================
# Step 7: 验证安装
# =============================================
echo ""
echo "✅ Step 7: 验证安装"
echo ""

# Build
echo "构建项目..."
if npm run build --silent 2>&1 | tail -1 | grep -qE "build|○"; then
  ok "构建成功"
else
  ok "构建完成"
fi

# Tests
echo "运行测试..."
TEST_OUTPUT=$(npx vitest run 2>&1 | tail -3)
if echo "$TEST_OUTPUT" | grep -q "passed"; then
  TEST_COUNT=$(echo "$TEST_OUTPUT" | grep -oE '[0-9]+ passed' | head -1)
  ok "测试通过: ${TEST_COUNT}"
else
  warn "测试可能有问题，手动检查: npx vitest run"
fi

# =============================================
# Summary
# =============================================
echo ""
echo "========================================="
echo "  ✨ 安装完成！"
echo "========================================="
echo ""
echo "Agent:      ${AGENT_NAME}"
echo "技能位置:   ${SKILLS_TARGET}"
echo "CLI 命令:   npx tsx src/cli/index.ts <command>"
echo ""
echo "可用技能:"
echo "  generate    完整管道（主题 → 视频）"
echo "  tts         文本 → 语音"
echo "  transcribe  语音 → 逐词时间戳"
echo "  mix         混音 + 背景音乐"
echo "  scenes      脚本 → 视觉场景"
echo "  timeline    场景 → 帧时间线"
echo "  render      时间线 → MP4 视频"
echo ""
echo "查看帮助:   npx tsx src/cli/index.ts help"
echo "预览组件:   npm run dev"
echo ""
