import { spawn, execFile, execFileSync, type ChildProcess } from "child_process";
import fs from "fs";
import net from "net";
import path from "path";
import { appendLog } from "./store.ts";

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function portOpen(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port }, () => {
      socket.end();
      resolve(true);
    });
    socket.setTimeout(800);
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("error", () => resolve(false));
  });
}

export function listeningPid(port: number): Promise<number | null> {
  return new Promise((resolve) => {
    execFile("netstat", ["-ano", "-p", "tcp"], { windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve(null);
      for (const line of String(stdout).split(/\r?\n/)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5) continue;
        if (parts[3] !== "LISTENING") continue;
        if (!parts[1].endsWith(`:${port}`)) continue;
        const pid = Number(parts[4]);
        if (Number.isFinite(pid) && pid > 0) return resolve(pid);
      }
      resolve(null);
    });
  });
}

/** tasklist 里的映像名，例如 `python.exe`。进程不存在时返回 null。 */
export function processImage(pid: number): string | null {
  if (!pid) return null;
  try {
    const out = execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], {
      encoding: "utf8",
      windowsHide: true,
    });
    const line = String(out)
      .split(/\r?\n/)
      .map((item) => item.trim())
      .find((item) => item.startsWith('"'));
    const match = line ? /^"([^"]+)"/.exec(line) : null;
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function killPid(pid: number): Promise<void> {
  if (!pid) return Promise.resolve();
  return new Promise((resolve) => {
    execFile("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true }, () => resolve());
  });
}

export function baseEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const key of ["HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy", "ALL_PROXY", "all_proxy"]) {
    delete env[key];
  }
  env.NO_PROXY = "*";
  env.no_proxy = "*";
  env.HF_ENDPOINT = "https://hf-mirror.com";
  env.PYTHONUTF8 = "1";
  env.PYTHONIOENCODING = "utf-8";
  env.PYTHONUNBUFFERED = "1";
  env.GRADIO_ANALYTICS_ENABLED = "False";
  return env;
}

export class Cancelled extends Error {
  constructor() {
    super("已取消");
    this.name = "Cancelled";
  }
}

export function runLogged(
  jobId: string,
  command: string,
  args: string[],
  opts: { cwd?: string; env?: NodeJS.ProcessEnv },
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: opts.cwd,
      env: opts.env ?? baseEnv(),
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const onAbort = () => {
      if (child.pid) void killPid(child.pid);
    };
    if (signal.aborted) {
      onAbort();
      reject(new Cancelled());
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
    const write = (chunk: Buffer) => appendLog(jobId, chunk.toString("utf8"));
    child.stdout?.on("data", write);
    child.stderr?.on("data", write);
    child.on("error", (err) => {
      signal.removeEventListener("abort", onAbort);
      reject(err);
    });
    child.on("close", (code) => {
      signal.removeEventListener("abort", onAbort);
      if (signal.aborted) {
        reject(new Cancelled());
        return;
      }
      if (code === 0) resolve();
      else reject(new Error(`${command} 退出码 ${code ?? "未知"}`));
    });
  });
}

export function spawnService(
  command: string,
  args: string[],
  opts: { cwd?: string; env?: NodeJS.ProcessEnv; logFile: string },
): ChildProcess {
  fs.mkdirSync(path.dirname(opts.logFile), { recursive: true });
  const fd = fs.openSync(opts.logFile, "a");
  return spawn(command, args, {
    cwd: opts.cwd,
    env: opts.env ?? baseEnv(),
    windowsHide: true,
    stdio: ["ignore", fd, fd],
  });
}

export function resolveUserPython(): string {
  const candidates: string[] = [];
  const bundled = (process.env.COMFY_PYTHON ?? "").trim();
  if (bundled && fs.existsSync(bundled)) candidates.push(bundled);
  for (const name of ["python", "py"]) {
    try {
      const out = execFileSync("where", [name], { encoding: "utf8", windowsHide: true });
      for (const line of out.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)) {
        if (/WindowsApps/i.test(line)) continue;
        if (/\\py\.exe$/i.test(line)) continue;
        if (!candidates.includes(line)) candidates.push(line);
      }
    } catch {
      /* try next */
    }
  }
  for (const exe of candidates) {
    try {
      execFileSync(exe, ["-c", "import torch"], { windowsHide: true, stdio: "ignore", timeout: 60000 });
      return exe;
    } catch {
      /* 下一个 */
    }
  }
  throw new Error("找不到带 torch 的 Python。ComfyUI 需要它，空的 py 启动器不能用。");
}

export async function waitForPort(port: number, label: string, ms = 120000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await portOpen(port)) return;
    await sleep(1000);
  }
  throw new Error(`${label} 启动超时（127.0.0.1:${port}）`);
}

/**
 * 跑一条命令并收集输出（AUDIT-015）。
 *
 * `bgm.ts` / `animate-audio.ts` / `animate-interp.ts` / `animate-subtitle.ts`
 * 各自抄了一份「spawn + 收集 stderr + 超时 kill」，四份实现细节还不一致。
 * 统一到这里：成功返回输出，失败抛带退出码与尾部的错误，超时按 pid 杀掉。
 */
export function runCommand(
  command: string,
  args: string[],
  opts: { cwd?: string; timeoutMs?: number; env?: NodeJS.ProcessEnv } = {},
): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: opts.cwd,
      env: opts.env ?? process.env,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const timer = opts.timeoutMs
      ? setTimeout(() => {
          child.kill();
          reject(new Error(`${path.basename(command)} 超时（${Math.round((opts.timeoutMs ?? 0) / 1000)} 秒）`));
        }, opts.timeoutMs)
      : null;
    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (error) => {
      if (timer) clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr, code: 0 });
      else reject(new Error(`${path.basename(command)} 退出码 ${code ?? "未知"}\n${(stderr || stdout).slice(-2000)}`));
    });
  });
}
