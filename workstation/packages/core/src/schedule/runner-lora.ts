import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { localAiRoot, workstationRoot } from '../config.ts';
import { killPid } from '../proc.ts';
import type { LoraPullSchedulePlan } from './types.ts';

/** 默认 Python；后续可由 settings 覆盖。 */
export const DEFAULT_LORA_PULL_PYTHON = 'C:\\Users\\95166\\scoop\\apps\\python\\current\\python.exe';

const SEGMENT_TIMEOUT_MS = 30 * 60 * 1000;
const LOG = '[workstation schedule]';

export interface LoraPullStep {
  label: 'scout' | 'import' | 'manifest';
  scriptRel: string;
  args: string[];
}

export interface LoraPullSummary {
  scoutSuccess?: number;
  scoutFail?: number;
  importSuccess?: number;
  manifestAdded?: number;
}

export interface LoraPullRunResult {
  ok: boolean;
  summary: LoraPullSummary;
  error?: string;
  logFile: string;
}

/** 可由 settings 覆盖；目前返回默认常量。 */
export function resolveLoraPullPython(): string {
  return DEFAULT_LORA_PULL_PYTHON;
}

export function buildLoraPullSteps(plan: LoraPullSchedulePlan): LoraPullStep[] {
  const steps: LoraPullStep[] = [
    { label: 'scout', scriptRel: 'work/scripts/lora-scout.py', args: [] },
  ];
  if (plan.autoImport) {
    steps.push({ label: 'import', scriptRel: 'work/scripts/lora-import.py', args: [] });
  }
  if (plan.syncManifest) {
    steps.push({ label: 'manifest', scriptRel: 'work/scripts/sync_loras_manifest.py', args: ['--apply'] });
  }
  return steps;
}

export function resolveLoraPullScriptPath(scriptRel: string, root = localAiRoot()): string {
  return path.join(root, ...scriptRel.split('/'));
}

export function formatLoraPullLogName(when = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${when.getFullYear()}${pad(when.getMonth() + 1)}${pad(when.getDate())}-${pad(when.getHours())}${pad(when.getMinutes())}`;
  return `lora-pull-${stamp}.log`;
}

export function parseLoraPullSummary(output: string): LoraPullSummary {
  const summary: LoraPullSummary = {};
  const scout = /本轮完成：成功\s*(\d+)，失败\s*(\d+)/.exec(output);
  if (scout) {
    summary.scoutSuccess = Number(scout[1]);
    summary.scoutFail = Number(scout[2]);
  }
  const imp = /导入完成：成功\s*(\d+)/.exec(output);
  if (imp) summary.importSuccess = Number(imp[1]);
  const manifest = /已补\s*(\d+)\s*条/.exec(output);
  if (manifest) summary.manifestAdded = Number(manifest[1]);
  return summary;
}

function loraPullEnv(root: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    LOCAL_AI_HOME: root,
    PYTHONIOENCODING: 'utf-8',
    PYTHONUNBUFFERED: '1',
  };
}

export function spawnLoraPullSegment(
  python: string,
  scriptPath: string,
  args: string[],
  options: {
    cwd: string;
    env: NodeJS.ProcessEnv;
    timeoutMs?: number;
    onOutput?: (text: string) => void;
  },
): Promise<{ code: number; output: string; timedOut: boolean }> {
  return new Promise((resolve, reject) => {
    const child = spawn(python, [scriptPath, ...args], {
      cwd: options.cwd,
      env: options.env,
      windowsHide: true,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    const append = (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      output += text;
      options.onOutput?.(text);
    };
    child.stdout?.on('data', append);
    child.stderr?.on('data', append);

    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (child.pid) void killPid(child.pid);
    }, options.timeoutMs ?? SEGMENT_TIMEOUT_MS);

    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, output, timedOut });
    });
  });
}

export async function runLoraPullOnce(plan: LoraPullSchedulePlan): Promise<LoraPullRunResult> {
  const root = localAiRoot();
  const python = resolveLoraPullPython();
  const steps = buildLoraPullSteps(plan);
  const env = loraPullEnv(root);
  const logDir = path.join(workstationRoot(), 'data', 'logs');
  fs.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, formatLoraPullLogName(new Date()));
  let combined = '';

  const writeLog = (text: string) => {
    combined += text;
    fs.appendFileSync(logFile, text, 'utf8');
  };

  writeLog(`[lora-pull] start plan=${plan.id} at ${new Date().toISOString()}\n`);

  for (const step of steps) {
    const scriptPath = resolveLoraPullScriptPath(step.scriptRel, root);
    writeLog(`\n=== ${step.label}: ${step.scriptRel} ===\n`);
    if (!fs.existsSync(scriptPath)) {
      const message = `脚本不存在：${scriptPath}`;
      writeLog(`ERROR: ${message}\n`);
      console.error(LOG, message);
      return { ok: false, summary: parseLoraPullSummary(combined), error: message, logFile };
    }
    try {
      const result = await spawnLoraPullSegment(python, scriptPath, step.args, {
        cwd: root,
        env,
        onOutput: writeLog,
      });
      if (result.timedOut) {
        const message = `${step.label} 超时（30 分钟）`;
        writeLog(`ERROR: ${message}\n`);
        console.error(LOG, message);
        return { ok: false, summary: parseLoraPullSummary(combined), error: message, logFile };
      }
      if (result.code !== 0) {
        const message = `${step.label} 退出码 ${result.code}`;
        writeLog(`ERROR: ${message}\n`);
        console.error(LOG, message);
        return { ok: false, summary: parseLoraPullSummary(combined), error: message, logFile };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      writeLog(`ERROR: ${message}\n`);
      console.error(LOG, message);
      return { ok: false, summary: parseLoraPullSummary(combined), error: message, logFile };
    }
  }

  writeLog(`\n[lora-pull] done at ${new Date().toISOString()}\n`);
  const summary = parseLoraPullSummary(combined);
  console.log(LOG, `拉取模型完成 plan=${plan.id}`, summary);
  return { ok: true, summary, logFile };
}