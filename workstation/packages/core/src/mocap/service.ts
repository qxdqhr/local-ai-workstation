import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { listeningPid, portOpen, spawnService, waitForPort } from '../proc.ts';
import {
  MOCAP_DEFAULT_PORT,
  flowHmrCheckCache,
  flowHmrCheckScript,
  flowHmrLogsDir,
  flowHmrPython,
  flowHmrRoot,
  flowHmrStartScript,
  flowHmrStopScript,
} from './paths.ts';
import type { MocapInstallSummary, MocapStatus } from './types.ts';

const execFileAsync = promisify(execFile);

let actionBusy = false;
let lastAction: string | null = null;

function jsonOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function serviceUrl(port: number): string {
  return `http://127.0.0.1:${port}`;
}

async function probeHealth(port: number): Promise<{ ok: boolean; body: Record<string, unknown> | null }> {
  try {
    const response = await fetch(`${serviceUrl(port)}/api/info`, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return { ok: false, body: null };
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    return { ok: true, body: body && typeof body === 'object' ? body : null };
  } catch {
    return { ok: false, body: null };
  }
}

function summarizeInstall(raw: Record<string, unknown> | null, error?: string): MocapInstallSummary {
  if (!raw) {
    return { ready: false, ranAt: null, error: error ?? '尚未运行安装检查', items: [] };
  }
  const ready = Boolean(raw.ready);
  const items: MocapInstallSummary['items'] = [];
  for (const bucket of ['required', 'blocking', 'optional'] as const) {
    const group = raw[bucket];
    if (!group || typeof group !== 'object') continue;
    for (const [id, value] of Object.entries(group as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const row = value as Record<string, unknown>;
      items.push({
        id,
        label: String(row.label ?? row.name ?? id),
        ready: Boolean(row.ready ?? row.ok ?? row.present),
        detail: typeof row.detail === 'string' ? row.detail : typeof row.message === 'string' ? row.message : undefined,
      });
    }
  }
  return { ready, ranAt: new Date().toISOString(), items, raw };
}

function readInstallCache(): MocapInstallSummary | null {
  try {
    const text = fs.readFileSync(flowHmrCheckCache(), 'utf8');
    const parsed = JSON.parse(text) as { ranAt?: string; summary?: MocapInstallSummary };
    if (parsed?.summary) return parsed.summary;
  } catch {
    /* ignore */
  }
  return null;
}

function writeInstallCache(summary: MocapInstallSummary) {
  fs.mkdirSync(flowHmrLogsDir(), { recursive: true });
  fs.writeFileSync(flowHmrCheckCache(), `${JSON.stringify({ ranAt: summary.ranAt, summary }, null, 2)}\n`, 'utf8');
}

/** 运行 check_install.py 并缓存摘要；失败不抛，写入 error 字段。 */
export async function runInstallCheck(force = false): Promise<MocapInstallSummary> {
  const cached = readInstallCache();
  if (!force && cached?.ranAt) {
    const age = Date.now() - Date.parse(cached.ranAt);
    if (Number.isFinite(age) && age < 60 * 60 * 1000) return cached;
  }
  const root = flowHmrRoot();
  const py = flowHmrPython();
  const script = flowHmrCheckScript();
  if (!fs.existsSync(py) || !fs.existsSync(script)) {
    const summary = summarizeInstall(null, '找不到 FlowHMR 或 check_install.py');
    writeInstallCache(summary);
    return summary;
  }
  try {
    const { stdout } = await execFileAsync(py, [script], {
      cwd: root,
      windowsHide: true,
      timeout: 120000,
      maxBuffer: 4 * 1024 * 1024,
    });
    const raw = JSON.parse(String(stdout)) as Record<string, unknown>;
    const summary = summarizeInstall(raw);
    writeInstallCache(summary);
    return summary;
  } catch (error) {
    const summary = summarizeInstall(null, jsonOf(error));
    writeInstallCache(summary);
    return summary;
  }
}

export async function mocapStatus(port = MOCAP_DEFAULT_PORT): Promise<MocapStatus> {
  const root = flowHmrRoot();
  const appPresent = fs.existsSync(root);
  const listening = await portOpen(port);
  const health = listening ? await probeHealth(port) : { ok: false, body: null };
  const install = readInstallCache() ?? (await runInstallCheck(false));
  return {
    port,
    appRoot: root,
    appPresent,
    listening,
    healthOk: health.ok,
    health: health.body,
    url: health.ok ? serviceUrl(port) : listening ? serviceUrl(port) : null,
    busy: actionBusy,
    lastAction,
    install,
    limits: {
      vramGb: 8,
      fixedCameraOnly: true,
      message:
        '本机显存约 8GB：FlowHMR 仅适合固定机位素材。移动机位视频通常需要 17–32GB 显存，请在外部工作站处理后再导入。',
    },
  };
}

async function runPowerShell(script: string, args: string[], logName: string): Promise<void> {
  const logFile = path.join(flowHmrLogsDir(), logName);
  fs.mkdirSync(flowHmrLogsDir(), { recursive: true });
  const child = spawnService(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...args],
    { cwd: flowHmrRoot(), logFile },
  );
  await new Promise<void>((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`脚本退出码 ${code ?? '未知'}，日志：${logFile}`));
    });
  });
}

/** 启动 FlowHMR Web 后端并轮询 /api/info。 */
export async function startMocap(port = MOCAP_DEFAULT_PORT): Promise<MocapStatus> {
  if (actionBusy) throw new Error('启停操作进行中，请稍候再试');
  if (await portOpen(port)) {
    const health = await probeHealth(port);
    if (health.ok) return mocapStatus(port);
    throw new Error(`端口 ${port} 已被占用，但健康检查未通过`);
  }
  const startScript = flowHmrStartScript();
  if (!fs.existsSync(startScript)) throw new Error('找不到 start-web.ps1，请确认 FlowHMR 已安装');
  actionBusy = true;
  lastAction = 'start';
  try {
    await runPowerShell(startScript, ['-ServerOnly'], `ws-start-${Date.now()}.log`);
    await waitForPort(port, 'FlowHMR', 120000);
    let health = await probeHealth(port);
    const deadline = Date.now() + 60000;
    while (!health.ok && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1500));
      health = await probeHealth(port);
    }
    if (!health.ok) throw new Error('服务已监听端口，但 /api/info 未返回 200');
    await runInstallCheck(true);
    return mocapStatus(port);
  } finally {
    actionBusy = false;
  }
}

/** 停止 FlowHMR Web 后端。 */
export async function stopMocap(port = MOCAP_DEFAULT_PORT): Promise<MocapStatus> {
  if (actionBusy) throw new Error('启停操作进行中，请稍候再试');
  const stopScript = flowHmrStopScript();
  if (!fs.existsSync(stopScript)) throw new Error('找不到 stop-web.ps1');
  actionBusy = true;
  lastAction = 'stop';
  try {
    if (!(await portOpen(port))) return mocapStatus(port);
    await runPowerShell(stopScript, [], `ws-stop-${Date.now()}.log`);
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      if (!(await portOpen(port))) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    const pid = await listeningPid(port);
    if (pid) {
      const { killPid } = await import('../proc.ts');
      await killPid(pid);
    }
    return mocapStatus(port);
  } finally {
    actionBusy = false;
  }
}