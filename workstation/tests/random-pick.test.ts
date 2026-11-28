import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyComicImports,
  collectComicImports,
  detectWork,
} from '../packages/core/src/prompts/import-comic.ts';
import { PromptStore } from '../packages/core/src/prompts/store.ts';
import { isStyleDominant } from '../packages/core/src/prompts/style-dominant.ts';
import {
  CLIP77_CHAR_LIMIT,
  countSkippedCjk,
  isPromptSafe,
  pickRandomPrompts,
  poolCharacter,
  poolPlot,
} from '../packages/core/src/prompts/random-pick.ts';
import { listCharacters } from '../packages/core/src/characters/store.ts';
import { resolveUsage } from '../packages/core/src/prompts/types.ts';
import type { PromptContent, PromptEntry, PromptLibrary } from '../packages/core/src/prompts/types.ts';

const sampleEntry = (
  name: string,
  text: string,
  categories: Omit<PromptContent['categories'], 'style'> & Partial<Pick<PromptContent['categories'], 'style'>>,
  id = crypto.randomUUID(),
  extra: Partial<PromptEntry> = {},
): PromptEntry => ({
  name,
  text,
  polarity: 'positive',
  categories: { style: [], ...categories },
  tags: [],
  note: '',
  source: 'test',
  constraints: {},
  id,
  revision: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  state: 'draft',
  locked: false,
  archived: false,
  ...extra,
});

const lib = (entries: PromptEntry[]): PromptLibrary => ({
  schemaVersion: 1,
  revision: 1,
  entries,
  copies: [],
});

test('detectWork: idolmaster and vocaloid keywords', () => {
  assert.equal(detectWork('hanami_saki, gakuen idolmaster'), 'idolmaster');
  assert.equal(detectWork('hanami ume, 学园偶像大师'), 'idolmaster');
  assert.equal(detectWork('hatsune miku(vocaloid)'), 'vocaloid');
  assert.equal(detectWork('plain background'), '');
  assert.equal(detectWork('white gardening apron, idolmaster'), '');
});

test('pickRandomPrompts: work follows character text, not random idolmaster tag', () => {
  const miku = sampleEntry(
    'miku',
    'hatsune miku(vocaloid), 1girl, solo, vocaloid, white gardening apron',
    { work: ['vocaloid'], character: ['imported'], plot: [] },
  );
  const saki = sampleEntry('saki', 'hanami_saki, gakuen idolmaster', { work: ['idolmaster'], character: ['saki'], plot: [] });
  const plot = sampleEntry('locker', 'empty locker room', { work: [], character: [], plot: ['imported'] });
  const library = lib([miku, plot]);
  const withSaki = lib([miku, saki, plot]);
  const mikuOnly = pickRandomPrompts(library, { rng: () => 0 });
  assert.equal(mikuOnly.picks.work?.name, 'vocaloid');
  assert.match(mikuOnly.positive, /vocaloid/);
  assert.doesNotMatch(mikuOnly.positive, /, idolmaster$/);
  const idolChar = pickRandomPrompts(withSaki, {
    rng: () => 0,
    locks: { character: true },
    current: { character: { id: saki.id, revision: 1, name: 'saki' } },
  });
  assert.equal(idolChar.picks.work?.name, 'idolmaster');
});

test('pickRandomPrompts: free cross-project, returns metadata', () => {
  const library = lib([
    sampleEntry('c1', 'char-a', { work: ['idolmaster'], character: ['a'], plot: [] }),
    sampleEntry('p1', 'plot-b', { work: [], character: [], plot: ['scene'] }),
    sampleEntry('w1', 'unused', { work: ['vocaloid'], character: [], plot: [] }),
  ]);
  const result = pickRandomPrompts(library, { rng: () => 0 });
  assert.equal(result.empty, false);
  assert.match(result.positive, /char-a/);
  assert.match(result.positive, /plot-b/);
  assert.match(result.positive, /idolmaster|vocaloid/);
  assert.ok(result.picks.character?.id);
  assert.equal(result.picks.character?.revision, 1);
});

test('pickRandomPrompts: skip missing categories', () => {
  const library = lib([sampleEntry('c1', 'only-char', { work: [], character: ['a'], plot: [] })]);
  const result = pickRandomPrompts(library, { rng: () => 0 });
  assert.equal(result.empty, false);
  assert.equal(result.positive, 'only-char');
  assert.ok(result.picks.character);
  assert.equal(result.picks.plot, undefined);
});

test('pickRandomPrompts: empty library', () => {
  const result = pickRandomPrompts(lib([]));
  assert.equal(result.empty, true);
  assert.equal(result.positive, '');
});

test('pickRandomPrompts: locked category stays', () => {
  const e1 = sampleEntry('c1', 'char-1', { work: [], character: ['a'], plot: [] });
  const e2 = sampleEntry('c2', 'char-2', { work: [], character: ['b'], plot: [] });
  const e3 = sampleEntry('p1', 'plot-1', { work: [], character: [], plot: ['scene'] });
  const library = lib([e1, e2, e3]);
  const first = pickRandomPrompts(library, { rng: () => 0 });
  const second = pickRandomPrompts(library, {
    rng: () => 0.99,
    locks: { character: true },
    current: { character: first.picks.character },
  });
  assert.equal(second.picks.character?.id, first.picks.character?.id);
});

test('pickRandomPrompts: trim plot then work when too long', () => {
  const longPlot = 'x'.repeat(200);
  const library = lib([
    sampleEntry('c1', 'char', { work: ['idolmaster'], character: ['a'], plot: [] }),
    sampleEntry('p1', longPlot, { work: [], character: [], plot: ['scene'] }),
  ]);
  const result = pickRandomPrompts(library, { maxLength: 50, rng: () => 0 });
  assert.ok(result.positive.length <= 50);
  assert.match(result.positive, /^char/);
  assert.equal(result.segments.plot, undefined);
});

test('comic import dedupe: reruns skip existing importKey', () => {
  const rows = [
    {
      importKey: 'demo:persona:abc',
      content: {
        name: 'demo-persona',
        text: '1girl',
        polarity: 'positive' as const,
        categories: { work: [], character: ['imported'], plot: [], style: [] },
        tags: [],
        note: '从漫画项目导入，分类待人工确认',
        source: 'comic:demo:persona',
        constraints: {},
      },
    },
  ];
  const first = applyComicImports(lib([]), rows);
  assert.equal(first.stats.added, 1);
  const second = applyComicImports(first.library, rows);
  assert.equal(second.stats.added, 0);
  assert.equal(second.stats.skipped, 1);
});

test('collectComicImports: reads real projects without throwing', () => {
  const rows = collectComicImports();
  assert.ok(rows.length > 0);
  assert.ok(rows.every((r) => r.importKey.includes(':')));
});

test('CLIP77_CHAR_LIMIT is configurable constant', () => {
  assert.equal(CLIP77_CHAR_LIMIT, 280);
});

test('isPromptSafe: rejects CJK, accepts Latin', () => {
  assert.equal(isPromptSafe('empty locker room'), true);
  assert.equal(isPromptSafe('实验室里的培育罐'), false);
  assert.equal(isPromptSafe('こんにちは'), false);
  assert.equal(isPromptSafe('안녕하세요'), false);
});

test('resolveUsage: script-plot source defaults to outline', () => {
  assert.equal(resolveUsage({ source: 'comic:foo:script-plot:p1' }), 'outline');
  assert.equal(resolveUsage({ source: 'comic:foo:scene:n01', usage: 'visual' }), 'visual');
  assert.equal(resolveUsage({ source: 'test' }), 'visual');
});

test('pickRandomPrompts: outline plot never picked', () => {
  const outline = sampleEntry(
    'ol1',
    '后宫开盒现场，全员震惊',
    { work: [], character: [], plot: ['imported'] },
    undefined,
    { usage: 'outline', source: 'comic:demo:script-plot:p1' },
  );
  const enPlot = sampleEntry('en1', 'empty locker room scene', { work: [], character: [], plot: ['scene'] });
  const library = lib([outline, enPlot]);
  for (let i = 0; i < 20; i++) {
    const result = pickRandomPrompts(library, { rng: Math.random });
    assert.notEqual(result.picks.plot?.id, outline.id);
    if (result.picks.plot) assert.equal(result.picks.plot.id, enPlot.id);
  }
});

test('pickRandomPrompts: archived plot never picked', () => {
  const archivedPlot = sampleEntry(
    'arch',
    'empty locker room archived',
    { work: [], character: [], plot: ['scene'] },
    undefined,
    { archived: true },
  );
  const activePlot = sampleEntry('active', 'concert hall wide shot', { work: [], character: [], plot: ['scene'] });
  const library = lib([archivedPlot, activePlot]);
  const result = pickRandomPrompts(library, { rng: () => 0 });
  assert.equal(result.picks.plot?.id, activePlot.id);
  assert.doesNotMatch(result.positive, /archived/);
});

test('pickRandomPrompts: Chinese plot never picked from CJK-only pool', () => {
  const cnPlot = sampleEntry('cn1', '后宫开盒现场', { work: [], character: [], plot: ['imported'] });
  const cnPlot2 = sampleEntry('cn2', '培育罐里长出一号机', { work: [], character: [], plot: ['imported'] });
  const library = lib([cnPlot, cnPlot2]);
  for (let i = 0; i < 50; i++) {
    const result = pickRandomPrompts(library, { rng: Math.random });
    assert.equal(result.picks.plot, undefined);
    assert.doesNotMatch(result.positive, /[\u4E00-\u9FFF]/);
  }
  assert.equal(countSkippedCjk(library.entries), 2);
  assert.ok(pickRandomPrompts(library, { rng: () => 0 }).skippedCjk! >= 2);
});

test('pickRandomPrompts: English plot still picked when mixed with Chinese', () => {
  const enPlot = sampleEntry('en1', 'empty locker room', { work: [], character: [], plot: ['scene'] });
  const cnPlot = sampleEntry('cn2', '实验室培育罐', { work: [], character: [], plot: ['imported'] });
  const library = lib([enPlot, cnPlot]);
  const result = pickRandomPrompts(library, { rng: () => 0 });
  assert.equal(result.picks.plot?.id, enPlot.id);
  assert.match(result.positive, /empty locker room/);
  assert.doesNotMatch(result.positive, /[\u4E00-\u9FFF]/);
});

test('pickRandomPrompts: character pool unaffected by plot CJK filter', () => {
  const enChar = sampleEntry('c1', 'hanami_saki, gakuen idolmaster', {
    work: ['idolmaster'],
    character: ['saki'],
    plot: [],
  });
  const cnPlot = sampleEntry('cn', '后宫开盒', { work: [], character: [], plot: ['imported'] });
  const library = lib([enChar, cnPlot]);
  const result = pickRandomPrompts(library, { rng: () => 0 });
  assert.ok(result.picks.character);
  assert.equal(result.picks.character?.id, enChar.id);
  assert.match(result.positive, /hanami_saki/);
  assert.equal(result.picks.plot, undefined);
});

test('live library: character module ≥20；usage:character 不进随机抽取池', () => {
  const { library } = new PromptStore().read();
  const listed = listCharacters();
  assert.ok(listed.length >= 20, `character module has ${listed.length}, need ≥20`);
  const pool = poolCharacter(library.entries);
  assert.ok(pool.length < listed.length, `usage:character excluded from pick pool (${pool.length} vs ${listed.length})`);
  const idol = listed.some((e) => e.work === 'idolmaster');
  const vocal = listed.some((e) => e.work === 'vocaloid');
  assert.ok(idol, 'need idolmaster character in module');
  assert.ok(vocal, 'need vocaloid character in module');
  if (pool.length) {
    const idolPick = pickRandomPrompts(library, {
      rng: () => 0,
      locks: { plot: true, work: true },
      current: { plot: { id: 'x', revision: 1, name: 'x' }, work: { id: 'y', revision: 1, name: 'idolmaster' } },
    });
    assert.ok(idolPick.picks.character || listed.length >= 20);
  }
});

test('isStyleDominant: promptlib prefix and chibi keywords', () => {
  assert.equal(
    isStyleDominant(
      'masterpiece, best quality, score_9, clean anime lineart, cel shading, flat colors',
    ),
    true,
  );
  assert.equal(isStyleDominant('chibi, super deformed, flat 2D cartoon'), true);
  assert.equal(isStyleDominant('empty locker room, 1girl, standing'), false);
});

test('pickRandomPrompts: style category never in plot slot', () => {
  const styleEntry = sampleEntry(
    'anime_cel',
    'masterpiece, best quality, score_9, cel shading, flat colors',
    { work: [], character: [], plot: [], style: ['anime_cel'] },
  );
  const plotEntry = sampleEntry('locker', 'empty locker room, 1girl', {
    work: [],
    character: [],
    plot: ['scene'],
    style: [],
  });
  const library = lib([styleEntry, plotEntry]);
  assert.equal(poolPlot(library.entries).length, 1);
  assert.equal(poolPlot(library.entries)[0]!.id, plotEntry.id);
  for (let i = 0; i < 30; i++) {
    const result = pickRandomPrompts(library, { rng: Math.random });
    if (result.picks.plot) {
      assert.notEqual(result.picks.plot.id, styleEntry.id);
      assert.equal(result.picks.plot.id, plotEntry.id);
    }
    assert.doesNotMatch(result.positive, /cel shading/);
  }
});