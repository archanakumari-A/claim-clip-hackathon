import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('backend/share_security.py', 'utf8');
const script = source.match(/<script>\s*([\s\S]*?)\s*<\/script>/)?.[1];
assert.ok(script);
async function check(input, expectedUrl, expectedToken) {
  let replaced; let posted; let reloaded = false;
  const location = new URL(input);
  location.reload = () => { reloaded = true; };
  const status = { textContent: '' };
  runInNewContext(script, {
    URL, location, history: { replaceState: (_a, _b, value) => { replaced = value; } },
    document: { getElementById: () => status },
    fetch: async (_url, options) => { posted = JSON.parse(options.body).token; return { ok: true }; },
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(replaced, expectedUrl);
  assert.equal(posted, expectedToken);
  assert.equal(reloaded, true);
}
await check('https://demo.example/?token=abc&start=survey&car=suv&debug=1', '/?start=survey&car=suv&debug=1', 'abc');
await check('https://demo.example/links?token=abc', '/links', 'abc');
await check('https://demo.example/#oldtoken', '/', 'oldtoken');
console.log('Share bootstrap query and legacy fragment tests passed');
