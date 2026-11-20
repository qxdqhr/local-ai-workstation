import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { characterMap, listCharacters, upsertCharacter } from '../packages/core/src/characters/store.ts';
import { clearPromptLibCache, loadPromptLib } from '../packages/core/src/comic/spec.ts';
import { migrateCharacterUsage } from '../packages/core/src/prompts/migrate-character-usage.ts';
import { PromptStore } from '../packages/core/src/prompts/store.ts';
import type { PromptContent, PromptEntry, PromptLibrary } from '../packages/core/src/prompts/types.ts';

function makeLibrary(entries: PromptEntry[]): PromptLibrary {
  return { schemaVersion: 1, revision: 1, entries, copies: [] };
}

function characterEntry(name: string, text: string, extra: Partial<PromptEntry> = {}): PromptEntry {
  const usage = (extra.usage as PromptContent['usage']) ?? 'visual';
  const base: PromptContent = {
    name,
    text,
    polarity: 'positive',
    usage,
    categories: { work: ['vocaloid'], character: [name], plot: [], style: [] },
    tags: usage === 'character' ? [] : ['legacy:character'],
    note: '',
    source: `scripts/comic/promptlib.json#character/${name}`,
    constraints: {},
  };
  const published = { ...base, revision: 1, updatedAt: '2026-01-01T00:00:00.000Z' };
  const { published: publishedOverride, ...rest } = extra;
  return {
    ...base,
    id: `id-${name}`,
    revision: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    state: 'published',
    locked: false,
    archived: false,
    published: publishedOverride ?? published,
    importKey: `character/${name}`,
    ...rest,
  };
}

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-characters-'));
  const promptsFile = path.join(dir, 'prompts.json');
  const promptlibFile = path.join(dir, 'promptlib.json');
  const realLib = JSON.parse(fs.readFileSync(path.join('..', 'scripts', 'comic', 'promptlib.json'), 'utf8'));
  fs.writeFileSync(promptlibFile, JSON.stringify({
    ...realLib,
    character: { fallback_only: 'fallback text', hatsune_miku: 'old promptlib text', ...realLib.character },
    style: realLib.style,
    negative: realLib.negative,
    lora: realLib.lora ?? {},
  }, null, 2));
  const store = new PromptStore(promptsFile, promptlibFile);
  return { dir, store, promptsFile, promptlibFile, clean: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

test('migrateCharacterUsage: 幂等，legacy 标签清除', () => {
  const lib = makeLibrary([characterEntry('hatsune_miku', 'miku tags'), characterEntry('other', 'no legacy', { tags: [] })]);
  const first = migrateCharacterUsage(lib);
  assert.equal(first.stats.migrated, 1);
  assert.equal(first.stats.tagsCleared, 1);
  assert.equal(first.library.entries[0].usage, 'character');
  assert.ok(!first.library.entries[0].tags.includes('legacy:character'));

  const second = migrateCharacterUsage(first.library);
  assert.equal(second.stats.migrated, 0);
  assert.equal(second.stats.tagsCleared, 0);
  assert.deepEqual(
    first.library.entries.map((e) => ({ usage: e.usage, tags: e.tags })),
    second.library.entries.map((e) => ({ usage: e.usage, tags: e.tags })),
  );
});

test('characterMap: 提示词库优先于 promptlib', () => {
  const f = fixture();
  try {
    const entry = characterEntry('hatsune_miku', 'prompts library wins', { usage: 'character' });
    fs.writeFileSync(f.promptsFile, JSON.stringify(makeLibrary([entry]), null, 2));
    const map = characterMap(f.store);
    assert.equal(map.hatsune_miku, 'prompts library wins');
  } finally { f.clean(); }
});

test('loadPromptLib: 合并后 promptlib 独有条目仍可用', () => {
  const f = fixture();
  try {
    clearPromptLibCache();
    const entry = characterEntry('hatsune_miku', 'from prompts store', { usage: 'character' });
    fs.writeFileSync(f.promptsFile, JSON.stringify(makeLibrary([entry]), null, 2));
    const store = new PromptStore(f.promptsFile, f.promptlibFile);
    const lib = loadPromptLib(f.promptlibFile, store);
    assert.equal(lib.character.hatsune_miku, 'from prompts store');
    assert.equal(lib.character.fallback_only, 'fallback text');
    assert.equal(characterMap(store).hatsune_miku, 'from prompts store');
  } finally {
    clearPromptLibCache();
    f.clean();
  }
});

test('upsertCharacter: 新增与更新只改对应条目', () => {
  const f = fixture();
  try {
    fs.writeFileSync(f.promptsFile, JSON.stringify(makeLibrary([]), null, 2));
    const created = upsertCharacter({ key: 'new_char', text: 'appearance a' }, f.store);
    assert.equal(created.created, true);
    assert.equal(created.updated, false);
    let rows = listCharacters(f.store);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].key, 'new_char');

    const noop = upsertCharacter({ key: 'new_char', text: 'appearance a' }, f.store);
    assert.equal(noop.created, false);
    assert.equal(noop.updated, false);

    const updated = upsertCharacter({ key: 'new_char', text: 'appearance b' }, f.store);
    assert.equal(updated.updated, true);
    rows = listCharacters(f.store);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].text, 'appearance b');
    assert.equal(f.store.read().library.entries.length, 1);
  } finally { f.clean(); }
});