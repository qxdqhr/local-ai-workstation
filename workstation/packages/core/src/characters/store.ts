import { stripCharacterStyleFragments } from '../prompts/character-style-strip.ts';
import { detectWork } from '../prompts/import-comic.ts';
import { PromptStore } from '../prompts/store.ts';
import { resolveCategories } from '../prompts/types.ts';
import type { PromptContent, PromptEntry } from '../prompts/types.ts';

export interface CharacterRow {
  key: string;
  name: string;
  text: string;
  work: string;
  tags: string[];
  source: string;
  id: string;
  revision: number;
}

export interface UpsertCharacterInput {
  key: string;
  name?: string;
  text: string;
  work?: string;
}

export function characterKey(entry: PromptEntry): string {
  const cats = resolveCategories(entry.categories);
  return cats.character[0]?.trim() || entry.name;
}

function isListedCharacter(entry: PromptEntry): boolean {
  // 角色条目允许是 draft：它们由角色库/定时任务直接生成，没有发布快照。
  // 只排除归档（2026-11-19）
  return entry.usage === 'character' && !entry.archived;
}

function findCharacter(entries: PromptEntry[], key: string): PromptEntry | undefined {
  return entries.find(
    (e) =>
      !e.archived &&
      (e.importKey === `character/${key}` || characterKey(e) === key || e.name === key),
  );
}

export function listCharacters(store = new PromptStore()): CharacterRow[] {
  const { library } = store.read();
  return library.entries
    .filter(isListedCharacter)
    .map((e) => {
      const cats = resolveCategories(e.categories);
      return {
        key: characterKey(e),
        name: e.name,
        text: e.text,
        work: cats.work[0] ?? '',
        tags: e.tags,
        source: e.source,
        id: e.id,
        revision: e.revision,
      };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}

export function characterMap(store = new PromptStore()): Record<string, string> {
  const map: Record<string, string> = {};
  for (const row of listCharacters(store)) map[row.key] = row.text;
  return map;
}

export function upsertCharacter(
  input: UpsertCharacterInput,
  store = new PromptStore(),
): { created: boolean; updated: boolean; id: string } {
  const cleaned = stripCharacterStyleFragments(input.text.trim()).text;
  if (!cleaned) return { created: false, updated: false, id: '' };

  const work = input.work ?? detectWork(cleaned);
  const content: PromptContent = {
    name: input.name?.trim() || input.key,
    text: cleaned,
    polarity: 'positive',
    usage: 'character',
    categories: { work: work ? [work] : [], character: [input.key], plot: [], style: [] },
    tags: [],
    note: '',
    source: `character-lib-sync#${input.key}`,
    constraints: {},
  };

  let view = store.read();
  const existing = findCharacter(view.library.entries, input.key);

  if (existing) {
    if (existing.text === cleaned) return { created: false, updated: false, id: existing.id };
    const saveContent: PromptContent = {
      ...content,
      tags: existing.tags.filter((t) => t !== 'legacy:character'),
      note: existing.note || content.note,
      source: existing.source || content.source,
    };
    view = store.mutate(
      { revision: view.library.revision, etag: view.etag },
      { action: 'save', id: existing.id, content: saveContent },
    );
    const entry = view.library.entries.find((e) => e.id === existing.id)!;
    if (entry.state === 'draft') {
      view = store.mutate(
        { revision: view.library.revision, etag: view.etag },
        { action: 'publish', id: existing.id },
      );
    }
    return { created: false, updated: true, id: existing.id };
  }

  view = store.mutate(
    { revision: view.library.revision, etag: view.etag },
    { action: 'create', content, importKey: `character/${input.key}` },
  );
  const created = view.library.entries.at(-1)!;
  view = store.mutate(
    { revision: view.library.revision, etag: view.etag },
    { action: 'publish', id: created.id },
  );
  return { created: true, updated: false, id: created.id };
}