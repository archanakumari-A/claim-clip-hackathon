# Hosted phone-testing alternative

This is a demo, not a production claim service. Use fictional data only. A public URL can be accessed by anyone who has it. Camera, motion, speech and storage behavior vary by phone and browser. Hosting providers can change or discontinue free tiers; verify availability and limits before deploying. The result is simulated, not a repair estimate.

## FastAPI on Render

1. Put the project in a private repository that Render can access. Keep `backend/.env` and all keys out of the repository.
2. Create a Render Python web service from the repository. Set build command `pip install -r backend/requirements.txt` and start command `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`. Select an available free tier if offered.
3. In the service's environment dashboard set `MOCK_ONLY=1`. Do not set real claim or provider credentials for a public demo. If a separate private deployment uses the model, set `LLM_API_KEY` and `LLM_MODEL` only in the backend dashboard; never put LLM, Sarvam or Gnani credentials in frontend variables, Vite source or Vercel/Netlify settings. This prototype does not call Sarvam or Gnani.
4. Check `https://YOUR-RENDER-HOST/api/health`. Free instances may sleep and cold-start.

## Frontend on Vercel or Netlify

1. Deploy the frontend from the same private repository using `npm install` and `npm run build`, publishing `dist`. The ACKO packages in `.npmrc` use an internal registry; the build provider must be able to reach it, or use an approved build environment and deployment process. Do not expose registry credentials in frontend code.
2. Configure an **HTTPS same-origin rewrite** from `/api/*` to `https://YOUR-RENDER-HOST/api/*` in the platform dashboard or deployment configuration. For Vercel, a `vercel.json` rewrite has source `/api/:path*` and destination `https://YOUR-RENDER-HOST/api/:path*`. For Netlify, a proxy redirect maps `/api/*` to `https://YOUR-RENDER-HOST/api/:splat` with status 200. Replace the host with the deployed API; do not commit a key.
3. Open the deployed frontend's `/api/health` URL to verify the rewrite, then test on a phone over mobile data. The frontend and backend should both be HTTPS. Open `?debug=1` to inspect permission and speech availability.

As an alternative backend host, deploy the same FastAPI command to Fly.io, binding `0.0.0.0` to the port configured by Fly, and set `MOCK_ONLY=1` with its secrets/config tooling. Verify current pricing and free allowances before use. Neither static hosting nor a tunnel makes this prototype authenticated or suitable for real customer data.
