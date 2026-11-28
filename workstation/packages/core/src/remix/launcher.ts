import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { reaperExe, remixProjectsDir } from './paths.ts';

/** 用 REAPER 打开工程；path 可为绝对路径或相对 work/projects 的文件名。 */
export function openRemixProject(target: string): { ok: true; path: string } {
  const raw = String(target ?? '').trim();
  if (!raw) throw new Error('请指定要打开的工程');
  const exe = reaperExe();
  if (!fs.existsSync(exe)) throw new Error('未找到 REAPER，请先安装到 work/apps/REAPER');
  let file = raw;
  if (!path.isAbsolute(file)) file = path.join(remixProjectsDir(), raw);
  file = path.resolve(file);
  const root = path.resolve(remixProjectsDir());
  const rel = path.relative(root, file);
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('工程路径必须在 work/projects 内');
  if (!fs.existsSync(file)) throw new Error('工程文件不存在');
  if (!file.toLowerCase().endsWith('.rpp')) throw new Error('只能打开 .rpp 工程');
  const child = spawn(exe, [file], { detached: true, stdio: 'ignore', windowsHide: false });
  child.unref();
  return { ok: true, path: file };
}