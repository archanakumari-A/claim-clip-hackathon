import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import net from 'node:net';
import { createInterface } from 'node:readline';
import { existsSync, openSync, closeSync } from 'node:fs';
import qrcode from 'qrcode-terminal';

if (spawnSync('which', ['cloudflared'], { stdio: 'ignore' }).status !== 0) {
  console.error('cloudflared is required. Install it with: brew install cloudflared');
  process.exit(1);
}
const port = 8011;
const free = await new Promise(resolve => { const s = net.createServer(); s.once('error', () => resolve(false)); s.listen(port, '127.0.0.1', () => s.close(() => resolve(true))); });
if (!free) { console.error(`Port ${port} is in use; no existing server was stopped.`); process.exit(1); }
const build = spawnSync('npm', ['run', 'build'], { stdio: 'inherit' });
if (build.status !== 0) process.exit(1);
const token = randomBytes(32).toString('base64url');
const python = process.env.SHARE_PYTHON || (existsSync('.venv/bin/python') ? '.venv/bin/python' : 'python3');
const children = []; let exiting = false; let expiry;
function stop(code = 0) { if (exiting) return; exiting = true; clearTimeout(expiry); for (const child of children) child.kill('SIGTERM'); process.exitCode = code; }
function run(command, args, options = {}) {
  const child = spawn(command, args, { ...options, env: { ...process.env, MOCK_ONLY: '0', VOICE_PROVIDER: 'gnani' } }); children.push(child);
  child.on('error', () => { console.error('A sharing process failed to start.'); stop(1); });
  child.on('exit', (code, signal) => { if (!exiting) { console.error(`A sharing process stopped (${signal || code}).`); stop(1); } });
  return child;
}
process.on('SIGINT', () => stop()); process.on('SIGTERM', () => stop());
const nullfd = openSync('/dev/null', 'r');
const backend = run(python, ['-m', 'backend.shared_server'], { stdio: ['pipe', nullfd, nullfd] });
backend.stdin.end(token);
closeSync(nullfd);
expiry = setTimeout(() => { console.log('Share session expired after 20 minutes.'); stop(); }, 20 * 60 * 1000);
const tunnel = run('cloudflared', ['tunnel', '--protocol', 'http2', '--url', `http://127.0.0.1:${port}`], { stdio: ['ignore', 'pipe', 'pipe'] });
let printed = false;
for (const stream of [tunnel.stdout, tunnel.stderr]) createInterface({ input: stream }).on('line', line => {
  const url = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)?.[0];
  if (url && !printed) {
    printed = true; const full = `${url}/?token=${token}`; const survey = `${full}&start=survey`; const links = `${url}/links?token=${token}`;
    console.log(`\nProtected Gnani demo (20 minutes). Anyone with a link can use the demo and your quota. Use fictional details only. Limits: 30 LLM requests, 12,000 TTS characters, 60 STT sessions (one at a time). Ctrl+C stops sharing.\n`);
    console.log(`FULL FLOW\n${full}`);
    qrcode.generate(full, { small: true });
    console.log(`\nVEHICLE SURVEY ONLY\n${survey}`);
    qrcode.generate(survey, { small: true });
    console.log(`\nLaptop QR page: ${links}\nKeep all links private.`);
  }
});
