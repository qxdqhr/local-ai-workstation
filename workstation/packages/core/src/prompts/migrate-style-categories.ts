import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { isStyleDominant } from './style-dominant.ts';
import { PromptStore, validateLibrary } from './store.ts';
import { resolveCategories, resolveUsage } from './types.ts';
import type { PromptEntry, PromptLibrary } from './types.ts';

export interface MigrateStyleStats {
  moved: number;
  movedNames: string[];
  plotPool: number;
  stylePool: number;
  total: number;
}

function countPools(entries: PromptEntry[]) {
  let plot = 0;
  let style = 0;
  for (const e of entries) {
    if (e.archived) continue;
    const cats = resolveCategories(e.categories);
    if (cats.plot.length > 0 && resolveUsage(e) === 'visual') plot++;
    if (cats.style.length > 0) style++;
  }
  return { plot, style };
}

/** 将画风主导的正向 visual 条目从 plot 分类迁到 style，幂等可重跑。 */
export function migrateStyleCategories(library: PromptLibrary, now = new Date().toISOString()): {
  library: PromptLibrary;
  stats: MigrateStyleStats;
} {
  const lib = structuredClone(library);
  const movedNames: string[] = [];

  for (const entry of lib.entries) {
    if (entry.archived || entry.polarity !== 'positive' || resolveUsage(entry) !== 'visual') continue;
    const cats = resolveCategories(entry.categories);
    if (!cats.plot.length) continue;
    if (!isStyleDominant(entry.text)) continue;

    const styleTags = [...new Set([...cats.style, ...cats.plot])];
    entry.categories = { ...cats, plot: [], style: styleTags };
    entry.updatedAt = now;
    movedNames.push(entry.name);
  }

  const pools = countPools(lib.entries);
  const changed = movedNames.length > 0;
  if (changed) lib.revision = library.revision + 1;

  return {
    library: lib,
    stats: {
      moved: movedNames.length,
      movedNames,
      plotPool: pools.plot,
      stylePool: pools.style,
      total: lib.entries.length,
    },
  };
}

export function runMigrateStyleCategories(store = new PromptStore()): MigrateStyleStats {
  const before = store.read().library;
  fs.mkdirSync(path.dirname(store.file), { recursive: true });
  const dir = path.join(path.dirname(store.file), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(before, null, 2), { flag: 'wx' });

  const { library, stats } = migrateStyleCategories(before);
  validateLibrary(library);
  const temp = `${store.file}.${randomUUID()}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(library, null, 2), { flag: 'wx' });
  fs.renameSync(temp, store.file);
  return stats;
}