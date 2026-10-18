import { execFile, spawn } from "child_process";
import fs from "fs";
import path from "path";
import { killPid, portOpen } from "./proc";
import { localAiRoot, PATHS, workstationRoot } from "./paths";

export interface Launcher {
  id: string;
  name: string;
  script: string;
  port: number;
}

const DEFAULTS: Launcher[] = [
  { id: "comfyui-anima", name: "ComfyUI 文生图", script: "start_comfyui_anima.ps1", port: 8188 },
  { id: "comfyui-triposg", name: "ComfyUI TripoSG", script: "start_comfyui_triposg.ps1", port: 8189 },
  { id: "indextts", name: "IndexTTS", script: "start_indextts.ps1", port: 7860 },
  { id: "gptsovits", name: "GPT-SoVITS", script: "start_gptsovits.ps1", port: 9874 },
  { id: "uvr5", name: "UVR5", script: "start_uvr5.ps1", port: 9873 },
  { id: "rvc", name: "RVC", script: "start_rvc.ps1", port: 7865 },
];

function scriptsDir(): string {
  return path.join(localAiRoot(), "scripts");
}

function portsFile(): string {
  return path.join(workstationRoot(), "data", "launcher-ports.json");
}

function readSaved(): Record<string, number> {
  try {
    const raw = JSON.parse(fs.readFileSync(portsFile(), "utf8")) as Record<string, unknown>;
    const saved: Record<string, number> = {};
    for (const [id, value] of Object.entries(raw)) {
      const port = Number(value);
      if (Number.isInteger(port)) saved[id] = port;
    }
    return saved;
  } catch {
    return {};
  }
}

function writeSaved(ports: Record<string, number>) {
  fs.mkdirSync(path.dirname(portsFile()), { recursive: true });
  fs.writeFileSync(portsFile(), JSON.stringify(ports, null, 2), "utf8");
}

export function launchers(): Launcher[] {
  const saved = readSaved();
  return DEFAULTS.map((item) => ({ ...item, port: saved[item.id] ?? item.port }));
}

function find(id: string) {
  const item = launchers().find((entry) => entry.id === id);
  if (!item) throw new Error("未知启动项");
  return item;
}

export function assertPort(id: string, port: number) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("端口需是 1 到 65535 的整数");
  const taken = launchers().find((item) => item.id !== id && item.port === port);
  if (taken) throw new Error(`端口 ${port} 已被「${taken.name}」使用`);
}

export function savePort(id: string, port: number) {
  find(id);
  assertPort(id, port);
  const saved = readSaved();
  saved[id] = port;
  writeSaved(saved);
}

function pidsOnPort(port: number): Promise<number[]> {
  return new Promise((resolve) => {
    execFile("netstat", ["-ano", "-p", "tcp"], { windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve([]);
      const pids = new Set<number>();
      for (const line of String(stdout).split(/\r?\n/)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5 || parts[3] !== "LISTENING") continue;
        if (!parts[1].endsWith(`:${port}`)) continue;
        const pid = Number(parts[4]);
        if (Number.isFinite(pid) && pid > 0) pids.add(pid);
      }
      resolve([...pids]);
    });
  });
}

function pageUrl(item: Launcher) {
  const base = `http://127.0.0.1:${item.port}`;
  if (item.id === "comfyui-anima") return `${base}/?workflow=${encodeURIComponent("基本图片生成.json")}`;
  if (item.id === "comfyui-triposg") return `${base}/?workflow=${encodeURIComponent("图生建模-TripoSG.json")}`;
  return `${base}/`;
}

interface RunRecord {
  pid: number;
  log: string;
  err?: string;
  startedAt: number;
  error?: string;
  dismissed?: boolean;
}

function runsFile(): string {
  return path.join(workstationRoot(), "data", "launcher-runs.json");
}

function readRuns(): Record<string, RunRecord> {
  try {
    const raw = JSON.parse(fs.readFileSync(runsFile(), "utf8")) as Record<string, RunRecord>;
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function writeRuns(runs: Record<string, RunRecord>) {
  fs.mkdirSync(path.dirname(runsFile()), { recursive: true });
  fs.writeFileSync(runsFile(), JSON.stringify(runs, null, 2), "utf8");
}

function pidAlive(pid: number) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function decodeLog(buf: Buffer) {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return buf.toString("utf16le").replace(/^\uFEFF/, "");
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.toString("utf8").replace(/^\uFEFF/, "");
  const utf8 = buf.toString("utf8");
  if (!utf8.includes("\uFFFD")) return utf8;
  try {
    return new TextDecoder("gbk").decode(buf);
  } catch {
    return utf8;
  }
}

function readLog(file: string) {
  try {
    return decodeLog(fs.readFileSync(file));
  } catch {
    return "";
  }
}

function stripAnsi(text: string) {
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}

function logLines(files: string[]) {
  return files
    .flatMap((file) => stripAnsi(readLog(file)).replace(/\r/g, "").split("\n"))
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0);
}

function socketNoise(line: string) {
  return /WinError 10054|ConnectionResetError|_call_connection_lost|远程主机强迫关闭了一个现有的连接/.test(line);
}

function withoutSocketNoise(text: string) {
  const lines = text.split("\n");
  const drop = new Set<number>();
  lines.forEach((line, index) => {
    if (!socketNoise(line)) return;
    let start = index;
    for (let cursor = index; cursor >= Math.max(0, index - 12); cursor -= 1) {
      if (/^Traceback \(most recent call last\):/.test(lines[cursor].trim())) {
        start = cursor;
        break;
      }
    }
    for (let cursor = start; cursor <= index; cursor += 1) drop.add(cursor);
    if (/^Exception in callback/.test(lines[index + 1]?.trim() ?? "")) drop.add(index + 1);
    if (/^handle:/.test(lines[index + 2]?.trim() ?? "")) drop.add(index + 2);
  });
  return lines.filter((_, index) => !drop.has(index)).join("\n");
}

function looksLikeFailure(line: string) {
  if (socketNoise(line)) return false;
  return /(\bTraceback\b|\bException\b|\bError\b|ModuleNotFoundError|SyntaxError|CUDA out of memory|找不到|无法|启动超时|退出，代码|NativeCommandError)/i.test(line);
}

function meaningfulError(text: string) {
  const lines = withoutSocketNoise(text)
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim());
  const start = lines.findIndex(looksLikeFailure);
  if (start < 0) return "";
  const tail = lines.slice(start).slice(-30).join("\n").trim();
  if (tail.length <= 2000) return tail;
  return tail.slice(-2000);
}

let runsQueue: Promise<void> = Promise.resolve();

function withRuns(mutate: (runs: Record<string, RunRecord>) => void) {
  const job = runsQueue.then(() => {
    const runs = readRuns();
    mutate(runs);
    writeRuns(runs);
  });
  runsQueue = job.then(
    () => undefined,
    () => undefined,
  );
  return job;
}

export async function launcherStatus() {
  const runs = readRuns();
  let dirty = false;
  const items = await Promise.all(
    launchers().map(async (item) => {
      const running = await portOpen(item.port);
      const run = runs[item.id];
      let error: string | null = null;
      let starting = false;
      if (!running && run && !run.dismissed) {
        const stored = run.error ? meaningfulError(run.error) : "";
        if (run.error && stored !== run.error) {
          if (stored) run.error = stored;
          else delete run.error;
          dirty = true;
        }
        if (stored) {
          error = stored;
        } else if (pidAlive(run.pid)) {
          starting = true;
        } else {
          const raw = logLines([run.log, run.err].filter((file): file is string => Boolean(file))).join("\n");
          const text = meaningfulError(raw);
          if (!raw && Date.now() - run.startedAt < 4000) {
            starting = true;
          } else if (text) {
            error = text;
            run.error = text;
            dirty = true;
          }
        }
      }
      return { ...item, url: pageUrl(item), running, starting, error };
    }),
  );
  if (dirty) {
    await withRuns((latest) => {
      for (const [id, run] of Object.entries(runs)) {
        const current = latest[id];
        if (!current || current.dismissed) continue;
        if (run.error) latest[id] = { ...current, error: run.error };
        else if (current.error) {
          const next = { ...current };
          delete next.error;
          latest[id] = next;
        }
      }
    });
  }
  const latest = readRuns();
  return items.map((item) => {
    const run = latest[item.id];
    if (item.running) return { ...item, error: null, starting: false };
    if (!run || run.dismissed) return { ...item, error: null, starting: false };
    return item;
  });
}

function writeRunner(id: string, script: string, port: number) {
  const runner = path.join(PATHS.logsDir, `${id}.runner.ps1`);
  const q = (value: string) => value.replace(/'/g, "''");
  const body = `
$env:PYTHONUNBUFFERED = '1'
$env:PYTHONIOENCODING = 'utf-8'
& '${q(script)}' -Port ${port}
if ($LASTEXITCODE) { exit $LASTEXITCODE }
`.trim();
  fs.writeFileSync(runner, `\uFEFF${body}`, "utf8");
  return runner;
}

function powershellExe() {
  // 按名字找会落到 WindowsApps 里的应用执行别名，Node 去启动它得到的是 EPERM。
  return path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
}

function startHidden(runner: string, log: string, errLog: string, cwd: string) {
  const exe = powershellExe();
  const cmd = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "cmd.exe");
  if (!fs.existsSync(exe)) throw new Error(`找不到 PowerShell: ${exe}`);
  const quote = (value: string) => `"${value}"`;
  // 工作站进程直接 CreateProcess powershell.exe 会被拒绝。cmd 可以拉起系统目录里的 PowerShell。
  // 重定向由 cmd 完成，句柄在 PowerShell 起来之前就接上，Python 写到 stderr 的 INFO 不会变成终止错误。
  // 整段命令不能以引号开头，否则 cmd /c 会剥掉首尾引号。
  const command = `${exe} -NoProfile -NonInteractive -ExecutionPolicy Bypass -File ${quote(runner)} > ${quote(log)} 2> ${quote(errLog)}`;
  let child: ReturnType<typeof spawn>;
  try {
    child = spawn(cmd, ["/d", "/c", command], {
      cwd,
      windowsHide: true,
      detached: true,
      stdio: "ignore",
      windowsVerbatimArguments: true,
    });
  } catch (err) {
    const code = err instanceof Error && "code" in err ? String((err as NodeJS.ErrnoException).code) : "";
    throw new Error(`无法启动服务进程${code ? `（${code}）` : ""}`);
  }
  child.once("error", () => {});
  child.unref();
  if (!child.pid) throw new Error("无法启动服务进程");
  return child.pid;
}

export async function startLauncher(id: string, port: number) {
  const item = find(id);
  assertPort(id, port);
  if (await portOpen(port)) throw new Error(`${port} 已在监听`);
  savePort(id, port);
  const script = path.join(scriptsDir(), item.script);
  if (!fs.existsSync(script)) throw new Error(`找不到脚本 ${item.script}`);
  const previous = readRuns()[id];
  if (previous?.pid && pidAlive(previous.pid)) await killPid(previous.pid);
  fs.mkdirSync(PATHS.logsDir, { recursive: true });
  const log = path.join(PATHS.logsDir, `${id}.log`);
  const err = path.join(PATHS.logsDir, `${id}.err.log`);
  fs.rmSync(log, { force: true });
  fs.rmSync(err, { force: true });
  const runner = writeRunner(id, script, port);
  const pid = startHidden(runner, log, err, scriptsDir());
  await withRuns((runs) => {
    runs[id] = { pid, log, err, startedAt: Date.now() };
  });
}

export async function stopLauncher(id: string) {
  const item = find(id);
  const pids = new Set(await pidsOnPort(item.port));
  await withRuns((runs) => {
    const run = runs[id];
    if (run?.pid) pids.add(run.pid);
    if (run) runs[id] = { ...runs[id], dismissed: true, error: undefined };
  });
  if (!pids.size) throw new Error(`${item.port} 上没有正在监听的进程`);
  await Promise.all([...pids].map((pid) => killPid(pid)));
  await withRuns((runs) => {
    if (runs[id]) runs[id] = { ...runs[id], dismissed: true, error: undefined };
  });
}
