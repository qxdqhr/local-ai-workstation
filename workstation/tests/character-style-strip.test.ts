import assert from 'node:assert/strict';
import test from 'node:test';
import { stripCharacterStyleFragments } from '../packages/core/src/prompts/character-style-strip.ts';
import { collectComicImports } from '../packages/core/src/prompts/import-comic.ts';
import { migrateCharacterStyle } from '../packages/core/src/prompts/migrate-character-style.ts';
import type { PromptEntry, PromptLibrary } from '../packages/core/src/prompts/types.ts';

const polluted =
  'si_(arknights), arknights:_endfield, 1girl, solo, green hair, black streaks, very long hair, blue eyes, pointy ears, dragon horns, dragon tail, white dress, detached sleeves, chibi, super deformed, 1 head tall, big head small body, flat 2D cartoon character, cel shading, flat color, solid color blocks, round chibi face, large rounded rectangle eyes, solid teal-blue eyes, pink blush, smiling, cute';

const clean =
  'hanami_saki, gakuen idolmaster, 1girl, solo, long hair, smile';

test('stripCharacterStyleFragments: removes style tags, keeps persona fields', () => {
  const { text, removed, changed } = stripCharacterStyleFragments(polluted);
  assert.equal(changed, true);
  assert.ok(removed.includes('chibi'));
  assert.ok(removed.includes('super deformed'));
  assert.ok(removed.includes('cel shading'));
  assert.doesNotMatch(text, /\bchibi\b/i);
  assert.doesNotMatch(text, /super deformed/i);
  assert.doesNotMatch(text, /cel shading/i);
  assert.match(text, /si_\(arknights\)/);
  assert.match(text, /green hair/);
  assert.match(text, /dragon horns/);
  assert.match(text, /white dress/);
  assert.match(text, /smiling/);
  assert.match(text, /cute/);
  assert.match(text, /solid teal-blue eyes/);
});

test('stripCharacterStyleFragments: clean string unchanged (idempotent)', () => {
  const first = stripCharacterStyleFragments(clean);
  assert.equal(first.changed, false);
  assert.equal(first.removed.length, 0);
  assert.equal(first.text, clean);
  const second = stripCharacterStyleFragments(first.text);
  assert.equal(second.changed, false);
  assert.equal(second.text, clean);
});

test('migrateCharacterStyle: idempotent second run', () => {
  const entry: PromptEntry = {
    name: 'ktn_test-persona',
    text: polluted,
    polarity: 'positive',
    categories: { work: [], character: ['ktn'], plot: [], style: [] },
    tags: [],
    note: '',
    source: 'test',
    constraints: {},
    id: 'id-1',
    revision: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    state: 'published',
    locked: false,
    archived: false,
  };
  const library: PromptLibrary = { schemaVersion: 1, revision: 1, entries: [entry], copies: [] };
  const first = migrateCharacterStyle(library);
  assert.equal(first.stats.cleaned, 1);
  const second = migrateCharacterStyle(first.library);
  assert.equal(second.stats.cleaned, 0);
});

test('collectComicImports: ktn_test persona has no chibi when present', () => {
  const rows = collectComicImports();
  const ktn = rows.find((r) => r.content.name === 'ktn_test-persona');
  if (!ktn) return;
  assert.doesNotMatch(ktn.content.text, /\bchibi\b/i);
  assert.match(ktn.content.text, /dragon tail/);
});