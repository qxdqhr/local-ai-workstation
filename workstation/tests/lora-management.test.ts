import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { configureCore, resetCoreConfig } from '../packages/core/src/config.ts';
import { loraManage } from '../packages/core/src/models/lora-management.ts';
import { lorasGet, loraPreviewGet } from '../packages/core/src/comic/loras-http.ts';
import { loraIndexFile, readLoraIndex, changeLoraIndex } from '../packages/core/src/models/lora-store.ts';

test('LoRA management persistence, scan, trash, validation and preview', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-lora-crud-'));
  const oldHome = process.env.LOCAL_AI_HOME, oldConfig = process.env.LOCAL_AI_CONFIG;
  process.env.LOCAL_AI_HOME = root; process.env.LOCAL_AI_CONFIG = path.join(root, 'config.json');
  configureCore({ root, workstation: path.join(root, 'workstation') });
  const dir = path.join(root, 'models/comfyui/loras'); fs.mkdirSync(dir, { recursive: true });
  const call = async (method: string, route: string, body?: any) => {
    const response = await loraManage(new Request('http://localhost' + route, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }), route.split('?')[0]);
    assert.ok(response); return { status: response.status, ...await response.json() };
  };
  try {
    fs.writeFileSync(path.join(dir, 'local.safetensors'), 'weights');
    assert.deepEqual((await call('POST', '/loras/import-local', { scan: true })).data, ['local.safetensors']);
    let result = await call('POST', '/loras', { name: 'local.safetensors', kind: 'quality' });
    assert.equal(result.ok, true); assert.equal(result.data.present, true); assert.equal(result.data.sizeBytes, 7);
    result = await call('PATCH', '/loras/local.safetensors', { label: 'Renamed', kind: 'slider', trigger: 'test', downloads: 3 });
    assert.equal(result.data.label, 'Renamed'); assert.equal(result.data.kind, 'slider');
    assert.equal(readLoraIndex().items['local.safetensors'].trigger, 'test');
    assert.equal((await lorasGet().json()).items[0].downloads, 3);
    const form = new FormData(); form.set('file', new File([new Uint8Array([137,80,78,71,13,10,26,10])], 'test.png', { type: 'image/png' }));
    const uploaded = await loraManage(new Request('http://localhost/loras/local.safetensors/preview', { method: 'POST', body: form }), '/loras/local.safetensors/preview');
    assert.equal(uploaded?.status, 200); assert.equal(loraPreviewGet('local.safetensors').status, 200);
    const remove = new FormData(); remove.set('remove', 'true');
    await loraManage(new Request('http://localhost/loras/local.safetensors/preview', { method: 'POST', body: remove }), '/loras/local.safetensors/preview');
    await call('PATCH', '/loras/local.safetensors', { note: 'keep removed preview' });
    assert.equal(loraPreviewGet('local.safetensors').status, 404);
    assert.equal((await call('DELETE', '/loras/local.safetensors')).ok, true);
    assert.equal(fs.existsSync(path.join(dir, 'local.safetensors')), true);
    assert.equal((await lorasGet().json()).items.length, 0);
    result = await call('POST', '/loras/import-local', { names: ['local.safetensors'] });
    assert.equal(result.data[0].present, true);
    result = await call('DELETE', '/loras/local.safetensors?purge=true');
    assert.equal(fs.existsSync(path.join(dir, 'local.safetensors')), false);
    assert.equal(fs.readFileSync(result.data.trash[0], 'utf8'), 'weights');
    assert.ok(result.data.trash[0].includes('_trash'));
    for (const name of ['../outside.safetensors', 'C:\\outside.safetensors', 'CON.safetensors', '__proto__']) assert.equal((await call('POST', '/loras', { name, downloadUrl: 'https://example.com/file' })).status, 400);
    assert.equal((await call('PATCH', '/loras/%2e%2e%2foutside.safetensors', { label: 'bad' })).status, 400);
    assert.equal((await call('POST', '/loras', { name: 'missing.safetensors' })).status, 400);
    assert.equal((await call('POST', '/loras', { name: 'remote.safetensors', downloadUrl: 'https://example.com/file' })).ok, true);
    assert.equal((await call('PATCH', '/loras/remote.safetensors', { name: 'rename.safetensors' })).status, 400);
    assert.equal((await call('PATCH', '/loras/remote.safetensors', { strengthHint: { model: null, clip: 1 } })).status, 400);
    const before = fs.readFileSync(loraIndexFile(), 'utf8');
    assert.throws(() => changeLoraIndex(index => { index.deleted.push('remote.safetensors'); throw Error('failure'); }));
    assert.equal(fs.readFileSync(loraIndexFile(), 'utf8'), before);
    fs.writeFileSync(loraIndexFile() + '.lock', '');
    assert.equal((await call('PATCH', '/loras/remote.safetensors', { label: 'blocked' })).status, 400);
    fs.unlinkSync(loraIndexFile() + '.lock');
    assert.equal(fs.readdirSync(path.dirname(loraIndexFile())).some(name => name.endsWith('.tmp')), false);
  } finally {
    resetCoreConfig(); if (oldHome === undefined) delete process.env.LOCAL_AI_HOME; else process.env.LOCAL_AI_HOME = oldHome;
    if (oldConfig === undefined) delete process.env.LOCAL_AI_CONFIG; else process.env.LOCAL_AI_CONFIG = oldConfig;
    fs.rmSync(root, { recursive: true, force: true });
  }
});
