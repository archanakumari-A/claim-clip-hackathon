import json
import os
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

from backend.main import app
from backend import gnani


class BackendTests(unittest.TestCase):
    def test_gnani_receives_redacted_full_history(self):
        facts = {"car_with": "unknown", "who_hurt": "unknown", "what_happened": None, "damage_type": None, "damage_part": None, "when": None, "where": None, "drivable": "unknown"}
        turn = {"facts": facts, "reply": "Is everyone okay?", "state": "collecting", "ask": "who_hurt"}
        response = httpx.Response(200, json={"choices": [{"finish_reason": "stop", "message": {"content": json.dumps(turn)}}]}, request=httpx.Request("POST", "https://api.vachana.ai/v1/chat/completions"))
        client = AsyncMock()
        client.__aenter__.return_value.post.return_value = response
        async def immediate(fn):
            return await fn()
        with patch.dict(os.environ, {"GNANI_API_KEY": "test-secret", "VOICE_PROVIDER": "gnani", "MOCK_ONLY": "0"}), patch("backend.gnani.httpx.AsyncClient", return_value=client), patch.object(gnani.llm_limit, "run", side_effect=immediate):
            result = TestClient(app).post("/api/understand", json={"transcript": "yes", "state": {"question": "injuries", "history": [{"question": "opening", "text": "My car was hit, email me at demo@example.com"}]}})
        self.assertEqual(result.status_code, 200)
        sent = client.__aenter__.return_value.post.call_args.kwargs["json"]
        content = json.loads(sent["messages"][1]["content"])
        self.assertEqual(content["conversation_so_far"][0]["question"], "opening")
        self.assertIn("[email]", content["conversation_so_far"][0]["text"])
        self.assertEqual(content["transcript"], "yes")
        self.assertNotIn("test-secret", result.text)

    def test_mock_only_never_calls_provider_even_with_key(self):
        with patch.dict(os.environ, {"LLM_API_KEY": "test-secret", "MOCK_ONLY": "1"}), patch("backend.main.httpx.AsyncClient") as provider:
            response = TestClient(app).post("/api/understand", json={"transcript": "sample", "state": {}})
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("test-secret", response.text)
        provider.assert_not_called()
    def test_missing_key_falls_back_without_exposing_secrets(self):
        with patch.dict(os.environ, {"LLM_API_KEY": "", "GNANI_API_KEY": ""}):
            response = TestClient(app).post("/api/understand", json={"transcript": "sample", "state": {}})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["detail"], "Model not configured")

    def test_model_request_and_response(self):
        payload = {"facts": {"when": "yesterday"}, "impliedFacts": {}, "nextMissing": "where", "reply": "Where was it?"}
        model_response = httpx.Response(200, json={"choices": [{"message": {"content": json.dumps(payload)}}]}, request=httpx.Request("POST", "https://api.openai.com/v1/chat/completions"))
        client = AsyncMock()
        client.__aenter__.return_value.post.return_value = model_response
        with patch.dict(os.environ, {"LLM_API_KEY": "test-secret", "GNANI_API_KEY": ""}), patch("backend.main.httpx.AsyncClient", return_value=client):
            response = TestClient(app).post("/api/understand", json={"transcript": "yesterday", "state": {}})
        self.assertEqual(response.json(), payload)
        self.assertNotIn("test-secret", response.text)
        self.assertEqual(client.__aenter__.return_value.post.call_args.kwargs["headers"]["Authorization"], "Bearer test-secret")


if __name__ == "__main__":
    unittest.main()
