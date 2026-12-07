import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'

// The public demo serves only the app's known development assets and API.
function publicDemoGuard(): Plugin {
  return { name: 'public-demo-guard', configureServer(server) {
    server.middlewares.use((req, res, next) => {
      let path: string;
      try { path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
      if (path === '/api/local-tunnel') {
        const remote = req.socket.remoteAddress ?? '';
        const local = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
        const host = (req.headers.host ?? '').split(':')[0];
        if (!local || !['localhost', '127.0.0.1'].includes(host) || req.headers.origin && ![`http://${req.headers.host}`, `https://${req.headers.host}`].includes(req.headers.origin)) { res.writeHead(404).end(); return; }
        let url = '';
        try { url = readFileSync(process.env.SHARE_URL_FILE ?? '', 'utf8').trim(); } catch { /* Not sharing. */ }
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ url })); return;
      }
      if (process.env.MOCK_ONLY !== '1') { next(); return; }
      const safePath = !path.split('/').some(part => part.startsWith('.') || part === 'backend' || part === 'reference');
      const allowed = path === '/' || path === '/qr' || path === '/index.html' || path === '/@vite/client' || path === '/@react-refresh' || path === '/node_modules/vite/dist/client/env.mjs' || path.startsWith('/src/') || path.startsWith('/node_modules/.vite/') || path === '/api/health' || path === '/api/understand' || path === '/api/voice/config';
      if (!allowed || (!safePath && !path.startsWith('/node_modules/.vite/'))) { res.writeHead(404).end(); return; }
      next();
    });
  } };
}

export default defineConfig(({ mode }) => ({
  envDir: process.env.MOCK_ONLY === '1' ? dirname(process.env.SHARE_URL_FILE || '/nonexistent/claim-share-env') : undefined,
  define: { 'import.meta.env.VITE_MOCK_ENGINE': JSON.stringify(mode === 'mock') },
  plugins: [publicDemoGuard(), tailwindcss(), react()],
  optimizeDeps: { entries: ['index.html'] },
  server: { allowedHosts: process.env.MOCK_ONLY === '1' ? ['.trycloudflare.com', '.loca.lt', '.ngrok-free.app', '.ngrok.app', '.ngrok.io'] : [], strictPort: true, proxy: { '/api': { target: process.env.LOCAL_API_ORIGIN || 'http://127.0.0.1:8000', ws: true } } },
}))
