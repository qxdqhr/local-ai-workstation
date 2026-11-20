/**
 * 角色库每周刷新：safebooru 词频 → 提示词库（usage: character）
 *
 * 脚本只负责 `--emit` 产出条目，落盘由工作站进程调 upsertCharacter()。
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { upsertCharacter } from '../characters/store.ts';
import { localAiRoot, workstationRoot } from '../config.ts';

export interface CharacterLibRunResult {
  ok: boolean;
  summary: Record<string, unknown>;
  error?: string;
  logFile: string;
}

const PYTHON = 'C:\\Users\\95166\\scoop\\apps\\python\\current\\python.exe';
const SCRIPT_REL = path.join('work', 'scripts', 'character-lib-sync.py');
const TIMEOUT_MS = 20 * 60 * 1000;

function logFileFor(now: Date): string {
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  return path.join(workstationRoot(), 'data', 'logs', `character-lib-${stamp}.log`);
}

function runPython(script: string, args: string[], cwd: string, logFile: string): Promise<{ code: number; out: string }> {
  return new Promise((resolve) => {
    const out: string[] = [];
    const child = spawn(PYTHON, [script, ...args], {
      cwd,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', LOCAL_AI_HOME: localAiRoot() },
      windowsHide: true,
    });
    const timer = setTimeout(() => child.kill(), TIMEOUT_MS);
    const push = (chunk: Buffer) => {
      const text = chunk.toString('utf-8');
      out.push(text);
      fs.appendFileSync(logFile, text, 'utf8');
    };
    child.stdout.on('data', push);
    child.stderr.on('data', push);
    child.on('error', (err) => {
      clearTimeout(timer);
      fs.appendFileSync(logFile, `\n[spawn error] ${err.message}\n`, 'utf8');
      resolve({ code: -1, out: out.join('') });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? -1, out: out.join('') });
    });
  });
}

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return null;
  }
}

/** 把 emit 条目写入提示词库（只更新 appearance 文本）。 */
export function mergeCharacterEntries(entries: Record<string, string>): { updated: number; created: number } {
  let updated = 0;
  let created = 0;
  for (const [key, value] of Object.entries(entries)) {
    const result = upsertCharacter({ key, name: key, text: value });
    if (result.created) created++;
    else if (result.updated) updated++;
  }
  return { updated, created };
}

export async function runCharacterLibPlan(now = new Date()): Promise<CharacterLibRunResult> {
  const root = localAiRoot();
  const logFile = logFileFor(now);
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  fs.writeFileSync(logFile, `[character-lib] start ${now.toISOString()}\n`);

  const script = path.join(root, SCRIPT_REL);
  if (!fs.existsSync(script)) {
    return { ok: false, summary: {}, error: `找不到脚本 ${script}`, logFile };
  }

  const emitFile = path.join(workstationRoot(), 'data', 'logs', `character-lib-emit-${Date.now()}.json`);
  const run = await runPython(script, ['--emit', emitFile], root, logFile);
  if (run.code !== 0) {
    return { ok: false, summary: { code: run.code }, error: `脚本退出码 ${run.code}`, logFile };
  }

  const emitted = readJson<Record<string, string>>(emitFile) ?? {};
  const count = Object.keys(emitted).length;
  if (!count) {
    fs.appendFileSync(logFile, '\n[character-lib] 没有可用条目，跳过写库\n', 'utf8');
    return { ok: true, summary: { emitted: 0, updated: 0, created: 0 }, logFile };
  }

  let updated = 0;
  let created = 0;
  try {
    const merged = mergeCharacterEntries(emitted);
    updated = merged.updated;
    created = merged.created;
  } finally {
    fs.rmSync(emitFile, { force: true });
  }
  fs.appendFileSync(logFile, `\n[character-lib] emitted ${count} updated ${updated} created ${created}\n`, 'utf8');
  return { ok: true, summary: { emitted: count, updated, created }, logFile };
}