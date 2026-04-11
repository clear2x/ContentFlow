#!/usr/bin/env bash
# setup-kokoro.sh — Install and start the Kokoro TTS FastAPI server
#
# Prerequisites:
#   - Python 3.10+
#   - pip3
#
# Usage:
#   chmod +x scripts/setup-kokoro.sh
#   ./scripts/setup-kokoro.sh          # Install + start
#   ./scripts/setup-kokoro.sh --start  # Start only (already installed)
#   ./scripts/setup-kokoro.sh --test   # Quick smoke test after starting

set -euo pipefail

PORT="${KOKORO_PORT:-8000}"
KOKORO_URL="http://localhost:${PORT}"

echo "=== Kokoro TTS Setup ==="
echo ""

# Step 1: Verify Python version
echo "[1/3] Checking Python version..."
if ! command -v python3 &>/dev/null; then
  echo "ERROR: python3 not found. Install Python 3.10+ first."
  exit 1
fi

PYTHON_VERSION=$(python3 -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')")
PYTHON_MAJOR=$(echo "$PYTHON_VERSION" | cut -d. -f1)
PYTHON_MINOR=$(echo "$PYTHON_VERSION" | cut -d. -f2)

if [ "$PYTHON_MAJOR" -lt 3 ] || { [ "$PYTHON_MAJOR" -eq 3 ] && [ "$PYTHON_MINOR" -lt 10 ]; }; then
  echo "ERROR: Python $PYTHON_VERSION found, but 3.10+ is required."
  exit 1
fi
echo "  Python $PYTHON_VERSION — OK"
echo ""

# Step 2: Install Kokoro TTS
if [ "${1:-}" = "--start" ] || [ "${1:-}" = "--test" ]; then
  echo "[2/3] Skipping install (--start/--test mode)"
else
  echo "[2/3] Installing kokoro-onnx..."
  pip3 install kokoro-onnx
  echo "  Install complete"
fi
echo ""

# Step 3: Start server
if [ "${1:-}" = "--test" ]; then
  echo "[3/3] Skipping server start (--test mode)"
else
  echo "[3/3] Starting Kokoro FastAPI server on port ${PORT}..."
  echo "  Press Ctrl+C to stop."
  echo ""
  python3 -m kokoro.server --port "$PORT"
fi

# Quick smoke test (--test flag)
if [ "${1:-}" = "--test" ]; then
  echo "[TEST] Sending TTS request to ${KOKORO_URL}/tts ..."
  TEST_OUTPUT="/tmp/kokoro-smoke-test-$(date +%s).wav"
  HTTP_CODE=$(curl -s -o "$TEST_OUTPUT" -w "%{http_code}" \
    -X POST "${KOKORO_URL}/tts" \
    -H "Content-Type: application/json" \
    -d '{"text": "Kokoro TTS test", "voice": "default", "speed": 1.0}')

  if [ "$HTTP_CODE" = "200" ]; then
    FILE_SIZE=$(stat -f%z "$TEST_OUTPUT" 2>/dev/null || stat -c%s "$TEST_OUTPUT" 2>/dev/null || echo "0")
    echo "  Status: 200 OK"
    echo "  Output: ${TEST_OUTPUT} (${FILE_SIZE} bytes)"
    echo "  Play:   afplay ${TEST_OUTPUT}  (macOS)"
    echo ""
    echo "  SUCCESS — Kokoro TTS is working."
  else
    echo "  ERROR: Server returned HTTP ${HTTP_CODE}"
    echo "  Make sure the Kokoro server is running: python3 -m kokoro.server --port ${PORT}"
    exit 1
  fi
fi
