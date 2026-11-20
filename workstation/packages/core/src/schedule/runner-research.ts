import fs from 'node:fs';
import path from 'node:path';
import { localAiRoot, workstationRoot } from '../config.ts';
import { spawnLoraPullSegment } from './runner-lora.ts';
import type { ComicResearchPlan } from './types.ts';

/** 默认 Python；与 lora-pull 共用同一路径。 */
export const DEFAULT_COMIC_RESEARCH_PYTHON = 'C:\\Users\\95166\\scoop\\apps\\python\\current\\python.exe';

const SCRIPT_REL = 'work/scripts/comic-research-sync.py';
const TIMEOUT_MS = 30 * 60 * 1000;
const LOG = '[workstation schedule]';

export interface ComicResearchSummary {
  caught?: number;
  added?: number;
  pending?: number;
}

export interface ComicResearchRunResult {
  ok: boolean;
  summary: ComicResearchSummary;
  error?: string;
  logFile: string;
}

export function resolveComicResearchPython(): string {
  return DEFAULT_COMIC_RESEARCH_PYTHON;
}

export function formatComicResearchLogName(when = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${when.getFullYear()}${pad(when.getMonth() + 1)}${pad(when.getDate())}-${pad(when.getHours())}${pad(when.getMinutes())}`;
  return `comic-research-${stamp}.log`;
}

/** 解析 comic-research-sync.py 输出里的摘要行。 */
export function parseComicResearchSummary(output: string): ComicResearchSummary {
  const summary: ComicResearchSummary = {};
  const caught = /本轮抓到\s*(\d+)\s*条/.exec(output);
  if (caught) summary.caught = Number(caught[1]);
  const added = /新增\s*(\d+)\s*条/.exec(output);
  if (added) summary.added = Number(added[1]);
  const pending = /待用\s*(\d+)\s*张/.exec(output);
  if (pending) summary.pending = Number(pending[1]);
  return summary;
}

function comicResearchEnv(root: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    LOCAL_AI_HOME: root,
    PYTHONIOENCODING: 'utf-8',
    PYTHONUNBUFFERED: '1',
  };
}

export function buildComicResearchArgs(plan: ComicResearchPlan): string[] {
  const sources = plan.sources.length ? plan.sources.join(',') : 'official,bilibili,github';
  return ['--sources', sources];
}

export async function runComicResearchOnce(plan: ComicResearchPlan): Promise<ComicResearchRunResult> {
  const root = localAiRoot();
  const python = resolveComicResearchPython();
  const scriptPath = path.join(root, ...SCRIPT_REL.split('/'));
  const env = comicResearchEnv(root);
  const logDir = path.join(workstationRoot(), 'data', 'logs');
  fs.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, formatComicResearchLogName(new Date()));
  let combined = '';

  const writeLog = (text: string) => {
    combined += text;
    fs.appendFileSync(logFile, text, 'utf8');
  };

  writeLog(`[comic-research] start plan=${plan.id} at ${new Date().toISOString()}\n`);

  if (!fs.existsSync(scriptPath)) {
    const message = `脚本不存在：${scriptPath}`;
    writeLog(`ERROR: ${message}\n`);
    console.error(LOG, message);
    return { ok: false, summary: parseComicResearchSummary(combined), error: message, logFile };
  }

  try {
    const result = await spawnLoraPullSegment(python, scriptPath, buildComicResearchArgs(plan), {
      cwd: root,
      env,
      timeoutMs: TIMEOUT_MS,
      onOutput: writeLog,
    });
    if (result.timedOut) {
      const message = '素材搜集超时（30 分钟）';
      writeLog(`ERROR: ${message}\n`);
      console.error(LOG, message);
      return { ok: false, summary: parseComicResearchSummary(combined), error: message, logFile };
    }
    if (result.code !== 0) {
      const message = `素材搜集退出码 ${result.code}`;
      writeLog(`ERROR: ${message}\n`);
      console.error(LOG, message);
      return { ok: false, summary: parseComicResearchSummary(combined), error: message, logFile };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    writeLog(`ERROR: ${message}\n`);
    console.error(LOG, message);
    return { ok: false, summary: parseComicResearchSummary(combined), error: message, logFile };
  }

  writeLog(`\n[comic-research] done at ${new Date().toISOString()}\n`);
  const summary = parseComicResearchSummary(combined);
  console.log(LOG, `素材搜集完成 plan=${plan.id}`, summary);
  return { ok: true, summary, logFile };
}