#!/usr/bin/env bash
# setup-kokoro.sh — Install and start the Kokoro TTS FastAPI server
#
# Prerequisites:
#   - Python 3.10+ (recommended: miniforge3/envs/py312)
#   - pip3
#
# Usage:
#   chmod +x scripts/setup-kokoro.sh
#   ./scripts/setup-kokoro.sh            # Install + download models + start
#   ./scripts/setup-kokoro.sh --start    # Start only (already installed)
#   ./scripts/setup-kokoro.sh --install  # Install dependencies + download models only
#   ./scripts/setup-kokoro.sh --test     # Quick smoke test after starting

set -euo pipefail

PORT="${KOKORO_PORT:-8000}"
KOKORO_URL="http://localhost:${PORT}"
MODEL_DIR="${HOME}/.cache/kokoro-onnx"
MODEL_FILE="${MODEL_DIR}/kokoro-v1_0.int8.onnx"
VOICES_FILE="${MODEL_DIR}/voices-v1_0.bin"
MODEL_RELEASE="model-files-v1.0"

# Detect Python — prefer miniforge py312, fall back to system python3
PYTHON=""
if command -v /Users/clear2x/miniforge3/envs/py312/bin/python3 &>/dev/null; then
  PYTHON="/Users/clear2x/miniforge3/envs/py312/bin/python3"
elif command -v python3.12 &>/dev/null; then
  PYTHON="python3.12"
elif command -v python3.11 &>/dev/null; then
  PYTHON="python3.11"
elif command -v python3.10 &>/dev/null; then
  PYTHON="python3.10"
elif command -v python3 &>/dev/null; then
  PYTHON="python3"
else
  echo "ERROR: No Python 3.10+ found. Install Python or activate miniforge."
  exit 1
fi

PIP="${PYTHON} -m pip"

echo "=== Kokoro TTS Setup ==="
echo "Python: ${PYTHON} ($(${PYTHON} --version 2>&1))"
echo ""

# Step 1: Install dependencies
if [ "${1:-}" = "--start" ] || [ "${1:-}" = "--test" ]; then
  echo "[1/3] Skipping install (--start/--test mode)"
else
  echo "[1/3] Installing kokoro-onnx + fastapi + uvicorn..."
  ${PIP} install kokoro-onnx fastapi uvicorn 2>&1 | tail -3
  echo "  Install complete"
fi
echo ""

# Step 2: Download model files
if [ "${1:-}" = "--start" ] || [ "${1:-}" = "--test" ]; then
  echo "[2/3] Skipping download (--start/--test mode)"
else
  echo "[2/3] Checking model files..."
  mkdir -p "${MODEL_DIR}"

  if [ ! -f "${MODEL_FILE}" ]; then
    echo "  Downloading kokoro v1.0 int8 model (88MB)..."
    curl -L -o "${MODEL_FILE}" \
      "https://github.com/thewh1teagle/kokoro-onnx/releases/download/${MODEL_RELEASE}/kokoro-v1.0.int8.onnx"
  else
    echo "  Model file exists: ${MODEL_FILE}"
  fi

  if [ ! -f "${VOICES_FILE}" ]; then
    echo "  Downloading voices v1.0 (26MB)..."
    curl -L -o "${VOICES_FILE}" \
      "https://github.com/thewh1teagle/kokoro-onnx/releases/download/${MODEL_RELEASE}/voices-v1.0.bin"
  else
    echo "  Voices file exists: ${VOICES_FILE}"
  fi
  echo "  Models ready"
fi
echo ""

# Step 3: Start server or test
if [ "${1:-}" = "--install" ]; then
  echo "[3/3] Skipping server start (--install mode)"
  echo "  Run './scripts/setup-kokoro.sh --start' to start the server."
elif [ "${1:-}" = "--test" ]; then
  echo "[3/3] Running smoke test..."
  TEST_OUTPUT="/tmp/kokoro-smoke-test-$(date +%s).wav"
  HTTP_CODE=$(curl -s -o "$TEST_OUTPUT" -w "%{http_code}" \
    -X POST "${KOKORO_URL}/tts" \
    -H "Content-Type: application/json" \
    -d '{"text": "这是一个测试", "voice": "zf_xiaobei", "speed": 1.0, "lang": "cmn"}')

  if [ "$HTTP_CODE" = "200" ]; then
    FILE_SIZE=$(stat -f%z "$TEST_OUTPUT" 2>/dev/null || stat -c%s "$TEST_OUTPUT" 2>/dev/null || echo "0")
    echo "  Status: 200 OK"
    echo "  Output: ${TEST_OUTPUT} (${FILE_SIZE} bytes)"
    echo "  Play:   afplay ${TEST_OUTPUT}  (macOS)"
    echo ""
    echo "  SUCCESS — Kokoro TTS is working."
  else
    echo "  ERROR: Server returned HTTP ${HTTP_CODE}"
    echo "  Make sure the server is running:"
    echo "    ./scripts/setup-kokoro.sh --start"
    exit 1
  fi
else
  echo "[3/3] Starting Kokoro TTS server on port ${PORT}..."
  echo "  API:     ${KOKORO_URL}"
  echo "  Health:  ${KOKORO_URL}/health"
  echo "  Voices:  ${KOKORO_URL}/voices"
  echo "  Press Ctrl+C to stop."
  echo ""
  ${PYTHON} "$(dirname "$0")/kokoro-server.py" --port "$PORT"
fi
