import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-prompts-http-'));
const bundle = path.join(dir, 'route.mjs');
await build({ stdin: { contents: `export {handlePrompts} from './packages/plugin/src/host/prompts-route.ts'; export {PromptStore} from './packages/core/src/prompts/store.ts';`, resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'esm', outfile: bundle });
const { handlePrompts, PromptStore } = await import(pathToFileURL(bundle).href);
const store = new PromptStore(path.join(dir, 'prompts.json'), path.join(dir, 'old.json'));
const server = http.createServer(async (req, res) => { if (!await handlePrompts(req, res, new URL(req.url, 'http://localhost').pathname, store)) { res.writeHead(404); res.end(); } });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
try {
  const initial = await (await fetch(base + '/prompts')).json();
  const content = { name: 'HTTP 词条', text: 'hello world', polarity: 'positive', categories: { work: [], character: [], plot: [] }, tags: [], note: '', source: '', constraints: {} };
  const post = body => fetch(base + '/prompts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const body = { expected: { revision: initial.library.revision, etag: initial.etag }, command: { action: 'create', content } };
  assert.equal((await post(body)).status, 200);
  assert.equal((await post(body)).status, 409);
  assert.equal((await (await fetch(base + '/prompts?q=world')).json()).entries.length, 1);
  assert.equal((await (await fetch(base + '/prompts?q=absent')).json()).entries.length, 0);
  assert.equal((await fetch(base + '/prompts/entry/missing')).status, 404);
  assert.equal((await fetch(base + '/prompts', { method: 'POST', body: '{' })).status, 400);
  assert.equal((await fetch(base + '/prompts', { method: 'DELETE' })).status, 405);
  console.log('PASS prompts HTTP: create/read/search; stale write=409; missing=404; malformed JSON=400; unsupported method=405');
} finally { await new Promise(r => server.close(r)); fs.rmSync(dir, { recursive: true, force: true }); }
