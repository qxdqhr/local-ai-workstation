import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { PromptStore, validateLibrary } from './store.ts';
import { resolveCategories } from './types.ts';
import type { PromptEntry, PromptLibrary, PromptVersion } from './types.ts';

function versionSnapshot(entry: PromptEntry): PromptVersion {
  return {
    name: entry.name,
    text: entry.text,
    polarity: entry.polarity,
    usage: entry.usage,
    categories: resolveCategories(entry.categories),
    tags: entry.tags,
    note: entry.note,
    source: entry.source,
    constraints: entry.constraints,
    revision: entry.revision,
    updatedAt: entry.updatedAt,
  };
}

export interface MigrateCharacterUsageStats {
  migrated: number;
  tagsCleared: number;
  character: number;
  visual: number;
  outline: number;
  total: number;
}

function countUsage(entries: PromptEntry[]) {
  let character = 0;
  let visual = 0;
  let outline = 0;
  for (const e of entries) {
    const u = e.usage ?? 'visual';
    if (u === 'character') character++;
    else if (u === 'outline') outline++;
    else visual++;
  }
  return { character, visual, outline };
}

/** 把 legacy:character 条目标为 usage:character，并移除 legacy 标签（幂等）。 */
export function migrateCharacterUsage(library: PromptLibrary, now = new Date().toISOString()): {
  library: PromptLibrary;
  stats: Omit<MigrateCharacterUsageStats, 'total'>;
} {
  const lib = structuredClone(library);
  let migrated = 0;
  let tagsCleared = 0;

  for (const entry of lib.entries) {
    const hadLegacy = entry.tags.includes('legacy:character');
    if (!hadLegacy && entry.usage === 'character') continue;

    let touched = false;
    if (hadLegacy) {
      if (entry.usage !== 'character') {
        entry.usage = 'character';
        migrated++;
        touched = true;
      }
      const before = entry.tags.length;
      entry.tags = entry.tags.filter((t) => t !== 'legacy:character');
      if (entry.tags.length < before) {
        tagsCleared++;
        touched = true;
      }
    }
    if (touched) {
      entry.updatedAt = now;
      if (entry.state === 'published') {
        entry.revision++;
        entry.published = versionSnapshot(entry);
      }
    }
  }

  if (migrated > 0 || tagsCleared > 0) lib.revision = library.revision + 1;
  const usage = countUsage(lib.entries);
  return {
    library: lib,
    stats: { migrated, tagsCleared, ...usage },
  };
}

export function runMigrateCharacterUsage(store = new PromptStore()): MigrateCharacterUsageStats {
  const before = store.read().library;
  fs.mkdirSync(path.dirname(store.file), { recursive: true });
  const dir = path.join(path.dirname(store.file), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(before, null, 2), { flag: 'wx' });

  const { library, stats } = migrateCharacterUsage(before);
  validateLibrary(library);
  const temp = `${store.file}.${randomUUID()}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(library, null, 2), { flag: 'wx' });
  fs.renameSync(temp, store.file);
  return { ...stats, total: library.entries.length };
}