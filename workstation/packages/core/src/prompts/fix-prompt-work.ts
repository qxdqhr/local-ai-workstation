import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { detectWork } from './import-comic.ts';
import { PromptStore } from './store.ts';
import type { PromptEntry, PromptLibrary } from './types.ts';

function workKey(work: string[]): string {
  return work.filter(Boolean).sort().join('|');
}

function countWork(entries: PromptEntry[]) {
  const workCounts: Record<string, number> = {};
  for (const e of entries) {
    for (const w of e.categories.work) {
      if (!w) continue;
      workCounts[w] = (workCounts[w] ?? 0) + 1;
    }
  }
  return workCounts;
}

/** 按条目文本重新判定 categories.work，幂等可重跑。 */
export function fixPromptWork(library: PromptLibrary): {
  library: PromptLibrary;
  fixed: number;
  skipped: number;
  workCounts: Record<string, number>;
} {
  const lib = structuredClone(library);
  let fixed = 0;
  let skipped = 0;
  const now = new Date().toISOString();

  for (const entry of lib.entries) {
    const detected = detectWork(entry.text);
    const next = detected ? [detected] : [];
    if (workKey(entry.categories.work) === workKey(next)) {
      skipped++;
      continue;
    }
    entry.categories = { ...entry.categories, work: next };
    entry.updatedAt = now;
    fixed++;
  }

  if (fixed > 0) lib.revision++;
  return { library: lib, fixed, skipped, workCounts: countWork(lib.entries) };
}

export function runFixPromptWork(store = new PromptStore()) {
  const before = store.read().library;
  const result = fixPromptWork(before);
  if (result.fixed > 0) {
    fs.mkdirSync(path.dirname(store.file), { recursive: true });
    const dir = path.join(path.dirname(store.file), 'backups');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(before, null, 2), {
      flag: 'wx',
    });
    const temp = `${store.file}.${randomUUID()}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(result.library, null, 2), { flag: 'wx' });
    fs.renameSync(temp, store.file);
  }
  return { fixed: result.fixed, skipped: result.skipped, total: result.library.entries.length, workCounts: result.workCounts };
}