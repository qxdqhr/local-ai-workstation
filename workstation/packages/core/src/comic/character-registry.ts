import fs from 'node:fs';
import path from 'node:path';
import { COMIC_PATHS } from './paths.ts';
import type { ComicCharacter, ComicSpec } from './types.ts';

export function characterProjectDir(specPath: string): string | null {
  const relative = path.relative(path.resolve(COMIC_PATHS.projects), path.resolve(specPath)).split(path.sep);
  if (relative[0] === '..' || path.isAbsolute(relative[0]) || !relative[0]) return null;
  if (relative.length !== 2 && !(relative.length === 4 && relative[1] === 'runs')) return null;
  return path.join(COMIC_PATHS.projects, relative[0]);
}
export function readCharacterRegistry(specPath: string): { revision: number; characters: ComicCharacter[] } | null {
  const root = characterProjectDir(specPath);
  const file = root && path.join(root, 'characters.json');
  if (!file || !fs.existsSync(file)) return null;
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Number.isInteger(value.revision) || !Array.isArray(value.characters)) throw Error('项目角色资料损坏');
  return value;
}
/** Prepare shared project roster without writing; legacy specs never opt in implicitly. */
export function prepareCharacterRegistry(specPath: string, spec: ComicSpec) {
  const root = characterProjectDir(specPath);
  if (!root || spec.characterMode !== 'cast-v1') return null;
  const current = readCharacterRegistry(specPath);
  const characters = spec.characters ?? [];
  const changed = JSON.stringify(characters) !== JSON.stringify(current?.characters ?? []);
  if (current && changed && spec.characterRevision !== current.revision) throw Error('项目角色已在另一页面更新，请刷新后重新修改');
  const ids = new Set(characters.map(c => c.id));
  if (ids.size !== characters.length || characters.some(c => !c.id?.trim())) throw Error('角色 ID 为空或重复');
  const files = [path.join(root, 'comic.json')];
  const runs = path.join(root, 'runs');
  if (fs.existsSync(runs)) for (const entry of fs.readdirSync(runs, { withFileTypes: true })) if (entry.isDirectory()) files.push(path.join(runs, entry.name, 'comic.json'));
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const view = path.resolve(file) === path.resolve(specPath) ? spec : JSON.parse(fs.readFileSync(file, 'utf8')) as ComicSpec;
    if (view.characterMode !== 'cast-v1') continue;
    for (const panel of view.panels) for (const id of panel.cast ?? []) {
      if (!ids.has(id)) throw Error(`不能删除角色 ${id}：${path.relative(root, file)} 的 ${panel.id} 仍在使用`);
    }
  }
  return { file: path.join(root, 'characters.json'), value: { revision: (current?.revision ?? 0) + (changed || !current ? 1 : 0), characters }, changed: changed || !current };
}
