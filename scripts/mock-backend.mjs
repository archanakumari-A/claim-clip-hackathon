// Public phone tests must never read credentials or call external AI providers.
import { createServer } from 'node:http';

const server = createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json');
  const path = new URL(req.url || '/', 'http://localhost').pathname;
  if (req.method === 'GET' && path === '/api/health') return res.end(JSON.stringify({ status: 'ok', mode: 'mock' }));
  if (req.method === 'GET' && path === '/api/voice/config') return res.end(JSON.stringify({ provider: 'browser', voice: 'browser' }));
  if (req.method === 'POST' && path === '/api/understand') { res.statusCode = 503; return res.end(JSON.stringify({ detail: 'Offline mock mode' })); }
  res.statusCode = 404;
  res.end(JSON.stringify({ detail: 'Not found' }));
});
server.listen(Number(process.env.MOCK_BACKEND_PORT || 8011), '127.0.0.1');
