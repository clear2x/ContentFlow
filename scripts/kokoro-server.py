"""
Lightweight FastAPI wrapper around kokoro-onnx for local TTS.

Usage:
    python scripts/kokoro-server.py [--port 8000] [--model ~/.cache/kokoro-onnx/kokoro-v1_0.int8.onnx] [--voices ~/.cache/kokoro-onnx/voices-v1_0.bin]

API:
    POST /tts
        Body: { "text": "...", "voice": "zf_xiaobei", "speed": 1.0, "lang": "cmn" }
        Response: WAV audio (binary)

    GET /health
        Response: { "status": "ok", "model": "...", "voices": [...] }

    GET /voices
        Response: { "voices": ["af_alloy", "zf_xiaobei", ...] }
"""

import argparse
import io
import os
import struct
import wave
from pathlib import Path

import numpy as np
import uvicorn
from fastapi import FastAPI
from fastapi.responses import Response
from kokoro_onnx import Kokoro
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------

class TtsRequest(BaseModel):
    text: str
    voice: str = "zf_xiaobei"
    speed: float = 1.0
    lang: str = "cmn"

class HealthResponse(BaseModel):
    status: str
    model: str
    voices: list[str]

class VoicesResponse(BaseModel):
    voices: list[str]

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(title="Kokoro TTS Server", version="1.0.0")

_kokoro: Kokoro | None = None
_model_path: str = ""
_voices_path: str = ""


def load_model(model_path: str, voices_path: str) -> Kokoro:
    global _kokoro, _model_path, _voices_path
    _model_path = model_path
    _voices_path = voices_path
    _kokoro = Kokoro(model_path, voices_path)
    return _kokoro


def audio_to_wav_bytes(audio: np.ndarray, sample_rate: int) -> bytes:
    """Convert numpy audio array to WAV bytes in-memory."""
    buf = io.BytesIO()
    with wave.open(buf, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        # Scale float32 [-1, 1] to int16 [-32767, 32767] before casting
        int16_audio = (audio * 32767).astype(np.int16)
        wf.writeframes(int16_audio.tobytes())
    return buf.getvalue()


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health", response_model=HealthResponse)
async def health():
    if _kokoro is None:
        return HealthResponse(status="loading", model="", voices=[])
    voices = _kokoro.get_voices()
    return HealthResponse(
        status="ok",
        model=Path(_model_path).name,
        voices=voices,
    )


@app.get("/voices", response_model=VoicesResponse)
async def voices():
    if _kokoro is None:
        return VoicesResponse(voices=[])
    return VoicesResponse(voices=_kokoro.get_voices())


@app.post("/tts")
async def synthesize(req: TtsRequest):
    if _kokoro is None:
        raise RuntimeError("Model not loaded yet")
    audio, sample_rate = _kokoro.create(
        text=req.text,
        voice=req.voice,
        speed=req.speed,
        lang=req.lang,
    )
    wav_bytes = audio_to_wav_bytes(audio, sample_rate)
    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={"X-Audio-Duration": f"{len(audio) / sample_rate:.4f}"},
    )


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description="Kokoro TTS FastAPI Server")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--host", type=str, default="127.0.0.1")
    parser.add_argument(
        "--model",
        type=str,
        default=os.path.expanduser("~/.cache/kokoro-onnx/kokoro-v1_0.int8.onnx"),
    )
    parser.add_argument(
        "--voices",
        type=str,
        default=os.path.expanduser("~/.cache/kokoro-onnx/voices-v1_0.bin"),
    )
    args = parser.parse_args()

    # Validate files exist
    if not os.path.exists(args.model):
        raise FileNotFoundError(f"Model file not found: {args.model}")
    if not os.path.exists(args.voices):
        raise FileNotFoundError(f"Voices file not found: {args.voices}")

    print(f"Loading Kokoro model: {args.model}")
    load_model(args.model, args.voices)
    print(f"Loaded {len(_kokoro.get_voices())} voices")
    print(f"Starting server at http://{args.host}:{args.port}")
    uvicorn.run(app, host=args.host, port=args.port, log_level="info")


if __name__ == "__main__":
    main()
