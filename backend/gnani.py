"""Gnani integration. Credentials and raw inputs are never logged."""
import asyncio
import json
import os
import re
import ssl
import time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import httpx
import truststore
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from typing import Literal
from backend import share_security

BASE = "https://api.vachana.ai"
TLS = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
PROMPT = (Path(__file__).resolve().parent.parent / "prompts/claim-owner-system-prompt.md").read_text()


class Facts(BaseModel):
    model_config = ConfigDict(extra="forbid")
    car_with: Literal["customer", "garage", "unknown"]
    who_hurt: Literal["nobody", "someone", "unsure", "unknown"]
    what_happened: str | None = Field(max_length=100)
    damage_type: Literal["dent", "scratch", "crack", "broken_glass", "broken_lamp", "flat_tyre", "other"] | None
    damage_part: Literal["front bumper", "rear bumper", "left door", "right door", "bonnet", "boot", "headlight", "tail light", "windscreen", "mirror", "other"] | None
    when: str | None = Field(max_length=60)
    where: str | None = Field(max_length=60)
    drivable: Literal["yes", "no", "unknown"]


class Turn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    facts: Facts
    reply: str = Field(min_length=1, max_length=250)
    state: Literal["collecting", "summarising", "permission", "escalate", "draft", "done"]
    ask: Literal["car_with", "who_hurt", "what_happened", "damage_type", "damage_part", "when", "where", "drivable"] | None


class GnaniError(Exception):
    def __init__(self, status: int, code: str):
        self.status, self.code = status, code
        super().__init__(f"HTTP {status}: {code}")


def key():
    return os.environ.get("GNANI_API_KEY", "").strip()


def redact(value: str) -> str:
    value = re.sub(r"\b[A-Z]{2}\s*\d{1,2}\s*[A-Z]{1,3}\s*\d{4}\b", "[vehicle registration]", value, flags=re.I)
    value = re.sub(r"[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}", "[email]", value)
    return re.sub(r"(?<!\d)(?:\+?\d[\d\s-]{8,}\d)(?!\d)", "[number]", value)


def error_code(response: httpx.Response) -> str:
    try:
        body = response.json(); err = body.get("error", {}); detail = body.get("detail", {})
        code = (err.get("code") or err.get("type")) if isinstance(err, dict) else None
        code = code or (detail.get("error_code") if isinstance(detail, dict) else None) or body.get("code")
        return str(code)[:80] if code and re.fullmatch(r"[A-Za-z0-9_.-]+", str(code)) else "PROVIDER_ERROR"
    except (ValueError, AttributeError):
        return "PROVIDER_ERROR"


class Limiter:
    def __init__(self):
        self.lock = asyncio.Lock(); self.last = 0.0; self.waiting = 0

    async def run(self, fn):
        self.waiting += 1
        try:
            async with self.lock:
                for attempt in range(3):
                    await asyncio.sleep(max(0, 1.05 - (time.monotonic() - self.last)))
                    self.last = time.monotonic()
                    result = await fn()
                    if result.status_code != 429 or attempt == 2:
                        return result
                    await asyncio.sleep(2 ** attempt)
        finally:
            self.waiting -= 1


llm_limit = Limiter()
tts_limit = Limiter()
usage = {"date": "", "tokens": 0, "last": 0, "latency_ms": 0, "last_error": ""}


def day():
    today = datetime.now(ZoneInfo("Asia/Kolkata")).date().isoformat()
    if usage["date"] != today:
        usage.update(date=today, tokens=0, last=0)


def schema():
    return {"type": "json_schema", "json_schema": {"name": "turn", "strict": True, "schema": Turn.model_json_schema()}}


async def llm(transcript: str, state: dict) -> dict:
    if not key():
        raise GnaniError(503, "GNANI_API_KEY_MISSING")
    compact = {k: v for k, v in state.get("slots", {}).items() if k in {"injuries", "what_happened", "damage", "when", "where", "drivable", "car_location", "occupants"}}
    compact = {k: redact(str(v))[:150] if v is not None else None for k, v in compact.items()}
    history = [{"question": str(item.get("question", ""))[:30], "text": redact(str(item.get("text", "")))} for item in state.get("history", []) if isinstance(item, dict)]
    payload = {"model": os.getenv("GNANI_LLM_MODEL", "evon-v3.5"), "temperature": .3, "max_tokens": 250, "reasoning_effort": "none", "response_format": schema(), "messages": [{"role": "system", "content": PROMPT}, {"role": "user", "content": json.dumps({"conversation_so_far": history, "transcript": redact(transcript), "facts": compact, "question": state.get("question")}, ensure_ascii=False)}]}
    started = time.monotonic()
    async with httpx.AsyncClient(timeout=35, verify=TLS) as client:
        async def call():
            share_security.charge_llm()
            return await client.post(f"{BASE}/v1/chat/completions", headers={"X-API-Key-ID": key()}, json=payload)
        for limit in (250, 500):
            payload["max_tokens"] = limit
            response = await llm_limit.run(call)
            if response.status_code >= 400:
                raise GnaniError(response.status_code, error_code(response))
            data = response.json(); choice = data["choices"][0]
            day(); count = int(data.get("usage", {}).get("total_tokens", 0)); usage["last"] = count; usage["tokens"] += count
            if choice.get("finish_reason") == "length":
                continue
            turn = Turn.model_validate_json(choice["message"]["content"])
            if len(turn.reply.split()) > 30 or turn.reply.count("?") > 1:
                raise ValueError("invalid reply")
            usage["latency_ms"] = round((time.monotonic() - started) * 1000); usage["last_error"] = ""
            return turn.model_dump()
    raise GnaniError(502, "OUTPUT_TRUNCATED")


def adapt(turn: dict, state: dict) -> dict:
    f = turn["facts"]; prior = state.get("slots", {}); facts = {}
    for keyname in ("what_happened", "when", "where"):
        if f[keyname]: facts[keyname] = f[keyname]
    if f["damage_type"] or f["damage_part"]:
        typ = (f["damage_type"] or "").replace("_", " "); part = f["damage_part"] or ""
        if typ == "other": typ = "other damage"
        if part == "other": part = "other part"
        facts["damage"] = f"{typ} on the {part}" if typ and part else typ or part
    if f["car_with"] != "unknown": facts["car_location"] = "with me" if f["car_with"] == "customer" else "garage"
    if f["who_hurt"] != "unknown": facts["injuries"] = {"nobody": "okay", "someone": "hurt", "unsure": "unsure"}[f["who_hurt"]]
    if f["drivable"] != "unknown": facts["drivable"] = f["drivable"]
    # Model facts are proposals; the client applies contextual safety checks and required-fact gating.
    return {"facts": facts, "impliedFacts": {}, "nextMissing": {"car_with": "car_location", "who_hurt": "injuries", "damage_type": "damage", "damage_part": "damage"}.get(turn["ask"], turn["ask"]), "reply": turn["reply"], "gnani": {"state": turn["state"], "usage": usage.copy()}, "prior": bool(prior)}
