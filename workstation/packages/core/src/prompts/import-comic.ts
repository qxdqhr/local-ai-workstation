import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { localAiRoot, workstationRoot } from '../config.ts';
import { stripCharacterStyleFragments } from './character-style-strip.ts';
import { PromptStore, validateContent } from './store.ts';
import type { PromptContent, PromptEntry, PromptLibrary } from './types.ts';

const textHash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

const IDOLMASTER =
  /gakuen[_\s-]?idolmaster|学園アイドルマスター|学园偶像大师|hanami[_\s]saki|hanami[_\s]ume|hanami[_\s]yume|fujita[_\s]kotone|tsukimura[_\s]temari|kasuga[_\s]hiori|shirase[_\s]sakuya|furusawa[_\s]azami|hanami\s+saki|hanami\s+ume|fujita\s+kotone|tsukimura\s+temari/i;
const VOCALOID =
  /vocaloid|hatsune\s+miku|megurine\s+luka|kagamine\s+(rin|len)|初音|巡音|鏡音/i;

export function detectWork(text: string): string {
  if (IDOLMASTER.test(text)) return 'idolmaster';
  if (VOCALOID.test(text)) return 'vocaloid';
  return '';
}

function slugName(project: string, field: string, index?: string) {
  const base = [project, field, index].filter(Boolean).join('-').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 64);
  return base || `${project}-${field}`;
}

function makeContent(
  project: string,
  field: string,
  text: string,
  kind: 'character' | 'plot',
  index?: string,
): PromptContent {
  const work = detectWork(text);
  const categories =
    kind === 'character'
      ? { work: work ? [work] : [], character: ['imported'], plot: [] as string[], style: [] as string[] }
      : { work: work ? [work] : [], character: [] as string[], plot: ['imported'], style: [] as string[] };
  const usage = field === 'script-plot' ? 'outline' as const : 'visual' as const;
  const rawText = text.trim();
  const personaText =
    kind === 'character' ? stripCharacterStyleFragments(rawText).text : rawText;
  return {
    name: slugName(project, field, index),
    text: personaText,
    polarity: 'positive',
    usage,
    categories,
    tags: [`comic:${project}`],
    note: '从漫画项目导入，分类待人工确认',
    source: `comic:${project}:${field}${index ? `:${index}` : ''}`,
    constraints: {},
  };
}

export interface ComicImportRow {
  importKey: string;
  content: PromptContent;
}

export function collectComicImports(comicRoot = path.join(localAiRoot(), 'projects/comic')): ComicImportRow[] {
  if (!fs.existsSync(comicRoot)) return [];
  const rows: ComicImportRow[] = [];
  for (const name of fs.readdirSync(comicRoot)) {
    const dir = path.join(comicRoot, name);
    if (!fs.statSync(dir).isDirectory()) continue;
    const comicPath = path.join(dir, 'comic.json');
    const scriptPath = path.join(dir, 'script.json');

    if (fs.existsSync(comicPath)) {
      let comic: Record<string, unknown>;
      try {
        comic = JSON.parse(fs.readFileSync(comicPath, 'utf8'));
      } catch {
        continue;
      }
      const persona = typeof comic.persona === 'string' ? comic.persona.trim() : '';
      if (persona) {
        const key = `${name}:persona:${textHash(persona)}`;
        rows.push({ importKey: key, content: makeContent(name, 'persona', persona, 'character') });
      }
      const panels = Array.isArray(comic.panels) ? comic.panels : [];
      for (const panel of panels) {
        if (!panel || typeof panel !== 'object') continue;
        const id = typeof (panel as { id?: string }).id === 'string' ? (panel as { id: string }).id : '';
        const scene = typeof (panel as { scene?: string }).scene === 'string' ? (panel as { scene: string }).scene.trim() : '';
        if (!scene) continue;
        const key = `${name}:scene:${id}:${textHash(scene)}`;
        rows.push({ importKey: key, content: makeContent(name, 'scene', scene, 'plot', id || undefined) });
      }
    }

    if (fs.existsSync(scriptPath)) {
      let script: Record<string, unknown>;
      try {
        script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
      } catch {
        continue;
      }
      const pages = Array.isArray(script.pages) ? script.pages : [];
      for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
        const page = pages[pageIndex];
        if (!page || typeof page !== 'object') continue;
        const plot = typeof (page as { plot?: string }).plot === 'string' ? (page as { plot: string }).plot.trim() : '';
        if (!plot) continue;
        const pageId = `p${pageIndex + 1}`;
        const key = `${name}:script-plot:${pageId}:${textHash(plot)}`;
        rows.push({ importKey: key, content: makeContent(name, 'script-plot', plot, 'plot', pageId) });
      }
    }
  }
  return rows;
}

export interface ComicImportStats {
  added: number;
  skipped: number;
  total: number;
  workCounts: Record<string, number>;
}

function countWork(entries: PromptEntry[]) {
  const counts: Record<string, number> = {};
  for (const e of entries) {
    for (const w of e.categories.work) {
      if (!w) continue;
      counts[w] = (counts[w] ?? 0) + 1;
    }
  }
  return counts;
}

export function applyComicImports(
  library: PromptLibrary,
  rows: ComicImportRow[],
  now = new Date().toISOString(),
): { library: PromptLibrary; stats: ComicImportStats } {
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
    const entry: PromptEntry = {
      ...row.content,
      id: randomUUID(),
      revision: 1,
      createdAt: now,
      updatedAt: now,
      state: 'draft',
      locked: false,
      archived: false,
      importKey: row.importKey,
    };
    lib.entries.push(entry);
    existingKeys.add(row.importKey);
    added++;
  }

  if (added > 0) lib.revision++;
  return {
    library: lib,
    stats: { added, skipped, total: lib.entries.length, workCounts: countWork(lib.entries) },
  };
}

export function runComicImport(store = new PromptStore()) {
  const rows = collectComicImports();
  const before = store.read().library;
  const { library, stats } = applyComicImports(before, rows);
  if (stats.added > 0) {
    fs.mkdirSync(path.dirname(store.file), { recursive: true });
    const dir = path.join(path.dirname(store.file), 'backups');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(before, null, 2), { flag: 'wx' });
    const temp = `${store.file}.${randomUUID()}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(library, null, 2), { flag: 'wx' });
    fs.renameSync(temp, store.file);
  }
  return stats;
}
