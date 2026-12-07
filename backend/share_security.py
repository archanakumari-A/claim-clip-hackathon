"""Single-process share limits. Never expose or log the bearer token."""
import hmac
import os
import time
from threading import Lock

from fastapi import HTTPException, Request, WebSocket
from fastapi.responses import HTMLResponse, JSONResponse

TOKEN = os.getenv("SHARE_TOKEN", "")
ENABLED = bool(TOKEN)
DEADLINE = time.monotonic() + 1200
LLM_CAP = 30
TTS_CAP = 12000
STT_CAP = 60
llm_calls = 0
tts_chars = 0
stt_sessions = 0
lock = Lock()
stt_active = False


async def acquire_stt():
    global stt_active, stt_sessions
    with lock:
        if stt_active or stt_sessions >= STT_CAP or not remaining(): return False
        stt_active = True
        stt_sessions += 1
        return True


def release_stt():
    global stt_active
    with lock: stt_active = False


def remaining():
    return max(0.0, DEADLINE - time.monotonic())


def valid(token):
    if not isinstance(token, str) or not token.isascii(): return False
    return bool(token and TOKEN and hmac.compare_digest(token, TOKEN)) and remaining() > 0


def charge_llm():
    global llm_calls
    if not ENABLED: return
    with lock:
        if not remaining() or llm_calls >= LLM_CAP: raise HTTPException(429, "SHARE_LLM_LIMIT")
        llm_calls += 1


def charge_tts(n):
    global tts_chars
    if not ENABLED: return
    with lock:
        if not remaining() or tts_chars + n > TTS_CAP: raise HTTPException(429, "SHARE_TTS_LIMIT")
        tts_chars += n


def origin_ok(headers):
    origin = headers.get("origin", "")
    host = headers.get("host", "")
    return origin == f"https://{host}"


def websocket_ok(ws: WebSocket):
    return not ENABLED or (valid(ws.cookies.get("claim_share")) and origin_ok(ws.headers))


BOOTSTRAP = """<!doctype html><meta name=referrer content=no-referrer><title>Claim demo access</title>
<p id=status>Checking your link…</p><script>
const url=new URL(location.href); const token=url.searchParams.get('token') || decodeURIComponent(url.hash.slice(1));
url.searchParams.delete('token'); url.hash=''; history.replaceState(null,'',url.pathname+url.search);
if (!token) { document.getElementById('status').textContent='This link needs a valid access token.'; }
else fetch('/api/share/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})})
.then(r=>{if(!r.ok)throw Error();location.reload()}).catch(()=>{document.getElementById('status').textContent='Link invalid or expired.'});
</script>"""


async def guard(request: Request, call_next):
    if not ENABLED: return await call_next(request)
    if not remaining(): return JSONResponse({"detail": "SHARE_EXPIRED"}, status_code=403)
    path = request.url.path
    if path == "/api/share/session" and request.method == "POST":
        if not origin_ok(request.headers): return JSONResponse({"detail": "FORBIDDEN"}, status_code=403)
        try: data = await request.json()
        except ValueError: return JSONResponse({"detail": "FORBIDDEN"}, status_code=403)
        if not isinstance(data, dict) or not isinstance(data.get("token"), str) or not valid(data["token"]):
            response = JSONResponse({"detail": "FORBIDDEN"}, status_code=403, headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"})
            response.delete_cookie("claim_share", secure=True, httponly=True, samesite="strict", path="/")
            return response
        response = JSONResponse({"ok": True}, headers={"Cache-Control": "no-store"})
        response.set_cookie("claim_share", TOKEN, max_age=int(remaining()), secure=True, httponly=True, samesite="strict", path="/")
        return response
    if not valid(request.cookies.get("claim_share")):
        if path in {"/", "/links"} and request.method == "GET": return HTMLResponse(BOOTSTRAP, headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow"})
        return JSONResponse({"detail": "FORBIDDEN"}, status_code=403)
    if request.method not in {"GET", "HEAD"} and not origin_ok(request.headers): return JSONResponse({"detail": "FORBIDDEN"}, status_code=403)
    response = await call_next(request)
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Robots-Tag"] = "noindex, nofollow"
    return response
