import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-lora-smoke-'));
process.env.LOCAL_AI_HOME = root; process.env.LOCAL_AI_CONFIG = path.join(root, 'config.json');
try {
  const host = await import('../packages/plugin/dist/host.js'); let route;
  host.apply({ effect: f => f(), webServer: { register: r => { route = r; return () => {}; } }, tools: { register: () => () => {} } }, { root, manageProcesses: false });
  async function call(method, url, body) {
    const res = { statusCode: 0, on() {}, setHeader() {}, end(body) { this.body = JSON.parse(String(body)); } };
    await route.handler({ method, url: '/dsh-local/ws' + url, body, headers: { 'content-type': 'application/json' }, socket: { remoteAddress: '127.0.0.1' } }, res);
    return res;
  }
  const dir = path.join(root, 'work/loras'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'smoke.safetensors'), 'weights');
  assert.equal((await call('POST', '/loras', { name: 'smoke.safetensors' })).body.ok, true);
  assert.equal((await call('PATCH', '/loras/smoke.safetensors', { label: 'smoke edit', kind: 'detail' })).body.data.label, 'smoke edit');
  assert.equal((await call('GET', '/loras')).body.items[0].kind, 'detail');
  assert.equal((await call('POST', '/loras', { name: '../escape.safetensors', downloadUrl: 'https://example.com/file' })).statusCode, 400);
  assert.equal((await call('DELETE', '/loras/%2e%2e%5cescape.safetensors')).statusCode, 400);
  assert.equal((await call('DELETE', '/loras/smoke.safetensors?purge=true')).body.ok, true);
  assert.equal(fs.existsSync(path.join(dir, 'smoke.safetensors')), false);
  console.log('[smoke] LoRA POST/PATCH/DELETE and unsafe names: ok');
} finally { fs.rmSync(root, { recursive: true, force: true }); }
