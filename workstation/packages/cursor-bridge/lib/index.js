/**
 * Cursor 桥 —— 把本机 Cursor CLI（`agent`）包装成 DSH 工具。
 *
 * 设计原则（基座阶段的边界）：
 *   - 只做「进程桥」：不解析 Cursor 的内部协议，不碰 ACP，不做流式；
 *   - 默认**只读**：不加 --force / --trust，Cursor 自己会拦写操作；
 *   - 工作目录必须在允许的根里：防止 Agent 一句话把 Cursor 指到 C:\ 上跑；
 *   - 失败一律返回结构化对象，不抛异常（工具层抛异常会污染会话）。
 *
 * 扩展点在 lib 之外：流式（stream-json）、ACP、面板、会话续跑，
 * 见 docs/tasks/M6-cursor-bridge.md。
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const name = '@local/dsh-cursor-bridge';
export const inject = ['tools'];

const DEFAULT_TIMEOUT_SEC = 600;
const MAX_OUTPUT = 20000;
const MODES = new Set(['agent', 'plan', 'ask']);

/* ------------------------------------------------------------------ 二进制 */

/** 依次找：显式配置 → 环境变量 → PATH → 常见安装位置。找到返回绝对路径。 */
export function findAgent(config = {}) {
  const explicit = config.agentPath || process.env.CURSOR_BRIDGE_AGENT;
  if (explicit && fs.existsSync(explicit)) return explicit;

  const onPath = resolveOnPath(process.platform === 'win32' ? 'agent.exe' : 'agent');
  if (onPath) return onPath;
  const onPathAlt = resolveOnPath(process.platform === 'win32' ? 'cursor-agent.exe' : 'cursor-agent');
  if (onPathAlt) return onPathAlt;

  for (const candidate of installCandidates()) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function resolveOnPath(exe) {
  const finder = process.platform === 'win32' ? 'where.exe' : 'which';
  const result = spawnSync(finder, [exe], { encoding: 'utf8', timeout: 15000, windowsHide: true });
  if (result.status !== 0) return null;
  const first = String(result.stdout ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)[0];
  return first && fs.existsSync(first) ? first : null;
}

function installCandidates() {
  const out = [];
  const add = (...parts) => out.push(path.join(...parts));
  if (process.platform === 'win32') {
    const la = process.env.LOCALAPPDATA ?? '';
    if (la) {
      add(la, 'Programs', 'cursor-agent', 'agent.exe');
      add(la, 'Programs', 'Cursor', 'resources', 'app', 'bin', 'cursor-agent.exe');
      add(la, 'cursor-agent', 'agent.exe');
    }
    add(process.env.USERPROFILE ?? '', '.cursor', 'bin', 'agent.exe');
    add(process.env.USERPROFILE ?? '', '.local', 'bin', 'agent.exe');
  } else {
    add(os.homedir(), '.local', 'bin', 'agent');
    add(os.homedir(), '.cursor', 'bin', 'agent');
  }
  return out;
}

/** .cmd/.bat 在 Windows 上没法可靠地按 argv 传参（引号会被 cmd 解析掉）。基座只认 .exe。 */
function assertRunnable(binary) {
  const ext = path.extname(binary).toLowerCase();
  if (ext === '.exe' || ext === '') return null;
  return `找到的是 ${ext} 脚本（${binary}），基座只支持原生可执行文件。` +
    ' 请安装官方 CLI（irm \'https://cursor.com/install?win32=true\' | iex），或在配置里把 agentPath 指向 .exe。';
}

/* --------------------------------------------------------------- 环境检查 */

export function probe(config = {}) {
  const binary = findAgent(config);
  if (!binary) {
    return {
      installed: false,
      binary: null,
      hint: process.platform === 'win32'
        ? "PowerShell 里执行：irm 'https://cursor.com/install?win32=true' | iex，然后 agent --version 验证"
        : "curl https://cursor.com/install -fsS | bash，然后 agent --version 验证",
    };
  }
  const blocked = assertRunnable(binary);
  if (blocked) return { installed: false, binary, hint: blocked };

  const version = spawnSync(binary, ['--version'], { encoding: 'utf8', timeout: 20000, windowsHide: true });
  const auth = spawnSync(binary, ['status'], { encoding: 'utf8', timeout: 20000, windowsHide: true });
  return {
    installed: true,
    binary,
    version: String(version.stdout ?? '').trim() || String(version.stderr ?? '').trim() || null,
    versionCode: version.status,
    auth: {
      code: auth.status,
      text: truncate(String(auth.stdout ?? auth.stderr ?? '').trim()),
    },
  };
}

/* ------------------------------------------------------------------- 运行 */

/** 跑一次 print 模式。返回结构化结果，永不抛。 */
export async function runAgent(config, options) {
  // 先校验请求，再查环境：参数写错时不该被「没装 CLI」掩盖。
  const prompt = String(options.prompt ?? '').trim();
  if (!prompt) return { ok: false, code: 'bad_request', error: 'run 需要 prompt' };
  if (prompt.length > 20000) return { ok: false, code: 'bad_request', error: 'prompt 太长（上限 20000 字符）' };

  const mode = options.mode ? String(options.mode) : 'agent';
  if (!MODES.has(mode)) return { ok: false, code: 'bad_request', error: 'mode 只能是 agent、plan 或 ask' };

  const workspace = options.workspace ?? config.defaultWorkspace ?? process.cwd();
  const guard = checkWorkspace(workspace, config);
  if (guard) return { ok: false, code: 'workspace_rejected', error: guard };

  const probeInfo = probe(config);
  if (!probeInfo.installed) return { ok: false, code: 'not_installed', ...probeInfo };

  const timeoutSec = clampNumber(options.timeoutSec, 30, 3600, config.timeoutSec ?? DEFAULT_TIMEOUT_SEC);
  const args = ['-p', prompt, '--output-format', 'json', '--workspace', workspace, `--mode=${mode}`];
  if (options.model) args.push('--model', String(options.model));
  if (options.force === true) args.push('--force', '--trust');

  const started = Date.now();
  const result = await spawnAgent(probeInfo.binary, args, {
    cwd: workspace,
    timeoutMs: timeoutSec * 1000,
    env: process.env,
  });

  const payload = {
    ok: result.code === 0 && !result.timedOut,
    binary: probeInfo.binary,
    workspace,
    mode,
    forced: options.force === true,
    exitCode: result.code,
    timedOut: result.timedOut,
    durationMs: Date.now() - started,
    output: truncate(result.stdout),
    stderr: truncate(result.stderr),
  };
  const parsed = tryJson(result.stdout);
  if (parsed) payload.result = parsed;
  return payload;
}

function spawnAgent(binary, args, { cwd, timeoutMs, env }) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let child;
    try {
      child = spawn(binary, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      resolve({ code: -1, stdout: '', stderr: `启动失败：${messageOf(error)}`, timedOut: false });
      return;
    }

    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child.pid);
    }, timeoutMs);

    child.stdout?.on('data', (chunk) => {
      if (stdout.length < MAX_OUTPUT * 4) stdout += String(chunk);
    });
    child.stderr?.on('data', (chunk) => {
      if (stderr.length < MAX_OUTPUT * 4) stderr += String(chunk);
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: `${stderr}\n${messageOf(error)}`, timedOut });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: typeof code === 'number' ? code : -1, stdout, stderr, timedOut });
    });
  });
}

/** Windows 上没有 SIGTERM 的树杀，用 taskkill /T。 */
function killTree(pid) {
  if (!pid) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
  } else {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch {
      try {
        process.kill(pid, 'SIGKILL');
      } catch {
        /* 已经退出 */
      }
    }
  }
}

/* ----------------------------------------------------------------- 守卫 */

export function checkWorkspace(workspace, config = {}) {
  if (!workspace) return 'workspace 为空';
  const resolved = path.resolve(String(workspace));
  if (!fs.existsSync(resolved)) return `workspace 不存在：${resolved}`;
  if (!fs.statSync(resolved).isDirectory()) return `workspace 不是目录：${resolved}`;

  const roots = Array.isArray(config.allowRoots) && config.allowRoots.length
    ? config.allowRoots
    : defaultRoots();
  const inside = roots.some((root) => {
    const base = path.resolve(String(root));
    return resolved === base || resolved.startsWith(base + path.sep);
  });
  if (!inside) {
    return `workspace 不在允许的根里（${roots.join('、')}）：${resolved}。` +
      ' 确需在别处运行，请在插件配置里加 allowRoots。';
  }
  return null;
}

function defaultRoots() {
  const roots = [process.cwd()];
  const local = process.env.LOCAL_AI_ROOT;
  if (local) roots.push(local);
  if (process.platform === 'win32') roots.push('D:\\Local_AI');
  return roots;
}

/* ---------------------------------------------------------------- 工具 */

function truncate(text) {
  const value = String(text ?? '');
  if (value.length <= MAX_OUTPUT) return value;
  return `${value.slice(0, MAX_OUTPUT)}\n…（已截断，原长 ${value.length} 字符）`;
}

function tryJson(text) {
  const value = String(text ?? '').trim();
  if (!value.startsWith('{') && !value.startsWith('[')) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

function textResult(value) {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
}

export function cursorTool(config = {}) {
  return {
    name: 'cursor_run',
    description:
      '用本机 Cursor CLI（agent）执行编码任务。action=status 检查 CLI 是否安装与登录；models 列出可用模型；' +
      'run 以 print 模式跑一个提示词（默认只读，需要写文件时传 force=true）。工作目录必须在允许的根内。' +
      '长任务请给 timeoutSec，并在提示词里要求 Cursor 直接改文件而不是输出 patch。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['status', 'models', 'run'] },
        prompt: { type: 'string', description: 'run 必填：交给 Cursor 的任务描述' },
        workspace: { type: 'string', description: '工作目录，默认插件配置的 defaultWorkspace' },
        mode: { type: 'string', enum: ['agent', 'plan', 'ask'], description: '默认 agent；plan/ask 只读' },
        model: { type: 'string', description: '可选，例如 sonnet-4；先 action=models 查' },
        force: { type: 'boolean', description: '允许 Cursor 改文件与执行命令（加 --force --trust）' },
        timeoutSec: { type: 'number', description: '超时秒数，30–3600，默认 600' },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => textResult(value),
    },
    async execute(args = {}) {
      const action = String(args.action ?? '');
      if (action === 'status') return probe(config);
      if (action === 'models') {
        const info = probe(config);
        if (!info.installed) return { ok: false, code: 'not_installed', ...info };
        const result = spawnSync(info.binary, ['models'], { encoding: 'utf8', timeout: 30000, windowsHide: true });
        return {
          ok: result.status === 0,
          exitCode: result.status,
          models: truncate(String(result.stdout ?? '').trim()),
          stderr: truncate(String(result.stderr ?? '').trim()),
        };
      }
      if (action === 'run') return runAgent(config, args);
      return { ok: false, code: 'bad_request', error: 'action 只能是 status、models 或 run' };
    },
  };
}

/** DSH 插件入口。`config` 来自 cordis.patch.yml 的 config 段。 */
export function apply(ctx, config = {}) {
  ctx.tools.register(cursorTool(config ?? {}));
}
