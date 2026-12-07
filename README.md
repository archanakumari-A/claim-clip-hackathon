# Claim Owner prototype

English, voice-first prototype with a guided video capture demo. Use fictional information only. The car is a labelled sample, no calls are made, and the wordmark is a placeholder.

## Run locally

The ACKO packages use the registry in `.npmrc`, which may require access to ACKO's network.

```sh
npm install
npm run dev
```

For Gnani, set the key in the ignored root `.env` (never commit it):

```sh
GNANI_API_KEY=your_key_here
```

Start the API in another terminal (the Vite dev server proxies `/api` to it):

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

The API health endpoint is `http://localhost:8000/api/health`. If the model is unavailable, the app falls back to limited English keyword matching. The key stays on the server; audio and fictional claim facts are sent to Gnani. Do not expose the unauthenticated development API to the internet. Vite's production preview does not proxy `/api`.

## Video capture demo

Use Chrome on Android for the best speech recognition support. iPhone Safari speech recognition can be unreliable; tap the orb to start listening and use the always-visible tap backup when needed. iPhone motion access requires the user to tap Allow. Headphones are strongly advised for car tests. Speech may be processed by the browser's speech provider, and microphone, camera and motion access normally require HTTPS except on localhost.

Choose the damage side, allow the camera, and allow motion or select manual side selection. Location is optional and stays in memory on the device. On desktop use manual selection to move through eight sides; on a phone turn it landscape. Start at the front for every recording, including retries. The timer limits each attempt to five minutes. Review the locally recorded clips before submitting. Nothing is uploaded: recordings and selected frames exist only in browser memory and disappear when the flow is left or reloaded. The mock analyzer receives selected frames locally and returns a fictional, fixed estimate, not findings from the video.

Live vehicle framing uses TensorFlow.js COCO-SSD lite_mobilenet_v2 in the browser. Its model files are downloaded from Google's model hosting on first use; the camera images are not uploaded for this. It detects cars, buses and trucks; the wheel and bumper boxes are proportional approximations, not part detections. The target is up to five checks per second, subject to device speed. Light, glare and sharpness thresholds are heuristics; the heading is a rough, drifting proxy for position and cannot verify physical coverage. Average-hash deduplication can reject similar close-ups. Press `D` or use `?debug=1` to see metrics and the last-turn LLM on/off status. Test on a real phone before relying on guidance.

**Damage detection is not implemented.** The local mock analyzer returns a fictional result and estimated cost and time; it does not inspect the image, track damage, or filter reflections. No `/analyze` upload is enabled: although the requested Ronak021 model file exists, its README explicitly identifies CarDD as its training data, prohibited by this brief. No claim is submitted. See `THIRD_PARTY.md` for sources and licensing. Do not use this demo for actual claim assessment.

The notes use constrained clean templates, not raw speech. Recognized words appear only in the `D` diagnostics panel. Extraction is intentionally conservative and may ask again if a fact is unrecognized; the summary waits for all required facts. The local microphone level meter uses Web Audio while listening and stops its microphone stream after the turn. Speech recognition may separately use the browser's speech provider. The listening ding depends on browser audio permissions and autoplay policy.

Ending the conversation or 30 seconds of listening silence saves the conversation facts, current step and sample car in this browser's localStorage. The draft remains on this device until browser storage is cleared or a later draft overwrites it; it is not a submitted claim. Browser storage may be unavailable or cleared by private browsing. Use fictional details and avoid shared devices. Continue is also available on the welcome screen after a reload. Silence prompts pause the silence clock while the assistant speaks.

For a plumbing check, the three-second `reference/InsureAutoAI/ml-backend/data/test_videos/api_test_sample.mp4` was converted temporarily to a browser-compatible format, looped into a simulated camera stream and advanced through sectors manually. It reached the mock result; this is not a physical walk-around, detector evaluation, or claim assessment. The converted file was removed after the check.

## Phone testing over mobile data

Install dependencies as above, install Cloudflare's quick tunnel with `brew install cloudflared`, and run `npm run share`. It builds the app, starts a loopback-only Gnani server on port 8011, and prints QR codes and links for **FULL FLOW** and **VEHICLE SURVEY ONLY**, plus a laptop QR page at `/links?token=…`. Both modes share the same secret and quota. The survey link starts with a fictional rear-bumper dent and goes to camera and motion permissions. Add `&car=suv`, `&car=hatchback`, or `&car=sedan` to change the guide's body type, or `&debug=1` to open diagnostics. These options can be combined.

Anyone with a link can access the demo and use the quota: do not forward it and **use fictional data only**. The token appears in the link's query string and may be recorded by intermediaries or browser history before it is exchanged for a secure session cookie; keep links and QR codes private. The session expires after 20 minutes, with a cap of 30 outbound LLM attempts, 12,000 TTS characters and 60 STT sessions; one STT connection is allowed at a time. Fixed cached phrases do not consume the TTS cap. Press Ctrl+C to stop early. The laptop must stay awake and online. This is a demo guard, not a production identity system.

If Cloudflare is blocked, do not expose the local development server as a fallback: it has no share protection. For a hosted alternative see [DEPLOY.md](DEPLOY.md).
# Gnani v10 integration (in progress)

Create an API key at https://app.gnani.ai/voice with STT, TTS and early-access LLM scopes. Put `GNANI_API_KEY` in the ignored root `.env`; never put credentials in `.env.example` or client code. See `.env.example` for model and provider settings. Install backend dependencies with `.venv/bin/pip install -r backend/requirements.txt` and run `npm run test:gnani` for live LLM, TTS and prerecorded REST STT smoke tests. These tests consume provider quota. A browser provider is used when no Gnani key is configured or `VOICE_PROVIDER=browser`.

For local-only testing run `.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --no-access-log` and `npm run dev -- --host 127.0.0.1`. Do not expose the credential-enabled development server: its endpoints have no user authentication. `npm run share` uses its separate token-protected server. Audio and transcripts are sent to Gnani when enabled.

Gnani documents a free LLM limit of one active request, one request per second, 60 per minute and 100,000 tokens per day, reset at midnight India time. Budget for a paid plan if the planned demo exceeds the quota (roughly 6–10 ten-turn runs at 10–15k tokens each). The debug token counter is in memory and resets on server restart; it is not a reliable account-wide billing counter. A 401 indicates an invalid or missing key, 403 may indicate missing scope or credits, and 429 means throttling or quota exhaustion; check the Gnani dashboard or contact Gnani. The Gnani model response is untrusted and the local keyword engine is used if it fails.

**Not yet v10-complete:** Fixed phrases are cached on first successful synthesis in ignored `.tts-cache/`; other replies stream as PCM. Gnani accepted `indic-auto` and transcribed synthetic English, Hindi and mixed samples, but real-phone speech and end-to-end Hindi conversation are not validated. Several scenario and permission UI integrations, interruption/reconnection, persistent quota tracking, complete number verbalisation, dashboard setup and voice selection remain unfinished. Damage analysis remains simulated. Do not use this prototype for real claims.
