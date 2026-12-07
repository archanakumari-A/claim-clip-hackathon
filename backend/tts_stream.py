"""Stream PCM from Gnani; persist only allow-listed fixed phrases, never claim content."""
import asyncio
import base64
import hashlib
import json
import os
import re
import time
from pathlib import Path

import websockets
from backend import gnani, voice_script

FIXED = {
    "Hello, this is Arjun, Acko's AI claim assistant. I'm here to help you with your claim. Can you tell me what happened?",
    "Take your time. I'm here.", "Are you still there? Should I carry on?",
    "Sorry, I didn't catch that. Could you say it once more?",
    "Thank you. Your claim details are saved. Take care.",
    "Great. To see the damage, I'll ask you to walk once around the car while recording a short video. I'll guide you all the way.",
    "Stand in front of the car, so the whole car fits in the viewfinder.",
    "Always keep the car on your left and walk to your right.",
    "Keep moving to your right, slowly, around the car.", "I can't see the car. Point your camera at the car.",
    "Slow down and hold steady.", "It's quite dark here. If you can, move the car to a brighter place, or turn on the light on your phone.",
    "There's a lot of glare. Try standing so the sun is behind you.", "Come a little closer.",
    "Step back a little so I can see the whole car.", "Move a bit to your left.", "Move a bit to your right.",
    "Good. That side is done. Keep moving to your right.",
    "This is where the damage is. Come a bit closer and hold steady for a few seconds.",
    "Almost there. One more side.", "That's the whole car. You can stop recording now.",
    "No problem. Do you want to continue from where you stopped?",
    "No problem. We can save a draft, or you can talk to a person.",
    "Perfect, thank you. I've noted everything. Now that I have the details of what happened, I'd like to see the damage on your car. If you can take a short video, I'll guide you around the car. With that I can give you an estimate of how much the repair may cost and roughly how many days it will take. This demo only shows a simulated estimate, not a real assessment. To do that, I need your permission to use your camera and your phone's motion sensor. Is that okay?",
    "I haven't heard anything, so I'll keep your claim saved as a draft. You can continue from here whenever you're ready.",
    "Stand in front of the car, a few steps back.", "Good. Tap the red button to start.",
    "Recording. Walk slowly to your right.", "Keep moving to your right.", "Keep moving to your left.",
    "Step back a little.", "Slow down. Hold steady.", "I can't see the car. Point the camera at it.",
    "It's dark. Move to a brighter spot.", "Too much glare. Stand with the sun behind you.",
    "Good. That side is done.", "This is where the damage is. Come closer and hold steady.",
    "Got it. Keep moving.", "You're doing well. Keep going.", "That's the whole car. You can stop recording.",
    "Keep walking slowly to your right.", "Keep walking slowly to your left.", "30 seconds left.",
    "Time's up. Let's check what we have.", "Do you want to stop? You'll need to record again.",
}
# The supplied script is the source for fixed, non-personalised voice lines.
# Never cache placeholders or live customer facts. T01/T02 and S03 are
# included explicitly as they are fixed lines outside the main fixed table.
FIXED |= voice_script.fixed_lines()
FIXED.update({"I'm so sorry. Please call 112 or go to the nearest hospital first. The claim can wait.", "Would you like me to connect you to a person?", "I'm so sorry. Please call 112 or go to the nearest hospital first. The claim can wait. Would you like me to connect you to a person?"})
# The changing parts are restricted to these fictional compass directions.
FIXED |= {f"You missed the {side}. Go back a little to your {direction} and film it again." for side in ("front", "front-right", "right", "back-right", "back", "back-left", "left", "front-left") for direction in ("left", "right")}
CACHE = Path(__file__).resolve().parent.parent / ".tts-cache"
FIXED |= {sentence.strip() for phrase in tuple(FIXED) for sentence in re.findall(r"[^.!?।]+[.!?।]?", phrase) if sentence.strip()}


def cache_path(text: str) -> Path | None:
    if text not in FIXED:
        return None
    version = json.dumps([text, os.getenv("GNANI_TTS_VOICE", "Yashraj"), os.getenv("GNANI_TTS_MODEL", "timbre-v3.0"), 24000], ensure_ascii=False)
    return CACHE / (hashlib.sha256(version.encode()).hexdigest() + ".pcm")


async def stream(text: str, charge):
    path = cache_path(text)
    if path and path.is_file():
        yield path.read_bytes()
        return
    # The lock covers the whole stream, avoiding overlapping requests. Charge before every real request.
    async with gnani.tts_limit.lock:
        if path and path.is_file():
            yield path.read_bytes()
            return
        await asyncio.sleep(max(0, 1.05 - (time.monotonic() - gnani.tts_limit.last)))
        charge(len(text))
        gnani.tts_limit.last = time.monotonic()
        payload = {"text": text.replace("112", "one one two"), "voice": os.getenv("GNANI_TTS_VOICE", "Yashraj"), "model": os.getenv("GNANI_TTS_MODEL", "timbre-v3.0"), "language": "auto", "speed": 1.0, "audio_config": {"container": "raw", "sample_rate": 24000}}
        chunks = []; expected = None
        async with websockets.connect("wss://api.vachana.ai/api/v1/tts", additional_headers={"X-API-Key-ID": gnani.key()}, ssl=gnani.TLS, open_timeout=15) as upstream:
            await upstream.send(json.dumps(payload))
            async for raw in upstream:
                message = json.loads(raw)
                if message.get("type") == "error": raise RuntimeError("GNANI_TTS_PROVIDER_ERROR")
                if message.get("type") == "audio":
                    data = message["data"]; index = data["chunk_index"]
                    if expected is not None and index != expected: raise RuntimeError("GNANI_TTS_CHUNK_ORDER")
                    expected = index + 1
                    chunk = base64.b64decode(data["audio"], validate=True)
                    if path: chunks.append(chunk)
                    yield chunk
                if message.get("type") == "complete":
                    if path and chunks:
                        CACHE.mkdir(mode=0o700, parents=True, exist_ok=True)
                        temporary = path.with_suffix(".tmp")
                        temporary.write_bytes(b"".join(chunks)); os.chmod(temporary, 0o600); temporary.replace(path)
                    return
        raise RuntimeError("GNANI_TTS_INCOMPLETE")
