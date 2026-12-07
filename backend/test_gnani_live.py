"""Live smoke test. Never print credentials, request headers, or provider bodies."""
import asyncio
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

from backend import gnani

load_dotenv(Path(__file__).resolve().parent.parent / ".env")


async def main():
    if not gnani.key():
        for name in ("LLM", "TTS", "STT"):
            print(f"{name}: GNANI_API_KEY_MISSING")
        return 1
    failed = False
    try:
        await gnani.llm("My car was in an accident.", {"slots": {}, "question": "opening"})
        print("LLM: OK")
    except gnani.GnaniError as e:
        print(f"LLM: {e}"); failed = True
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as e:
        print(f"LLM: {type(e).__name__}"); failed = True
    async with httpx.AsyncClient(timeout=60, verify=gnani.TLS) as client:
        try:
            result = await client.post(f"{gnani.BASE}/api/v1/tts/inference", headers={"X-API-Key-ID": gnani.key()}, json={"text": "Hello, I am your AI claim assistant.", "voice": os.getenv("GNANI_TTS_VOICE", "Yashraj"), "model": os.getenv("GNANI_TTS_MODEL", "timbre-v3.0"), "language": "en-IN", "audio_config": {"container": "wav", "sample_rate": 24000}})
            if result.is_error: raise gnani.GnaniError(result.status_code, gnani.error_code(result))
            if not result.content.startswith(b"RIFF"): raise ValueError("invalid WAV audio")
            print("TTS: OK")
        except (gnani.GnaniError, httpx.HTTPError, ValueError) as e:
            print(f"TTS: {e if isinstance(e, gnani.GnaniError) else type(e).__name__}"); failed = True
        try:
            clip = await client.get("https://docs.gnani.ai/audio/samples/en-IN.wav", follow_redirects=True)
            clip.raise_for_status()
            if not clip.content.startswith(b"RIFF"): raise ValueError("invalid sample WAV")
            result = await client.post(f"{gnani.BASE}/stt/v3", headers={"X-API-Key-ID": gnani.key()}, files={"audio_file": ("sample.wav", clip.content, "audio/wav")}, data={"model": os.getenv("GNANI_STT_MODEL", "prisma-v3.0"), "language_code": "en-IN"})
            if result.is_error: raise gnani.GnaniError(result.status_code, gnani.error_code(result))
            if not result.json().get("transcript", "").strip(): raise ValueError("empty transcript")
            print("STT: OK")
        except (gnani.GnaniError, httpx.HTTPError, ValueError) as e:
            print(f"STT: {e if isinstance(e, gnani.GnaniError) else type(e).__name__}"); failed = True
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
