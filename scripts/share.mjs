import { spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { existsSync, mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const temp = mkdtempSync(join(tmpdir(), 'claim-share-'));
const urlFile = join(temp, 'url');
const children = new Set();
let stopped = false;
const safeEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/KEY|TOKEN|SECRET|PASSWORD|^VITE_/i.test(key)));
Object.assign(safeEnv, { MOCK_ONLY: '1', VOICE_PROVIDER: 'browser', LOCAL_API_ORIGIN: 'http://127.0.0.1:8011', SHARE_URL_FILE: urlFile });

function cleanup(code = 0) {
  if (stopped) return;
  stopped = true;
  for (const child of children) child.kill('SIGTERM');
  try { unlinkSync(urlFile); } catch { /* Not created. */ }
  try { rmdirSync(temp); } catch { /* Already removed. */ }
  process.exitCode = code;
}
process.on('SIGINT', () => cleanup());
process.on('SIGTERM', () => cleanup());
if (!existsSync('node_modules/vite/bin/vite.js')) { console.error('Project dependencies are missing. Connect to the ACKO network and run npm install.'); cleanup(1); process.exit(1); }

function start(command, args, essential = false) {
  const child = spawn(command, args, { env: safeEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  children.add(child);
  child.on('exit', (code, signal) => { children.delete(child); if (essential && !stopped) { console.error(`${command} stopped (${signal || code}).`); cleanup(1); } });
  child.on('error', error => { if (essential && !stopped) { console.error(`Could not start ${command}: ${error.message}`); cleanup(1); } });
  return child;
}

async function waitFor(url, timeout = 20000) {
  const deadline = Date.now() + timeout;
  while (!stopped && Date.now() < deadline) {
    try { const result = await fetch(url, { signal: AbortSignal.timeout(3000) }); if (result.ok) return true; } catch { /* Not ready yet. */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  return false;
}

// Do not attach to an unrelated process if a required port is occupied.
import { createServer } from 'node:net';
async function free(port) { return new Promise(resolve => { const server = createServer(); server.once('error', () => resolve(false)); server.listen(port, '127.0.0.1', () => server.close(() => resolve(true))); }); }
for (const port of [5173, 8011]) if (!await free(port)) { console.error(`Port ${port} is in use. Stop the existing server and try again.`); cleanup(1); process.exit(1); }

const backend = start(process.execPath, ['scripts/mock-backend.mjs'], true);
backend.stderr.pipe(process.stderr);
if (!await waitFor('http://127.0.0.1:8011/api/health')) { console.error('Mock backend failed to start.'); cleanup(1); process.exit(1); }
const frontend = start(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173', '--strictPort'], true);
frontend.stderr.pipe(process.stderr);
if (!await waitFor('http://127.0.0.1:5173/')) { console.error('Frontend failed to start. Check that dependencies are installed.'); cleanup(1); process.exit(1); }
let qrcode;
try { qrcode = (await import('qrcode-terminal')).default; }
catch { console.error('QR code dependency unavailable. Install project dependencies and try again.'); cleanup(1); process.exit(1); }

function installed(command) { return spawnSync('which', [command], { stdio: 'ignore' }).status === 0; }
async function tunnel(name, command, args, pattern) {
  console.log(`Trying ${name}…`);
  const child = start(command, args);
  const url = await new Promise(resolve => {
    let done = false;
    const finish = value => { if (done) return; done = true; clearTimeout(timer); resolve(value); };
    const timer = setTimeout(() => finish(''), 30000);
    child.on('error', () => finish(''));
    child.on('exit', () => finish(''));
    for (const stream of [child.stdout, child.stderr]) createInterface({ input: stream }).on('line', line => { const match = line.match(pattern); if (match) finish(match[0]); });
  });
  if (url && children.has(child) && await waitFor(url, 8000) && children.has(child)) {
    child.on('exit', () => { if (!stopped) { console.error(`${name} stopped. Restart npm run share.`); cleanup(1); } });
    return url;
  }
  child.kill('SIGTERM');
  return '';
}

let provider = 'Cloudflare';
let url = installed('cloudflared') ? await tunnel(provider, 'cloudflared', ['tunnel', '--protocol', 'http2', '--url', 'http://127.0.0.1:5173'], /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i) : '';
if (!url) { provider = 'localtunnel'; url = await tunnel(provider, 'npx', ['--yes', 'localtunnel', '--port', '5173'], /https:\/\/[a-z0-9-]+\.loca\.lt/i); }
if (!url && installed('ngrok')) { provider = 'ngrok'; url = await tunnel(provider, 'ngrok', ['http', '5173', '--log=stdout', '--log-format=json'], /https:\/\/[a-z0-9-]+\.(?:ngrok-free\.app|ngrok\.app|ngrok\.io)/i); }
if (!url) { console.error('No tunnel worked. Connect the laptop to your phone hotspot and run npm run share again.'); cleanup(1); process.exit(1); }
writeFileSync(urlFile, url, { mode: 0o600 });
const full = `${url}/`;
const survey = `${full}?start=survey&car=sedan&debug=1`;
console.log(`\n${provider} tunnel ready: ${url}\nAnyone with the link can access this mock-only demo. Use fictional details only. Ctrl+C stops sharing.\n`);
console.log(`Full flow: ${full}`); qrcode.generate(full, { small: true });
console.log(`\nSurvey only: ${survey}`); qrcode.generate(survey, { small: true });
console.log('\nLaptop QR page: http://localhost:5173/qr');
if (url.includes('.loca.lt')) console.log('Localtunnel may show a browser access/password page before the demo.');
if (process.platform === 'darwin') spawn('open', ['http://localhost:5173/qr'], { stdio: 'ignore', detached: true }).unref();
