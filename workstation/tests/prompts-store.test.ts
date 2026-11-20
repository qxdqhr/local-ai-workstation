import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { PromptStore, duplicates, promptWarnings, searchPrompts } from '../packages/core/src/prompts/store.ts';
import type { PromptCommand, PromptContent } from '../packages/core/src/prompts/types.ts';

const sample = (name = '初音'): PromptContent => ({ name, text: 'miku, singing', polarity: 'positive', categories: { work: ['Vocaloid'], character: ['Miku'], plot: ['日常', '舞台'], style: [] }, tags: ['人物', '常用'], note: '', source: '人工', constraints: {} });
function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-prompts-'));
  const legacy = path.join(dir, 'old.json');
  fs.writeFileSync(legacy, JSON.stringify({ character: { miku: 'miku', _note: 'ignore' }, style: { cel: 'cel shading' }, negative: { bad: 'bad hands' }, scene: { hall: 'concert hall' }, _persona: { positive: 'solo', negative: 'bad', _note: 'ignore' }, model: { version: 'ignore' } }));
  const store = new PromptStore(path.join(dir, 'prompts.json'), legacy);
  const run = (command: PromptCommand) => { const v = store.read(); return store.mutate({ revision: v.library.revision, etag: v.etag }, command); };
  return { dir, store, run, clean: () => fs.rmSync(dir, { recursive: true, force: true }) };
}
test('CRUD: stable identity, published snapshots, draft isolation, locking, archive and copy history', () => {
  const f = fixture(); try {
    let v = f.run({ action: 'create', content: sample() }); const id = v.library.entries[0].id;
    f.run({ action: 'publish', id });
    v = f.run({ action: 'save', id, content: { ...sample('改名'), text: 'new draft' } });
    assert.equal(v.library.entries[0].id, id); assert.equal(v.library.entries[0].state, 'draft'); assert.equal(v.library.entries[0].published?.text, 'miku, singing');
    f.run({ action: 'copy', id, version: 'published', revision: 2, destination: '用户登记漫画 A', format: 'text', warningAcknowledged: true });
    f.run({ action: 'lock', id, locked: true });
    assert.throws(() => f.run({ action: 'save', id, content: sample() }), /锁定/);
    f.run({ action: 'lock', id, locked: false }); f.run({ action: 'archive', id });
    v = f.store.read(); assert.equal(searchPrompts(v.library.entries).length, 0); assert.equal(searchPrompts(v.library.entries, { archived: true }).length, 1);
    assert.equal(v.library.copies[0].snapshot.text, 'miku, singing');
    f.run({ action: 'restore', id }); assert.equal(searchPrompts(f.store.read().library.entries).length, 1);
    const before = fs.readFileSync(f.store.file, 'utf8');
    assert.throws(() => f.run({ action: 'save', id, content: { ...sample(), text: '' } }), /正文不能为空/);
    assert.equal(fs.readFileSync(f.store.file, 'utf8'), before);
  } finally { f.clean(); }
});
test('search: OR within category, AND across dimensions, exact tags and name/body substring', () => {
  const f = fixture(); try {
    f.run({ action: 'create', content: sample() }); f.run({ action: 'create', content: { ...sample('背景'), text: 'sunset', categories: { work: ['其他'], character: [], plot: ['告别'], style: [] }, tags: [] } });
    const rows = f.store.read().library.entries;
    assert.equal(searchPrompts(rows, { work: ['其他', 'Vocaloid'], plot: ['舞台'], tags: ['常用'], q: 'SING' }).length, 1);
    assert.equal(searchPrompts(rows, { work: ['Vocaloid'], plot: ['告别'] }).length, 0);
    assert.equal(searchPrompts(rows, { tags: ['常'] }).length, 0);
    assert.equal(searchPrompts(rows, { q: '初音' }).length, 1);
  } finally { f.clean(); }
});
test('duplicates: exact body and polarity, distinct model/LoRA constraints are preserved', () => {
  const f = fixture(); try {
    f.run({ action: 'create', content: sample() }); const rows = f.store.read().library.entries;
    assert.equal(duplicates(rows, sample()).length, 1);
    for (const c of [{ ...sample(), text: 'miku, singing ' }, { ...sample(), polarity: 'negative' as const }, { ...sample(), constraints: { lora: 'different' } }]) assert.equal(duplicates(rows, c).length, 0);
    assert.match(promptWarnings({ ...sample(), constraints: { lora: 'miku', trigger: 'missing', triggerSource: '人工确认' } }).join(), /已知冲突/);
  } finally { f.clean(); }
});
test('backups and rollback: preview, atomic restore, monotonic revision, rejected invalid backup', () => {
  const f = fixture(); try {
    const first = f.run({ action: 'create', content: sample() }); const id = first.library.entries[0].id;
    f.run({ action: 'save', id, content: { ...sample(), text: 'edited' } });
    const backup = f.store.backups().find(b => b.revision === first.library.revision)!;
    assert.deepEqual(f.store.previewRollback(backup.name).changed, ['初音']);
    const restored = f.run({ action: 'rollback', backup: backup.name });
    assert.equal(restored.library.entries[0].text, 'miku, singing'); assert.equal(restored.library.revision, 3);
    assert.ok(f.store.backups().some(b => b.revision === 2));
    assert.throws(() => f.store.backup('../old.json'), /名称无效/);
    fs.writeFileSync(path.join(f.dir, 'backups', backup.name), '{}');
    assert.throws(() => f.run({ action: 'rollback', backup: backup.name }), /库结构无效/);
    assert.equal(f.store.read().library.revision, 3);
  } finally { f.clean(); }
});
test('conflicts: stale windows, external edits with unchanged revision, exclusive writer lock', () => {
  const f = fixture(); try {
    const stale = f.store.read(); f.run({ action: 'create', content: sample() });
    assert.throws(() => f.store.mutate({ revision: 0, etag: stale.etag }, { action: 'create', content: sample() }), e => (e as { status: number }).status === 409);
    const current = f.store.read(); fs.appendFileSync(f.store.file, '\n');
    assert.throws(() => f.store.mutate({ revision: current.library.revision, etag: current.etag }, { action: 'create', content: sample() }), /其他窗口/);
    fs.writeFileSync(`${f.store.file}.lock`, '');
    assert.throws(() => f.run({ action: 'create', content: sample() }), /正在保存/);
    assert.equal(f.store.read().library.entries.length, 1);
  } finally { f.clean(); }
});
test('legacy preview: group mapping, explicit persona, idempotent import, manual edits never overwritten', () => {
  const f = fixture(); try {
    const raw = fs.readFileSync(f.store.legacy, 'utf8'); let p = f.store.previewImport();
    assert.equal(p.total, 4); assert.equal(p.conflicts, 0); assert.equal(p.candidates.find(c => c.key === 'negative/bad')!.content.polarity, 'negative');
    assert.deepEqual(p.candidates.find(c => c.key === 'scene/hall')!.content.categories.plot, []);
    assert.equal(f.store.previewImport(true).total, 6);
    f.run({ action: 'import', includePersona: false, sourceEtag: p.sourceEtag });
    const e = f.store.read().library.entries[0]; f.run({ action: 'save', id: e.id, content: { ...sample(), text: '人工改动' } });
    p = f.store.previewImport(); assert.equal(p.conflicts, 4);
    f.run({ action: 'import', includePersona: false, sourceEtag: p.sourceEtag });
    assert.equal(f.store.read().library.entries.length, 4); assert.equal(f.store.read().library.entries[0].text, '人工改动');
    fs.appendFileSync(f.store.legacy, '\n'); assert.throws(() => f.run({ action: 'import', includePersona: false, sourceEtag: p.sourceEtag }), /重新预览/);
    assert.equal(fs.readFileSync(f.store.legacy, 'utf8'), raw + '\n');
  } finally { f.clean(); }
});
test('retention: latest 30 plus daily last snapshot within 30 days', () => {
  const f = fixture(); try {
    f.run({ action: 'create', content: sample() });
    const dir = path.join(f.dir, 'backups');
    const raw = JSON.stringify(f.store.read().library);
    const daily = `${Date.now() - 86400000}-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.json`;
    const expired = `${Date.now() - 31 * 86400000}-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.json`;
    fs.writeFileSync(path.join(dir, daily), raw); fs.writeFileSync(path.join(dir, expired), raw);
    for (let i = 0; i < 35; i++) fs.writeFileSync(path.join(dir, `${Date.now() - 10000 + i}-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.json`), raw);
    f.run({ action: 'create', content: sample('第二条') });
    assert.ok(f.store.backups().some(b => b.name === daily));
    assert.ok(!f.store.backups().some(b => b.name === expired));
    assert.equal(f.store.backups().length, 31);
  } finally { f.clean(); }
});
