import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

const port = await new Promise(resolve => {
  const server = createServer();
  server.listen(0, '127.0.0.1', () => { const port = server.address().port; server.close(() => resolve(port)); });
});
const child = spawn(process.execPath, ['scripts/mock-backend.mjs'], { env: { PATH: process.env.PATH, MOCK_BACKEND_PORT: String(port), GNANI_API_KEY: 'must-not-be-used' }, stdio: 'ignore' });
const origin = `http://127.0.0.1:${port}`;
try {
  let ready = false;
  for (let i = 0; i < 40 && !ready; i++) {
    try { ready = (await fetch(`${origin}/api/health`)).ok; } catch { await new Promise(resolve => setTimeout(resolve, 50)); }
  }
  assert.ok(ready, 'mock backend started');
  assert.deepEqual(await (await fetch(`${origin}/api/voice/config`)).json(), { provider: 'browser', voice: 'browser' });
  assert.equal((await fetch(`${origin}/api/understand`, { method: 'POST' })).status, 503);
  assert.equal((await fetch(`${origin}/api/voice/tts`, { method: 'POST' })).status, 404);
  assert.equal((await fetch(`${origin}/api/share/links`)).status, 404);
  console.log('Mock sharing backend tests passed');
} finally { child.kill('SIGTERM'); }
