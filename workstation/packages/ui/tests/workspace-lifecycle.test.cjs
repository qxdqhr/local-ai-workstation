const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');

// Exercise the real hooks with controllable renders, storage events and deferred network responses.
// This covers lifecycle/race behavior; it does not stand in for browser interaction validation.
const source = path.resolve(__dirname, '../src');
const built = esbuild.buildSync({
  stdin: { contents: `export { useTaskPolling } from '${source.replace(/\\/g, '/')}/shared/api/use-task-polling';
    export { useDomainResource } from '${source.replace(/\\/g, '/')}/shared/api/use-domain-resource';
    export { useEditorDraft } from '${source.replace(/\\/g, '/')}/shared/drafts/use-editor-draft';
    export * from '${source.replace(/\\/g, '/')}/shared/drafts/draft-store';
    export * from '${source.replace(/\\/g, '/')}/shared/api/request';`, resolveDir: source },
  bundle: true, write: false, platform: 'node', format: 'cjs',
  external: ['react', '*section-active'],
});
const loaded = new Module(__filename);
loaded.require = name => {
  if (name === 'react') return Object.fromEntries(['useState', 'useEffect', 'useRef'].map(key => [key, (...args) => global.__runtime[key](...args)]));
  if (name.endsWith('section-active')) return { useSectionActive: () => global.__active };
  return require(name);
};
loaded._compile(built.outputFiles[0].text, __filename);
const { useTaskPolling, useDomainResource, useEditorDraft, draftKey, readDraft, mutate, invalidate } = loaded.exports;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return { promise, resolve }; };
function environment() {
  global.__active = true;
  global.window = new EventTarget();
  const storage = new Map();
  global.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  return storage;
}
function mount(hook) {
  const slots = []; let cursor = 0, dirty = true, effects = [], result;
  const runtime = {
    useState(initial) {
      const index = cursor++;
      if (!slots[index]) slots[index] = { value: typeof initial === 'function' ? initial() : initial };
      return [slots[index].value, next => { const value = typeof next === 'function' ? next(slots[index].value) : next; if (!Object.is(value, slots[index].value)) { slots[index].value = value; dirty = true; } }];
    },
    useRef(initial) { const index = cursor++; return slots[index] ?? (slots[index] = { current: initial }); },
    useEffect(effect, deps) {
      const index = cursor++, prior = slots[index];
      if (!prior || !deps || deps.some((value, i) => !Object.is(value, prior.deps[i]))) {
        effects.push(() => { prior?.cleanup?.(); slots[index] = { deps, cleanup: effect() }; });
      }
    },
  };
  const render = () => { global.__runtime = runtime; cursor = 0; effects = []; dirty = false; result = hook(); for (const effect of effects) effect(); return result; };
  const flush = () => { for (let i = 0; dirty && i < 20; i++) render(); assert.equal(dirty, false, 'render settled'); return result; };
  render(); flush();
  return { get value() { return result; }, render, flush, dispose: () => slots.forEach(slot => slot?.cleanup?.()) };
}
function foreignWrite(key, value) {
  localStorage.setItem(key, value);
  const event = new Event('storage'); Object.assign(event, { key, newValue: value }); window.dispatchEvent(event);
}

test('task observation pauses hidden reads, discards aborted results and resumes', async () => {
  environment(); const hook = mount(useTaskPolling); const first = deferred(); let reads = 0, signal; const received = [];
  const task = hook.value(async current => { signal = current; return ++reads === 1 ? first.promise : 2; }, value => received.push(value), value => value === 2, 5);
  global.__active = false; hook.render(); assert.equal(signal.aborted, true);
  first.resolve(1); await sleep(15); assert.equal(reads, 1); assert.deepEqual(received, []);
  global.__active = true; hook.render(); assert.equal(await task, 2); assert.deepEqual(received, [2]); hook.dispose();
});
test('disposing cancels observation without accepting late responses', async () => {
  environment(); const hook = mount(useTaskPolling); const read = deferred(); let signal, received = false;
  const task = hook.value(current => { signal = current; return read.promise; }, () => { received = true; }, () => true);
  hook.dispose(); assert.equal(signal.aborted, true); read.resolve(1);
  await assert.rejects(task, { name: 'AbortError' }); assert.equal(received, false);
});
test('transient task reads reconnect without overlapping requests', async () => {
  environment(); const hook = mount(useTaskPolling); let count = 0, warnings = 0;
  const value = await hook.value(async () => { if (++count === 1) throw new Error('network'); return 3; }, () => {}, () => true, 1, () => warnings++);
  assert.equal(value, 3); assert.equal(warnings, 1); hook.dispose();
});
test('resource invalidation rejects stale responses and pauses hidden subscriptions', async () => {
  environment(); const requests = [];
  const load = signal => { const read = deferred(); requests.push({ ...read, signal }); return read.promise; };
  const hook = mount(() => useDomainResource(load, 'models'));
  invalidate('models'); assert.equal(requests[0].signal.aborted, true);
  requests[1].resolve('new'); await sleep(0); hook.flush();
  requests[0].resolve('old'); await sleep(0); hook.flush(); assert.equal(hook.value.data, 'new');
  global.__active = false; hook.render(); invalidate('models'); assert.equal(requests.length, 2);
  global.__active = true; hook.render(); assert.equal(requests.length, 3); hook.dispose(); requests[2].resolve('late');
});
test('accepted saves retain newer edits and rebase their recovery baseline', () => {
  const storage = environment(); const initial = { text: 'server' }; const validate = value => !!value && typeof value.text === 'string';
  const hook = mount(() => useEditorDraft('test', 'editor', initial, validate));
  hook.value.setValue({ text: 'submitted' }); hook.flush(); const submitted = hook.value.value;
  hook.value.setValue({ text: 'newer' }); hook.flush(); assert.equal(hook.value.accepted(submitted), false); hook.flush();
  const key = draftKey('test', 'editor'); const saved = JSON.parse(storage.get(key));
  assert.equal(saved.base, JSON.stringify(submitted)); assert.equal(saved.value.text, 'newer');
  assert.equal(readDraft(key, submitted, validate).conflict, false); hook.dispose();
});
test('a foreign write during save survives completion and stops recovery writes', () => {
  const storage = environment(); const initial = { text: 'server' };
  const hook = mount(() => useEditorDraft('test', 'foreign', initial, value => !!value && typeof value.text === 'string'));
  hook.value.setValue({ text: 'mine' }); hook.flush(); const submitted = hook.value.value;
  const key = draftKey('test', 'foreign'); const foreign = JSON.stringify({ version: 1, writer: 'other-window', base: JSON.stringify(initial), value: { text: 'theirs' }, at: Date.now() });
  foreignWrite(key, foreign); hook.flush(); assert.equal(hook.value.accepted(submitted), false);
  hook.value.setValue({ text: 'more local edits' }); hook.flush(); assert.equal(storage.get(key), foreign); assert.equal(hook.value.conflict, true); hook.dispose();
});
test('returning a structured editor to its baseline removes stale recovery data', () => {
  const storage = environment(); const initial = { text: 'server' };
  const hook = mount(() => useEditorDraft('test', 'revert', initial, value => !!value && typeof value.text === 'string'));
  hook.value.setValue({ text: 'temporary edit' }); hook.flush(); const key = draftKey('test', 'revert'); assert.equal(storage.has(key), true);
  hook.value.setValue(initial); hook.flush(); assert.equal(storage.has(key), false); hook.dispose();
});
test('recovered baseline conflicts do not silently rewrite recovery data', () => {
  const storage = environment(); const key = draftKey('test', 'recovered');
  const prior = JSON.stringify({ version: 1, writer: 'prior-session', base: JSON.stringify({ text: 'old server' }), value: { text: 'draft' }, at: 1 }); storage.set(key, prior);
  const hook = mount(() => useEditorDraft('test', 'recovered', { text: 'changed server' }, value => !!value && typeof value.text === 'string'));
  assert.equal(hook.value.recovered, true); assert.equal(hook.value.conflict, true); assert.equal(storage.get(key), prior); hook.dispose();
});
test('rejected mutations never invalidate accepted resource state', async () => {
  const storage = environment(); const previous = global.fetch;
  try {
    global.fetch = async () => new Response(JSON.stringify({ ok: false, error: 'rejected' }), { status: 200 });
    await assert.rejects(mutate('settings', '/config', {}), /rejected/); assert.equal(storage.has('ws:invalidate:v1'), false);
    global.fetch = async () => new Response(JSON.stringify({ ok: true }), { status: 200 });
    await mutate('settings', '/config', {}); assert.equal(storage.has('ws:invalidate:v1'), true);
  } finally { global.fetch = previous; }
});
