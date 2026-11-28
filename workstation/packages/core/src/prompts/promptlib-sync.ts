import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { localAiRoot } from '../config.ts';
import { PromptStore, validateContent } from './store.ts';
import { stripCharacterStyleFragments } from './character-style-strip.ts';
import { detectWork } from './import-comic.ts';
import { resolveCategories } from './types.ts';
import type { PromptContent, PromptEntry, PromptLibrary } from './types.ts';

const LEGACY_NOTE = '补分类：来源 promptlib，分类待人工确认';

export interface SyncStats {
  backfilled: number;
  added: number;
  skipped: number;
  total: number;
  categoryCounts: { character: number; plot: number; work: number };
  workCounts: Record<string, number>;
}

function emptyCategories(e: PromptEntry) {
  const cats = resolveCategories(e.categories);
  return !cats.character.length && !cats.plot.length && !cats.work.length && !cats.style.length;
}

/** 为 legacy 词条补 categories，不改 name / text / revision。 */
export function backfillLegacyCategories(library: PromptLibrary): { library: PromptLibrary; count: number } {
  const lib = structuredClone(library);
  let count = 0;
  for (const entry of lib.entries) {
    if (!emptyCategories(entry)) continue;
    const key = entry.importKey ?? '';
    const tag = entry.tags.find((t) => t.startsWith('legacy:'));
    let next = { ...entry.categories };
    let note = entry.note;

    if (tag === 'legacy:character' || key.startsWith('character/')) {
      const work = detectWork(entry.text);
      next = { work: work ? [work] : [], character: [entry.name], plot: [], style: [] };
      note = `${LEGACY_NOTE}（character 段）`;
    } else if (tag === 'legacy:style' || key.startsWith('style/')) {
      next = { work: [], character: [], plot: [], style: [entry.name] };
      note = `${LEGACY_NOTE}（style 段 → style）`;
    } else if (tag === 'legacy:scene' || key.startsWith('scene/')) {
      next = { work: [], character: [], plot: [entry.name], style: [] };
      note = `${LEGACY_NOTE}（scene 段 → plot）`;
    } else if (tag === 'legacy:_persona' && entry.polarity === 'positive') {
      next = { work: [], character: [entry.name], plot: [], style: [] };
      note = `${LEGACY_NOTE}（_persona 模板 → character）`;
    } else {
      continue;
    }

    entry.categories = next;
    entry.note = note;
    count++;
  }
  return { library: lib, count };
}

export interface PromptlibImportRow {
  importKey: string;
  content: PromptContent;
}

export function collectPromptlibImports(legacyPath = path.join(localAiRoot(), 'scripts/comic/promptlib.json')): PromptlibImportRow[] {
  if (!fs.existsSync(legacyPath)) return [];
  const old: Record<string, unknown> = JSON.parse(fs.readFileSync(legacyPath, 'utf8'));
  const rows: PromptlibImportRow[] = [];

  for (const [name, text] of Object.entries((old.character ?? {}) as Record<string, string>)) {
    if (name.startsWith('_') || typeof text !== 'string' || !text.trim()) continue;
    const work = detectWork(text);
    const cleaned = stripCharacterStyleFragments(text.trim()).text;
    rows.push({
      importKey: `character/${name}`,
      content: {
        name,
        text: cleaned,
        polarity: 'positive',
        usage: 'character',
        categories: { work: work ? [work] : [], character: [name], plot: [], style: [] },
        tags: ['legacy:character'],
        note: LEGACY_NOTE + '（character 段）',
        source: `scripts/comic/promptlib.json#character/${name}`,
        constraints: {},
      },
    });
  }

  for (const [name, text] of Object.entries((old.style ?? {}) as Record<string, string>)) {
    if (name.startsWith('_') || typeof text !== 'string' || !text.trim()) continue;
    rows.push({
      importKey: `style/${name}`,
      content: {
        name,
        text: text.trim(),
        polarity: 'positive',
        usage: 'visual',
        categories: { work: [], character: [], plot: [], style: [name] },
        tags: ['legacy:style'],
        note: LEGACY_NOTE + '（style 段 → style）',
        source: `scripts/comic/promptlib.json#style/${name}`,
        constraints: {},
      },
    });
  }

  return rows;
}

function countCategories(entries: PromptEntry[]) {
  let character = 0;
  let plot = 0;
  let work = 0;
  const workCounts: Record<string, number> = {};
  for (const e of entries) {
    if (e.archived || e.polarity !== 'positive') continue;
    if (e.categories.character.length) character++;
    if (e.categories.plot.length) plot++;
    if (e.categories.work.length) work++;
    for (const w of e.categories.work) {
      if (w) workCounts[w] = (workCounts[w] ?? 0) + 1;
    }
  }
  return { character, plot, work, workCounts };
}

export function applyPromptlibImports(
  library: PromptLibrary,
  rows: PromptlibImportRow[],
  now = new Date().toISOString(),
): { library: PromptLibrary; added: number; skipped: number } {
  const lib = structuredClone(library);
  const existingKeys = new Set(lib.entries.map((e) => e.importKey).filter(Boolean));
  let added = 0;
  let skipped = 0;
  for (const row of rows) {
    if (existingKeys.has(row.importKey)) {
      skipped++;
      continue;
    }
    validateContent(row.content);
    lib.entries.push({
      ...row.content,
      id: randomUUID(),
      revision: 1,
      createdAt: now,
      updatedAt: now,
      state: 'draft',
      locked: false,
      archived: false,
      importKey: row.importKey,
    });
    existingKeys.add(row.importKey);
    added++;
  }
  return { library: lib, added, skipped };
}

export function runPromptlibSync(store = new PromptStore()) {
  const before = store.read().library;
  const backfilled = backfillLegacyCategories(before);
  const imported = applyPromptlibImports(backfilled.library, collectPromptlibImports());
  const library = imported.library;
  const changed = backfilled.count > 0 || imported.added > 0;
  if (changed) {
    library.revision = before.revision + 1;
    fs.mkdirSync(path.dirname(store.file), { recursive: true });
    const dir = path.join(path.dirname(store.file), 'backups');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(before, null, 2), { flag: 'wx' });
    const temp = `${store.file}.${randomUUID()}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(library, null, 2), { flag: 'wx' });
    fs.renameSync(temp, store.file);
  }
  const counts = countCategories(library.entries);
  return {
    backfilled: backfilled.count,
    added: imported.added,
    skipped: imported.skipped,
    total: library.entries.length,
    categoryCounts: { character: counts.character, plot: counts.plot, work: counts.work },
    workCounts: counts.workCounts,
  };
}