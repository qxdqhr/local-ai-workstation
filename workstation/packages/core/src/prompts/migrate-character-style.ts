import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { stripCharacterStyleFragments } from './character-style-strip.ts';
import { PromptStore, validateLibrary } from './store.ts';
import { resolveCategories, resolveUsage } from './types.ts';
import type { PromptEntry, PromptLibrary } from './types.ts';

export interface MigrateCharacterStyleDetail {
  name: string;
  removed: string[];
  before: string;
  after: string;
}

export interface MigrateCharacterStyleStats {
  cleaned: number;
  details: MigrateCharacterStyleDetail[];
  characterPool: number;
  plotPool: number;
  stylePool: number;
  total: number;
}

function countPools(entries: PromptEntry[]) {
  let character = 0;
  let plot = 0;
  let style = 0;
  for (const e of entries) {
    if (e.archived) continue;
    if (e.polarity !== 'positive') continue;
    const cats = resolveCategories(e.categories);
    if (resolveUsage(e) === 'visual' && cats.character.length > 0) character++;
    if (cats.plot.length > 0 && resolveUsage(e) === 'visual') plot++;
    if (cats.style.length > 0) style++;
  }
  return { character, plot, style };
}

function noteAppend(note: string, removed: string[], dateLabel: string): string {
  const suffix = `${dateLabel} 剥离画风片段：${removed.join(', ')}`;
  if (note.includes(suffix)) return note;
  return note.trim() ? `${note.trim()}\n${suffix}` : suffix;
}

/** 清洗 character 分类 visual 正向条目的画风片段，幂等可重跑。 */
export function migrateCharacterStyle(library: PromptLibrary, now = new Date().toISOString()): {
  library: PromptLibrary;
  stats: MigrateCharacterStyleStats;
} {
  const lib = structuredClone(library);
  const details: MigrateCharacterStyleDetail[] = [];
  const dateLabel = now.slice(0, 10);

  for (const entry of lib.entries) {
    if (entry.archived || entry.polarity !== 'positive' || resolveUsage(entry) !== 'visual') continue;
    const cats = resolveCategories(entry.categories);
    if (!cats.character.length) continue;

    const { text, removed, changed } = stripCharacterStyleFragments(entry.text);
    if (!changed) continue;

    details.push({ name: entry.name, removed, before: entry.text, after: text });
    entry.text = text;
    if (removed.length) entry.note = noteAppend(entry.note, removed, dateLabel);
    entry.updatedAt = now;
  }

  const pools = countPools(lib.entries);
  if (details.length > 0) lib.revision = library.revision + 1;

  return {
    library: lib,
    stats: {
      cleaned: details.length,
      details,
      characterPool: pools.character,
      plotPool: pools.plot,
      stylePool: pools.style,
      total: lib.entries.length,
    },
  };
}

export function runMigrateCharacterStyle(store = new PromptStore()): MigrateCharacterStyleStats {
  const before = store.read().library;
  fs.mkdirSync(path.dirname(store.file), { recursive: true });
  const dir = path.join(path.dirname(store.file), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(before, null, 2), { flag: 'wx' });

  const { library, stats } = migrateCharacterStyle(before);
  if (stats.cleaned > 0) {
    validateLibrary(library);
    const temp = `${store.file}.${randomUUID()}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(library, null, 2), { flag: 'wx' });
    fs.renameSync(temp, store.file);
  }
  return stats;
}