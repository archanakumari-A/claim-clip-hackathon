import time
import unittest
import asyncio
from unittest.mock import patch

from fastapi import HTTPException
from fastapi.testclient import TestClient
from backend.main import app
from backend import share_security as security, tts_stream


class ShareSecurityTests(unittest.TestCase):
    def setUp(self):
        self.patches = [patch.object(security, "ENABLED", True), patch.object(security, "TOKEN", "test-share-token"), patch.object(security, "DEADLINE", time.monotonic() + 1200), patch.object(security, "llm_calls", 0), patch.object(security, "tts_chars", 0), patch.object(security, "stt_sessions", 0), patch.object(security, "stt_active", False)]
        for p in self.patches: p.start()
        self.addCleanup(lambda: [p.stop() for p in reversed(self.patches)])
        self.client = TestClient(app, base_url="https://demo.example")

    def test_session_guards_and_cross_origin(self):
        self.assertEqual(self.client.get("/api/voice/config").status_code, 403)
        self.assertEqual(self.client.post("/api/share/session", headers={"origin": "https://evil.example"}, json={"token": "test-share-token"}).status_code, 403)
        self.assertEqual(self.client.post("/api/share/session", headers={"origin": "https://demo.example"}, json={"token": "wrong"}).status_code, 403)
        response = self.client.post("/api/share/session", headers={"origin": "https://demo.example"}, json={"token": "test-share-token"})
        self.assertEqual(response.status_code, 200)
        self.assertIn("HttpOnly", response.headers["set-cookie"])
        self.assertIn("Secure", response.headers["set-cookie"])
        self.assertEqual(self.client.get("/api/voice/config").status_code, 200)
        self.assertEqual(self.client.post("/api/voice/tts", headers={"origin": "https://evil.example"}, json={"text": "test"}).status_code, 403)
        with patch.object(security, "DEADLINE", time.monotonic() - 1): self.assertEqual(self.client.get("/api/voice/config").status_code, 403)

    def test_both_link_bootstraps_and_protected_qr_data(self):
        for path in ("/?token=test-share-token&start=survey&car=suv&debug=1", "/links?token=test-share-token", "/#test-share-token"):
            response = self.client.get(path)
            self.assertEqual(response.status_code, 200)
            self.assertIn("url.searchParams.delete('token')", response.text)
            self.assertIn("url.pathname+url.search", response.text)
            self.assertIn("no-store", response.headers["cache-control"])
            self.assertEqual(response.headers["referrer-policy"], "no-referrer")
        self.assertEqual(self.client.get("/api/share/links").status_code, 403)
        self.assertEqual(self.client.get("/api/voice/config?token=test-share-token").status_code, 403)
        self.client.post("/api/share/session", headers={"origin": "https://demo.example"}, json={"token": "test-share-token"})
        links = self.client.get("/api/share/links")
        self.assertEqual(links.json(), {"token": "test-share-token"})
        self.assertEqual(links.headers["cache-control"], "no-store")
        rejected = self.client.post("/api/share/session", headers={"origin": "https://demo.example"}, json={"token": "wrong"})
        self.assertEqual(rejected.status_code, 403)
        self.assertIn("Max-Age=0", rejected.headers["set-cookie"])
        self.assertEqual(self.client.get("/api/share/links").status_code, 403)
        self.client.post("/api/share/session", headers={"origin": "https://demo.example"}, json={"token": "test-share-token"})
        with patch.object(security, "DEADLINE", time.monotonic() - 1):
            self.assertEqual(self.client.get("/api/share/links").status_code, 403)

    def test_budget_caps(self):
        for _ in range(security.LLM_CAP): security.charge_llm()
        with self.assertRaises(HTTPException): security.charge_llm()
        security.charge_tts(security.TTS_CAP)
        with self.assertRaises(HTTPException): security.charge_tts(1)

    def test_cache_never_stores_dynamic_claims(self):
        self.assertIsNotNone(tts_stream.cache_path("Take your time."))
        self.assertIsNone(tts_stream.cache_path("The dent is on my car in HSR Layout."))

    def test_stt_concurrency_and_session_limit(self):
        self.assertTrue(asyncio.run(security.acquire_stt()))
        self.assertFalse(asyncio.run(security.acquire_stt()))
        security.release_stt()
        security.stt_sessions = security.STT_CAP
        self.assertFalse(asyncio.run(security.acquire_stt()))

    def test_websocket_rejects_missing_cookie(self):
        from starlette.websockets import WebSocketDisconnect
        with self.assertRaises(WebSocketDisconnect):
            with self.client.websocket_connect("/api/voice/stt/stream", headers={"origin": "https://demo.example"}):
                pass

if __name__ == "__main__": unittest.main()
