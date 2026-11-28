import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { jobDir, PATHS } from '../paths.ts';
import type { Job } from '../types.ts';

export type PromptList = 'blocked' | 'favorites';
interface SavedPromptJob {
  id: string;
  input: Record<string, unknown>;
  snapshot?: Job;
  copyId?: string;
  images?: string[];
}

const imageName = /^[^\\/]+\.(png|jpe?g|webp)$/i;

function copyDir(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('无效的收藏副本编号');
  return path.join(path.dirname(file()), 'favorite-job-files', id);
}

export function favoriteImage(id: string, name: string): string {
  const entry = readJobPromptLists().favorites.find(item => item.id === id);
  if (!entry?.copyId || !imageName.test(name) || !entry.images?.includes(name)) throw new Error('收藏图片不存在');
  return path.join(copyDir(entry.copyId), 'output', name);
}

function file() {
  return path.join(path.dirname(PATHS.jobsDir), 'job-prompt-lists.json');
}

export function readJobPromptLists(): Record<PromptList, SavedPromptJob[]> {
  try {
    return JSON.parse(fs.readFileSync(file(), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { blocked: [], favorites: [] };
  }
}

function sourcesKey(raw: unknown): string {
  const sources = raw as Record<string, { id?: string }> | undefined;
  const ids = ['character', 'plot', 'work'].map(slot => sources?.[slot]?.id ?? '');
  return ids.some(Boolean) ? JSON.stringify(ids) : '';
}

function promptKey(input: Record<string, unknown>) {
  return JSON.stringify([input.positive, input.negative ?? ''].map(text => String(text ?? '').trim().replace(/\s+/g, ' ')));
}

export function isBlockedPrompt(input: Record<string, unknown>, entries: SavedPromptJob[]) {
  const sources = sourcesKey(input.randomPromptSources);
  const loras = loraKey(input);
  return entries.some(entry => {
    if (loras !== loraKey(entry.input)) return false;
    const blockedSources = sourcesKey(entry.input.randomPromptSources);
    return sources && blockedSources
      ? sources === blockedSources && String(input.negative ?? '').trim() === String(entry.input.negative ?? '').trim()
      : promptKey(input) === promptKey(entry.input);
  });
}

function loraKey(input: Record<string, unknown>) {
  const rows = Array.isArray(input.loras) ? input.loras : input.randomLoraSources;
  return JSON.stringify(Array.isArray(rows) ? rows.filter(row => row?.name && row.enabled !== false)
    .map(row => JSON.stringify([row.name, row.strength_model, row.strength_clip])).sort() : []);
}

export function updateJobPromptList(list: PromptList, id: string, job?: Job) {
  const lists = readJobPromptLists();
  const oldCopy = lists[list].find(entry => entry.id === id)?.copyId;
  const input = job?.input;
  const newCopy = job && list === 'favorites' ? randomUUID() : undefined;
  const target = file();
  const temp = target + '.' + randomUUID() + '.tmp';
  try {
    if (job && input) {
      const { positive, negative, loras, modelVersion, randomPromptSources, randomLoraSources } = input;
      let entry: SavedPromptJob = { id, input: { positive, negative, loras, modelVersion, randomPromptSources, randomLoraSources } };
      if (newCopy) {
        const dir = copyDir(newCopy);
        const source = jobDir(job);
        fs.mkdirSync(dir, { recursive: true });
        if (fs.existsSync(source)) fs.cpSync(source, dir, {
          recursive: true, filter: filename => !fs.lstatSync(filename).isSymbolicLink(),
        });
        const output = path.join(dir, 'output');
        const images = fs.existsSync(output) ? fs.readdirSync(output, { withFileTypes: true })
          .filter(item => item.isFile() && imageName.test(item.name)).map(item => item.name) : [];
        entry = { id, input, snapshot: job, copyId: newCopy, images };
      }
      lists[list] = [entry,
        ...lists[list].filter(entry => entry.id !== id && (list !== 'blocked' || !isBlockedPrompt(input, [entry])))];
    } else {
      lists[list] = lists[list].filter(entry => entry.id !== id);
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(temp, JSON.stringify(lists, null, 2), { flag: 'wx' });
    fs.renameSync(temp, target);
  } catch (error) {
    if (newCopy) fs.rmSync(copyDir(newCopy), { recursive: true, force: true });
    throw error;
  } finally {
    fs.rmSync(temp, { force: true });
  }
  if (oldCopy) fs.rmSync(copyDir(oldCopy), { recursive: true, force: true });
  return lists;
}
