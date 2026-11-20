import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { applyComicImports, collectComicImports } from './import-comic.ts';
import { isPromptSafe } from './random-pick.ts';
import { PromptStore, validateLibrary } from './store.ts';
import { resolveCategories, resolveUsage } from './types.ts';
import type { PromptEntry, PromptLibrary } from './types.ts';

/** 含非 ASCII 可打印且非 CJK 的乱码字符。 */
const GARBLED_PATTERN = /[^\x20-\x7E\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;

export function isScriptPlotSource(source: string): boolean {
  return /^comic:[^:]+:script-plot:/.test(source);
}

export function isBadVisualPlotText(text: string): boolean {
  if (text.trim().length < 15) return true;
  if (!isPromptSafe(text)) return true;
  if (GARBLED_PATTERN.test(text)) return true;
  return false;
}

export interface MigrateUsageStats {
  outlined: number;
  archived: number;
  importAdded: number;
  importSkipped: number;
  plotPool: number;
  plotVisual: number;
  plotOutline: number;
  total: number;
}

function countPlotPool(entries: PromptEntry[]) {
  const plot = entries.filter((e) => resolveCategories(e.categories).plot.length > 0 && !e.archived);
  let visual = 0;
  let outline = 0;
  for (const e of plot) {
    if (resolveUsage(e) === 'outline') outline++;
    else visual++;
  }
  return { plot: plot.length, visual, outline };
}

export function migratePromptUsage(library: PromptLibrary, now = new Date().toISOString()): {
  library: PromptLibrary;
  stats: MigrateUsageStats;
} {
  const lib = structuredClone(library);
  let outlined = 0;
  let archived = 0;

  for (const entry of lib.entries) {
    if (isScriptPlotSource(entry.source) && entry.usage !== 'outline') {
      entry.usage = 'outline';
      outlined++;
    } else if (!entry.usage && resolveUsage(entry) === 'visual') {
      // 仅给来源可推断的条目补写，不强制写回全部
      if (entry.source.startsWith('comic:') || entry.source.startsWith('scripts/comic/promptlib.json#')) {
        entry.usage = 'visual';
      }
    }

    const usage = resolveUsage(entry);
    if (
      usage === 'visual' &&
      resolveCategories(entry.categories).plot.length > 0 &&
      !entry.archived &&
      isBadVisualPlotText(entry.text)
    ) {
      entry.archived = true;
      entry.updatedAt = now;
      archived++;
    }
  }

  const importRows = collectComicImports();
  const { library: afterImport, stats: importStats } = applyComicImports(lib, importRows, now);
  if (importStats.added > 0 || outlined > 0 || archived > 0) {
    afterImport.revision = library.revision + 1;
  }

  const plotCounts = countPlotPool(afterImport.entries);
  return {
    library: afterImport,
    stats: {
      outlined,
      archived,
      importAdded: importStats.added,
      importSkipped: importStats.skipped,
      plotPool: plotCounts.plot,
      plotVisual: plotCounts.visual,
      plotOutline: plotCounts.outline,
      total: afterImport.entries.length,
    },
  };
}

export function runMigratePromptUsage(store = new PromptStore()): MigrateUsageStats {
  const before = store.read().library;
  fs.mkdirSync(path.dirname(store.file), { recursive: true });
  const dir = path.join(path.dirname(store.file), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(before, null, 2), { flag: 'wx' });

  const { library, stats } = migratePromptUsage(before);
  validateLibrary(library);
  const temp = `${store.file}.${randomUUID()}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(library, null, 2), { flag: 'wx' });
  fs.renameSync(temp, store.file);
  return stats;
}