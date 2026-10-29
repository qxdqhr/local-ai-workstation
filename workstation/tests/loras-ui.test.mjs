import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import { transformSync } from 'esbuild';

const source = fs.readFileSync(new URL('../packages/ui/src/comic/comic-loras.tsx', import.meta.url), 'utf8');
const compiled = transformSync(source, { loader: 'tsx', format: 'cjs', jsx: 'automatic' }).code;
const flush = () => new Promise(resolve => setImmediate(resolve));
const fixture = (name, present = true) => ({ name, label: name, kind: 'style', baseModels: ['SDXL'], present, catalogued: true, preview: false, usedBy: [] });

function mount(initialStorage = {}) {
  const slots = [];
  let cursor = 0;
  let effects = [];
  let disposed = false;
  let scheduled = false;
  let tree;
  const timers = new Map();
  const storage = new Map(Object.entries(initialStorage));
  const calls = [];
  let items = [fixture('first.safetensors'), fixture('second.safetensors', false)];
  let phase = 'downloading';
  let unknownJob = false;
  const React = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = { value: typeof initial === 'function' ? initial() : initial };
      return [slots[index].value, next => {
        if (disposed) return;
        slots[index].value = typeof next === 'function' ? next(slots[index].value) : next;
        if (!scheduled) { scheduled = true; queueMicrotask(render); }
      }];
    },
    useRef(value) { const index = cursor++; return slots[index] ||= { current: value }; },
    useCallback(callback, deps) {
      const index = cursor++;
      if (!slots[index] || deps.some((dep, i) => dep !== slots[index].deps[i])) slots[index] = { value: callback, deps };
      return slots[index].value;
    },
    useEffect(effect, deps) {
      const index = cursor++;
      const old = slots[index];
      if (!old || deps.some((dep, i) => dep !== old.deps[i])) {
        slots[index] = { deps, cleanup: old?.cleanup };
        effects.push(() => { old?.cleanup?.(); slots[index].cleanup = effect(); });
      }
    },
  };
  const primitives = Object.fromEntries(['Button', 'Card', 'Input', 'Pill', 'Select'].map(name => [name, function Control() {}]));
  primitives.cx = (...args) => args.filter(Boolean).join(' ');
  const context = {
    exports: {}, module: { exports: {} }, AbortController,
    queueMicrotask,
    sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    setTimeout: callback => { const id = Symbol(); timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id),
    fetch: async (url, options = {}) => {
      calls.push({ url, options });
      const job = { id: 'job-1', url: 'https://civitai.com/models/1', phase, bytes: 1024, totalBytes: 2048,
        name: 'new.safetensors', result: phase === 'completed' ? { name: 'new.safetensors', bytes: 2048 } : undefined,
        error: phase === 'failed' ? '模型文件校验失败' : undefined };
      if (url === '/api/loras') return Response.json({ items });
      if (url === '/api/loras/import') return Response.json({ ok: true, job }, { status: 202 });
      if (url === '/api/loras/import/job-1') return unknownJob ? Response.json({ error: '导入任务已失效' }, { status: 404 }) : Response.json({ job });
      throw new Error(`Unexpected ${url}`);
    },
    require(name) {
      if (name === 'react') return React;
      if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
      if (name === '../api') return { api: url => '/api' + url, routeMissingMessage: () => null };
      if (name === '../primitives') return primitives;
      if (name === '../image-lightbox') return { ImageLightbox() {} };
      throw new Error(name);
    },
  };
  vm.runInNewContext(compiled, context);
  const Component = context.module.exports.default;
  function render() {
    if (disposed) return;
    scheduled = false; cursor = 0; effects = [];
    tree = Component({ current: 'SDXL' });
    effects.forEach(effect => effect());
  }
  const nodes = () => {
    const all = [];
    const visit = node => {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node || typeof node !== 'object' || !node.props) return;
      all.push(node); visit(node.props.children);
    };
    visit(tree); return all;
  };
  const text = () => nodes().flatMap(node => {
    const children = [node.props.children].flat(Infinity);
    return children.filter(value => typeof value === 'string');
  }).join(' ');
  render();
  return {
    calls, storage, nodes, text,
    control: label => nodes().find(node => node.props['aria-label'] === label),
    cards: () => nodes().filter(node => node.type?.name === 'LoraCard'),
    tick: async () => { const pending = [...timers.values()]; timers.clear(); pending.forEach(callback => callback()); await flush(); },
    complete: () => { phase = 'completed'; items = [...items, fixture('new.safetensors')]; },
    fail: () => { phase = 'failed'; },
    expire: () => { unknownJob = true; },
    dispose() { disposed = true; slots.forEach(slot => slot?.cleanup?.()); },
  };
}

test('LoRA 页面使用普通网格，搜索与状态筛选可组合', async () => {
  const app = mount();
  try {
    await flush();
    assert.equal(app.cards().length, 2);
    assert.ok(app.nodes().some(node => node.props.className?.includes('grid-cols-1')));
    assert.ok(!app.nodes().some(node => /(?:^|\s)(?:\w+:)?columns-/.test(node.props.className || '')));
    app.control('搜索 LoRA').props.onChange({ target: { value: 'second' } }); await flush();
    assert.equal(app.cards().length, 1);
    app.control('下载状态').props.onChange({ target: { value: 'local' } }); await flush();
    assert.equal(app.cards().length, 0);
    assert.match(app.text(), /没有符合条件/);
  } finally { app.dispose(); }
});

test('提交一次即下载，显示进度，完成后自动刷新并解除锁定', async () => {
  const app = mount();
  try {
    await flush();
    app.control('Civitai 模型链接').props.onChange({ target: { value: 'https://civitai.com/models/1' } }); await flush();
    const form = app.nodes().find(node => node.type === 'form');
    form.props.onSubmit({ preventDefault() {} });
    form.props.onSubmit({ preventDefault() {} });
    await flush();
    assert.equal(app.calls.filter(call => call.url === '/api/loras/import').length, 1);
    assert.ok(app.text().includes('正在下载'));
    assert.ok(app.nodes().find(node => node.type === 'progress'));
    assert.equal(app.storage.get('ws-lora-import'), 'job-1');
    app.complete(); await app.tick(); await flush();
    assert.match(app.text(), /已下载 new.safetensors/);
    assert.equal(app.cards().length, 3);
    assert.equal(app.control('Civitai 模型链接').props.disabled, false);
    assert.equal(app.storage.has('ws-lora-import'), false);
  } finally { app.dispose(); }
});

test('页面重开后恢复当前导入任务，不重复提交下载', async () => {
  const app = mount({ 'ws-lora-import': 'job-1' });
  try {
    await flush();
    assert.match(app.text(), /正在下载/);
    assert.equal(app.calls.filter(call => call.url === '/api/loras/import').length, 0);
    app.complete(); await app.tick();
    assert.match(app.text(), /已下载 new.safetensors/);
  } finally { app.dispose(); }
});

test('失败显示原因并允许重试，失效任务解除锁定', async () => {
  const app = mount({ 'ws-lora-import': 'job-1' });
  try {
    await flush(); app.fail(); await app.tick();
    assert.match(app.text(), /模型文件校验失败/);
    assert.match(app.text(), /重试导入/);
    assert.equal(app.control('Civitai 模型链接').props.disabled, false);
  } finally { app.dispose(); }
  const expired = mount({ 'ws-lora-import': 'job-1' });
  try {
    expired.expire(); await flush(); await expired.tick();
    assert.equal(expired.storage.has('ws-lora-import'), false);
    assert.equal(expired.control('Civitai 模型链接').props.disabled, false);
  } finally { expired.dispose(); }
});
