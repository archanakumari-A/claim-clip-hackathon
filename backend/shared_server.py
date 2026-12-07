"""Start a share server, reading the ephemeral capability from a private pipe."""
import os
import sys

token = sys.stdin.read(256).strip()
if len(token) < 32:
    raise SystemExit("Missing share token")
os.environ["SHARE_TOKEN"] = token
os.environ["MOCK_ONLY"] = "0"
os.environ["VOICE_PROVIDER"] = "gnani"

import uvicorn
uvicorn.run("backend.main:app", host="127.0.0.1", port=8011, access_log=False, log_level="warning")
