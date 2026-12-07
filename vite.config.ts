import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

// The public demo serves only the app's known development assets and API.
function publicDemoGuard(): Plugin {
  return { name: 'public-demo-guard', configureServer(server) {
    if (process.env.MOCK_ONLY !== '1') return;
    server.middlewares.use((req, res, next) => {
      let path: string;
      try { path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
      const safePath = !path.split('/').some(part => part.startsWith('.') || part === 'backend' || part === 'reference');
      const allowed = path === '/' || path === '/index.html' || path === '/@vite/client' || path === '/@react-refresh' || path === '/node_modules/vite/dist/client/env.mjs' || path.startsWith('/src/') || path.startsWith('/node_modules/.vite/') || path === '/api/health' || path === '/api/understand';
      if (!allowed || (!safePath && !path.startsWith('/node_modules/.vite/'))) { res.writeHead(404).end(); return; }
      next();
    });
  } };
}

export default defineConfig(({ mode }) => ({
  define: { 'import.meta.env.VITE_MOCK_ENGINE': JSON.stringify(mode === 'mock') },
  plugins: [publicDemoGuard(), tailwindcss(), react()],
  optimizeDeps: { entries: ['index.html'] },
  server: { allowedHosts: process.env.MOCK_ONLY === '1' ? ['.trycloudflare.com', '.loca.lt', '.ngrok-free.app', '.ngrok.app', '.ngrok.io'] : [], strictPort: true, proxy: { '/api': { target: process.env.LOCAL_API_ORIGIN || 'http://127.0.0.1:8000', ws: true } } },
}))
