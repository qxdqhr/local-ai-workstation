import fs from "fs";
import path from "path";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { AsyncLocalStorage } from "node:async_hooks";
import { PATHS, localAiRoot, managedComfyOutputDir } from "./paths.ts";
import { configuredDevice, configuredServices } from "./config.ts";
import { SERVICE_DEFAULTS } from "./types.ts";
import {
  baseEnv,
  killPid,
  listeningPid,
  portOpen,
  resolveUserPython,
  spawnService,
  waitForPort,
} from "./proc.ts";
import type { Lang, ServiceId, ServiceView } from "./types.ts";

interface ProcRec {
  pid: number;
  owned: boolean;
  pinned: boolean;
  child?: ChildProcess;
  lang?: Lang;
}

interface ServiceDef {
  id: ServiceId;
  label: string;
  port: number;
  url: string | null;
  gpu: boolean;
  /** 进程怎么活：child 跟着工作站，detached 必须脱离父进程（AUDIT-003） */
  lifecycle: "child" | "detached";
  enabled?: boolean;
}

/** 唯一来源在 types.ts 的 SERVICE_DEFAULTS；这里只是加一个可变的 `enabled`。 */
export const SERVICES: ServiceDef[] = SERVICE_DEFAULTS.map((item) => ({
  id: item.id,
  label: item.label,
  port: item.port,
  url: item.url,
  gpu: item.gpu,
  lifecycle: item.lifecycle,
}));

/** 把用户配置里的端口/启用状态叠到基础定义上。 */
export function serviceDefs(): ServiceDef[] {
  const configured = configuredServices();
  return SERVICES.map((svc) => ({
    ...svc,
    port: configured[svc.id]?.port ?? svc.port,
    url: svc.url ? `http://127.0.0.1:${configured[svc.id]?.port ?? svc.port}` : null,
    enabled: configured[svc.id]?.enabled ?? true,
  }));
}

export function serviceUrl(id: ServiceId): string {
  const svc = defOf(id);
  return svc.url ?? `http://127.0.0.1:${svc.port}`;
}

const procs = new Map<ServiceId, ProcRec>();

export interface GpuLease {
  owner: string;
  task: string;
  phase: string;
}

/**
 * 每个服务「启动到端口打开」的最长等待预算。
 *
 * 2026-11-18 实测：IndexTTS 在 8GB 显存上要加载 IndexTTS-2 与 GPT 权重，
 * 端口打开需要 3~5 分钟；原来统一 120s 会误判成「启动超时」并把刚起的进程杀掉。
 * 没列出的服务仍走默认 120s。
 */
const START_TIMEOUT_MS: Partial<Record<ServiceId, number>> = {
  comfyui: 180000,
  indextts: 420000,
};

// Shared across entry points, including separately bundled/hot-reloaded callers.
interface LeaseState {
  active: GpuLease | null;
  context: AsyncLocalStorage<GpuLease>;
}
const leaseGlobal = globalThis as typeof globalThis & { __wsGpuLease?: LeaseState };
const leases = leaseGlobal.__wsGpuLease ??= { active: null, context: new AsyncLocalStorage<GpuLease>() };

export function currentGpuLease(): Readonly<GpuLease> | null {
  return leases.active ? { ...leases.active } : null;
}

export function ownsGpuLease(): boolean {
  return leases.active !== null && leases.context.getStore() === leases.active;
}

export class GpuLeaseBusyError extends Error {
  readonly lease: Readonly<GpuLease>;
  constructor(lease: GpuLease) {
    super(`GPU 正由 ${lease.owner} / ${lease.task} 占用（${lease.phase}），请等待任务结束。`);
    this.name = 'GpuLeaseBusyError';
    this.lease = { ...lease };
  }
}

/** Reserve synchronously before any await. Nested service operations retain task ownership. */
export async function withGpuLease<T>(lease: GpuLease, operation: () => Promise<T>): Promise<T> {
  const parent = leases.context.getStore();
  if (leases.active) {
    if (parent !== leases.active) throw new GpuLeaseBusyError(leases.active);
    const previousPhase = parent.phase;
    parent.phase = lease.phase;
    try { return await operation(); }
    finally { parent.phase = previousPhase; }
  }
  const record = { ...lease };
  leases.active = record;
  try { return await leases.context.run(record, operation); }
  finally { if (leases.active === record) leases.active = null; }
}

function serviceOperation<T>(phase: string, operation: () => Promise<T>): Promise<T> {
  return withGpuLease({ owner: 'service', task: phase, phase }, operation);
}


/** 停掉这一进程自己拉起来的服务。外部占用的端口不动。 */
export async function stopOwnedAll() {
  return serviceOperation('stop-owned', async () => {
    const owned = [...procs.entries()].filter(([, rec]) => rec.owned);
    const results = await Promise.allSettled(owned.map(([id, rec]) => stopRecordedService(id, rec)));
    const errors = results.flatMap(result => result.status === "rejected" ? [result.reason] : []);
    if (errors.length) throw new AggregateError(errors, "部分托管服务未停止");
  });
}

function defOf(id: ServiceId) {
  const found = serviceDefs().find((item) => item.id === id);
  if (!found) throw new Error(`未知服务 ${id}`);
  return found;
}

/** ComfyUI 用 /system_stats；Gradio 页面用根路径。无 Web UI 的服务返回 null。 */
export function readyProbePath(id: ServiceId): string | null {
  if (id === "comfyui") return "/system_stats";
  if (id === "indextts" || id === "rvc" || id === "uvr" || id === "gptsovits" || id === "lyricgrid") return "/";
  return null;
}

type FetchLike = (input: string | URL, init?: RequestInit) => Promise<{ status: number }>;

/** 端口已监听时探测 HTTP 是否就绪。注入 fetch 便于单测。 */
export async function probeServiceReady(
  id: ServiceId,
  port: number,
  fetchFn: FetchLike = fetch,
  timeoutMs = 2000,
  signal?: AbortSignal,
): Promise<boolean> {
  const probePath = readyProbePath(id);
  if (!probePath) return false;
  const url = `http://127.0.0.1:${port}${probePath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, { signal: signal ? AbortSignal.any([signal, controller.signal]) : controller.signal });
    return res.status >= 200 && res.status < 400;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const readyCache = new Map<string, { ready: boolean; at: number }>();
const READY_CACHE_MS = 2000;

async function cachedProbeReady(id: ServiceId, port: number): Promise<boolean> {
  const key = `${id}:${port}`;
  const now = Date.now();
  const hit = readyCache.get(key);
  if (hit && now - hit.at < READY_CACHE_MS) return hit.ready;
  const ready = await probeServiceReady(id, port);
  readyCache.set(key, { ready, at: now });
  return ready;
}

function hasExited(child: ChildProcess | undefined): boolean {
  return !!child && (child.exitCode != null || child.signalCode != null);
}

export async function syncServices() {
  const listening = new Set<ServiceId>();
  for (const svc of serviceDefs()) {
    const open = await portOpen(svc.port);
    const current = procs.get(svc.id);
    if (hasExited(current?.child)) procs.delete(svc.id);
    if (!open) {
      if (!procs.get(svc.id)?.owned) procs.delete(svc.id);
      continue;
    }
    listening.add(svc.id);
    if (!procs.has(svc.id)) {
      const pid = (await listeningPid(svc.port)) ?? 0;
      if (!procs.has(svc.id)) procs.set(svc.id, { pid, owned: false, pinned: false });
    }
  }
  return listening;
}

export async function serviceViews(): Promise<ServiceView[]> {
  const openPorts = await syncServices();
  const rows: ServiceView[] = [];
  for (const svc of serviceDefs()) {
    const rec = procs.get(svc.id);
    const listening = openPorts.has(svc.id);
    const ready = listening ? await cachedProbeReady(svc.id, svc.port) : false;
    rows.push({
      id: svc.id,
      label: svc.label,
      port: svc.port,
      url: svc.url,
      gpu: svc.gpu,
      enabled: svc.enabled ?? true,
      listening,
      ready,
      owned: Boolean(rec?.owned),
      pinned: Boolean(rec?.pinned),
    });
  }
  return rows;
}

function ffmpegDir() {
  return fs.existsSync(path.join(PATHS.ffmpegDir, "ffmpeg.exe")) ? PATHS.ffmpegDir : "";
}


function prependPath(env: NodeJS.ProcessEnv, parts: string[]) {
  env.PATH = [...parts.filter(Boolean), env.PATH ?? ""].join(";");
  return env;
}

/**
 * 按服务声明的 `lifecycle` 决定怎么 spawn（AUDIT-003）。
 *
 * `detached` 不是随手开的开关：Next 这类应用在 Windows 上被工作站当普通子进程拉起时，
 * 会「Ready 之后立刻退出」（日志里一串 Ready、端口一闪就没）。声明成 detached 后
 * 进程脱离父进程，停止仍走 `stopService` 按端口 PID 杀。
 */
function spawnLifecycle(
  command: string,
  args: string[],
  opts: { cwd?: string; env: NodeJS.ProcessEnv; logFile: string },
  svc: ServiceDef,
): ReturnType<typeof spawn> {
  if (svc.lifecycle !== "detached") {
    return spawnService(command, args, { cwd: opts.cwd, env: opts.env, logFile: opts.logFile });
  }
  fs.mkdirSync(path.dirname(opts.logFile), { recursive: true });
  const fd = fs.openSync(opts.logFile, "a");
  try {
    const child = spawn(command, args, {
      cwd: opts.cwd,
      env: opts.env,
      windowsHide: true,
      detached: true,
      stdio: ["ignore", fd, fd],
    });
    child.unref();
    return child;
  } finally {
    fs.closeSync(fd);
  }
}

async function serviceTempDir(): Promise<string> {
  const system = tmpdir();
  const fallback = path.join(PATHS.logsDir, "..", "comfy-tmp");
  try {
    await verifyWritableDirectory(system);
    return system;
  } catch {
    try {
      await fs.promises.mkdir(fallback, { recursive: true });
      await verifyWritableDirectory(fallback);
      return fallback;
    } catch (error) {
      throw new Error(`临时目录不可写（${system}、${fallback}）：${String(error)}`);
    }
  }
}

async function verifyWritableDirectory(dir: string) {
  const probe = path.join(dir, `.comfy-probe-${randomUUID()}.tmp`);
  const file = await fs.promises.open(probe, "wx");
  try { await file.writeFile("ok"); }
  finally {
    await file.close();
    await fs.promises.unlink(probe);
  }
}

async function comfyOutputDir(): Promise<string> {
  const original = path.join(PATHS.comfy, "output");
  const fallback = managedComfyOutputDir();
  for (const dir of [original, fallback]) {
    try {
      await fs.promises.mkdir(dir, { recursive: true });
      await verifyWritableDirectory(dir);
      for (const folder of ["comic", "workstation", "3d"]) {
        const subdir = path.join(dir, folder);
        if (fs.existsSync(subdir)) await verifyWritableDirectory(subdir);
      }
      return dir;
    } catch (error) {
      if (dir === fallback) throw new Error(`ComfyUI 输出目录不可写（${original}、${fallback}）：${String(error)}`);
    }
  }
  throw new Error("未找到可写的 ComfyUI 输出目录");
}

async function waitForComfyReady(port: number, child?: ChildProcess) {
  const deadline = Date.now() + START_TIMEOUT_MS.comfyui!;
  const controller = new AbortController();
  const failed = () => controller.abort();
  child?.once("error", failed);
  child?.once("exit", failed);
  try {
    while (Date.now() < deadline && !controller.signal.aborted) {
      if (await probeServiceReady("comfyui", port, fetch, 2000, controller.signal) && !controller.signal.aborted) return;
      await delay(400, undefined, { signal: controller.signal }).catch(() => {});
    }
    if (controller.signal.aborted) {
      throw new Error(`ComfyUI 提前退出（${child?.exitCode ?? child?.signalCode ?? "无法创建进程"}）`);
    }
    throw new Error(`ComfyUI 启动超时（127.0.0.1:${port}/system_stats）`);
  } finally {
    child?.off("error", failed);
    child?.off("exit", failed);
  }
}

async function startProcess(id: ServiceId, opts?: { pin?: boolean; lang?: Lang }) {
  const svc = defOf(id);
  if (svc.enabled === false) throw new Error(`${svc.label} 已在设置里禁用`);
  if (await portOpen(svc.port)) {
    if (id === "comfyui") await waitForComfyReady(svc.port);
    const rec = procs.get(id) ?? {
      pid: (await listeningPid(svc.port)) ?? 0,
      owned: false,
      pinned: false,
    };
    if (opts?.pin) rec.pinned = true;
    if (opts?.lang) rec.lang = opts.lang;
    procs.set(id, rec);
    return;
  }
  const previous = procs.get(id);
  if (previous?.owned && !hasExited(previous.child)) {
    throw new Error(`${svc.label} 的托管进程仍在运行。请停止该服务后再启动。`);
  }

  const env = baseEnv();
  /*
   * 2026-11-26：GPT-SoVITS / IndexTTS 这类 python 服务启动时要往 TEMP 里写探针文件。
   * 沙箱或受限环境下 `%LOCALAPPDATA%\Temp` 可能不可写，python 会直接抛
   * `FileNotFoundError: No usable temporary directory found`，于是「配音一条都出不来」。
   * 这里统一给它们一个经过验证可写的临时目录（ComfyUI 走下面自己的分支，逻辑相同）。
   */
  if (id !== "comfyui") {
    try {
      const temp = await serviceTempDir();
      env.TMP = env.TEMP = env.TMPDIR = temp;
    } catch {
      // 都不行就保持继承来的值，让被测服务自己报错，不影响其它服务启动
    }
  }
  const logFile = path.join(PATHS.logsDir, `${id}.log`);
  let child;
  let logOffset = 0;

  if (id === "comfyui") {
    const python = await resolveUserPython();
    env.TMP = env.TEMP = env.TMPDIR = await serviceTempDir();
    const outputDir = await comfyOutputDir();
    logOffset = fs.statSync(logFile, { throwIfNoEntry: false })?.size ?? 0;
    child = spawnService(python, ["main.py", "--listen", "127.0.0.1", "--port", String(svc.port), "--disable-auto-launch", "--output-directory", outputDir], {
      cwd: PATHS.comfy,
      env,
      logFile,
    });
  } else if (id === "indextts") {
    if (!PATHS.indexPython || !fs.existsSync(PATHS.indexPython)) throw new Error(`找不到 IndexTTS 环境，请在 config.json 设置 python.indextts：${PATHS.indexPython || "(空)"}`);
    const modelDir = path.join(localAiRoot(), "models", "indextts", "IndexTTS-2");
    child = spawnService(
      PATHS.indexPython,
      ["webui.py", "--version", "2", "--model_dir", modelDir, "--host", "127.0.0.1", "--port", String(svc.port), "--fp16"],
      { cwd: PATHS.indexTts, env, logFile },
    );
  } else if (id === "indextts-worker") {
    if (!PATHS.indexPython || !fs.existsSync(PATHS.indexPython)) throw new Error(`找不到 IndexTTS 环境，请在 config.json 设置 python.indextts：${PATHS.indexPython || "(空)"}`);
    const lang = opts?.lang ?? "ZH";
    child = spawnService(
      PATHS.indexPython,
      [path.join(PATHS.pythonDir, "tts_worker.py"), "--port", String(svc.port), "--lang", lang],
      { cwd: PATHS.indexTts, env, logFile },
    );
  } else if (id === "rvc") {
    ensureRvcFfmpeg();
    if (!PATHS.rvcPython || !fs.existsSync(PATHS.rvcPython)) throw new Error(`找不到 RVC 的 Python（自动探测 conda 环境 rvc 失败），可用环境变量 RVC_PYTHON 指定：${PATHS.rvcPython || "(空)"}`);
    const conda = path.dirname(PATHS.rvcPython);
    prependPath(env, [PATHS.rvc, ffmpegDir(), conda, path.join(conda, "Scripts"), path.join(conda, "Library", "bin")]);
    env.is_half = "True";
    child = spawnService(PATHS.rvcPython, ["webui.py", "--pycmd", PATHS.rvcPython, "--port", String(svc.port), "--noautoopen"], {
      cwd: PATHS.rvc,
      env,
      logFile,
    });
  } else if (id === "uvr") {
    if (!PATHS.gptsovitsPython || !fs.existsSync(PATHS.gptsovitsPython)) throw new Error(`找不到 GPT-SoVITS 的 Python（自动探测 conda 环境 GPTSoVits 失败），可用环境变量 GPTSOVITS_PYTHON 指定：${PATHS.gptsovitsPython || "(空)"}`);
    const conda = path.dirname(PATHS.gptsovitsPython);
    prependPath(env, [
      PATHS.gptsovits,
      ffmpegDir(),
      conda,
      path.join(conda, "Library", "bin"),
      path.join(conda, "Scripts"),
    ]);
    child = spawnService(PATHS.gptsovitsPython, ["-s", "tools\\uvr5\\webui.py", configuredDevice(), "True", String(svc.port), "False"], {
      cwd: PATHS.gptsovits,
      env,
      logFile,
    });
  } else if (id === "gptsovits") {
    if (!PATHS.gptsovitsPython || !fs.existsSync(PATHS.gptsovitsPython)) throw new Error(`找不到 GPT-SoVITS Python，请在 config.json 设置 python.gptsovits：${PATHS.gptsovitsPython || "(空)"}`);
    const conda = path.dirname(PATHS.gptsovitsPython);
    prependPath(env, [PATHS.gptsovits, conda, path.join(conda, "Library", "bin"), path.join(conda, "Scripts")]);
    env.is_half = "True";
    env.WEBUI_PORT_MAIN = String(svc.port);
    child = spawnService(PATHS.gptsovitsPython, ["webui.py", "zh_CN"], {
      cwd: PATHS.gptsovits,
      env,
      logFile,
    });
  } else if (id === "lyricgrid") {
    // 词格工具（2026-11-20 接入）：上游是 Next 14 独立应用，代码放在 tools/lyric-grid，
    // 由工作站当子进程拉起（和 ComfyUI 同一套 start/stop/端口探测）。
    const nextBin = path.join(PATHS.lyricGrid, "node_modules", "next", "dist", "bin", "next");
    if (!fs.existsSync(nextBin)) throw new Error(`词格工具没有安装依赖（缺 ${nextBin}），先在 tools/lyric-grid 跑 npm install`);
    const dataDir = path.join(localAiRoot(), "data", "lyric-grid");
    fs.mkdirSync(dataDir, { recursive: true });
    env.LYRIC_GRID_DATA = dataDir;
    // NODE_ENV 在 baseEnv() 里是只读类型，用 Object.assign 绕开类型（值本身就是要设的）
    Object.assign(env, { NODE_ENV: "production" });
    child = spawnLifecycle(
      process.execPath,
      [nextBin, "start", "-p", String(svc.port), "-H", "127.0.0.1"],
      { cwd: PATHS.lyricGrid, env, logFile },
      svc,
    );
  } else {
    throw new Error(`不能启动 ${id}`);
  }

  const pid = child.pid ?? 0;
  procs.set(id, { pid, child, owned: true, pinned: Boolean(opts?.pin), lang: opts?.lang });
  try {
    if (id === "comfyui") await waitForComfyReady(svc.port, child);
    else await waitForPort(svc.port, svc.label, START_TIMEOUT_MS[id] ?? 120000);
  } catch (err) {
    if (pid && !hasExited(child)) await killPid(pid);
    procs.delete(id);
    if (id === "comfyui") {
      const log = await fs.promises.open(logFile, "r").catch(() => null);
      if (log) {
        try {
          const end = (await log.stat()).size;
          const start = Math.max(logOffset, end - 4096);
          const buffer = Buffer.alloc(Math.max(0, end - start));
          const { bytesRead } = await log.read(buffer, 0, buffer.length, start);
          const tail = buffer.subarray(0, bytesRead).toString("utf8").trim();
          if (tail) throw new Error(`${(err as Error).message}\n${tail}`, { cause: err });
        } finally {
          await log.close();
        }
      }
    }
    throw err;
  }
}

function ensureRvcFfmpeg() {
  const bin = ffmpegDir();
  if (!bin) return;
  for (const exe of ["ffmpeg.exe", "ffprobe.exe"]) {
    const dst = path.join(PATHS.rvc, exe);
    if (!fs.existsSync(dst)) fs.copyFileSync(path.join(bin, exe), dst);
  }
}

export async function stopService(id: ServiceId) {
  await syncServices();
  const rec = procs.get(id);
  if (rec && !rec.owned) {
    throw new Error(`${defOf(id).label} 由工作站外部启动，请从原启动入口停止。`);
  }
  if (rec) await stopRecordedService(id, rec);
}

async function stopRecordedService(id: ServiceId, rec: ProcRec) {
  if (procs.get(id) !== rec) return;
  if (rec.pid && !hasExited(rec.child)) {
    await killPid(rec.pid);
    const deadline = Date.now() + 10000;
    while (!hasExited(rec.child) && Date.now() < deadline) await delay(100);
    if (!hasExited(rec.child)) {
      throw new Error(`${defOf(id).label} 的托管进程未退出（PID ${rec.pid}）。`);
    }
  }
  if (procs.get(id) === rec) procs.delete(id);
}

/**
 * 不碰显卡的服务（词格工具这类）走这条：不占 GPU 租约、不检查显存占用。
 * 2026-11-20：词格工具第一次启动被「GPU 正由 comic 占用」挡下，其实它纯 CPU。
 */
function cpuOnly(id: ServiceId): boolean {
  return defOf(id).gpu === false;
}

export async function openService(id: ServiceId) {
  if (id === "indextts-worker") throw new Error("念稿进程没有页面");
  const url = defOf(id).url;
  if (!url) throw new Error("该服务没有页面");
  // 两条显式策略（AUDIT-003）：纯 CPU 服务不申请 GPU 租约、也不检查显存占用
  if (cpuOnly(id)) {
    await stopOwnedExcept(id);
    await startProcess(id, { pin: true });
    return url;
  }
  return serviceOperation(`open:${id}`, async () => {
    const blocker = await gpuBlockerDetail(id);
    if (blocker) throw new GpuBusyError(blocker);
    await stopOwnedExcept(id);
    await startProcess(id, { pin: true });
    return url;
  });
}

export async function startService(id: ServiceId) {
  if (cpuOnly(id)) {
    await stopOwnedExcept(id);
    await startProcess(id, { pin: false });
    return;
  }
  return serviceOperation(`start:${id}`, async () => {
    const blocker = await gpuBlockerDetail(id);
    if (blocker) throw new GpuBusyError(blocker);
    await stopOwnedExcept(id);
    await startProcess(id, { pin: false });
  });
}

async function stopOwnedExcept(keep?: ServiceId) {
  await syncServices();
  for (const svc of serviceDefs()) {
    if (svc.id === keep) continue;
    /*
     * 2026-11-20 修：不碰显卡的服务（词格工具这类）不该被「要开 GPU 服务」顺手停掉。
     * 之前出图作业启动 ensureService('comfyui') → stopOwnedExcept → 把词格工具一起杀了，
     * 表现就是「刚启动、过一会儿 3100 自己没了」。
     */
    if (svc.gpu === false) continue;
    const rec = procs.get(svc.id);
    if (rec?.owned && !rec.pinned) await stopRecordedService(svc.id, rec);
  }
}

/**
 * 显卡被谁占着。**结构化**返回，不只是给人看的一句话：
 * 界面据此给出「停掉它再来」的按钮，光有一句话用户只能自己猜怎么办。
 * （有声漫画的「试听」就是踩在这上面：一句 error 落在左边的卡片里，用户根本没看见。）
 */
export interface GpuBlockerInfo {
  serviceId: ServiceId;
  label: string;
  /** pinned = 被「打开原页面」占着；external = 在跑但不是工作站这次启动的 */
  kind: "pinned" | "external";
  message: string;
}

export class GpuBusyError extends Error {
  readonly blocker: GpuBlockerInfo;
  constructor(blocker: GpuBlockerInfo) {
    super(blocker.message);
    this.name = "GpuBusyError";
    this.blocker = blocker;
  }
}

export async function gpuBlockerDetail(need: ServiceId | "subprocess"): Promise<GpuBlockerInfo | null> {
  await syncServices();
  for (const svc of serviceDefs()) {
    if (need !== "subprocess" && svc.id === need) continue;
    // 2026-11-19：animate / mocap / remix 这类纯子进程作业用 ffmpeg 跑，
    // 不碰显存，所以 ComfyUI 开着也不该拦它们（以前会被 owner 判定卡在 queued）。
    if (need === "subprocess" && svc.id === "comfyui") continue;
    const rec = procs.get(svc.id);
    if (!rec) continue;
    if (rec.pinned) {
      return {
        serviceId: svc.id,
        label: svc.label,
        kind: "pinned",
        message: `${svc.label} 正由「打开原页面」占用 GPU。请先在服务台停止它。`,
      };
    }
    if (!rec.owned) {
      return {
        serviceId: svc.id,
        label: svc.label,
        kind: "external",
        message: `${svc.label} 由工作站外部启动，请从原启动入口停止。`,
      };
    }
  }
  return null;
}

/** Pinned or external listeners that we must not kill automatically. */
export async function gpuBlocker(need: ServiceId | "subprocess"): Promise<string | null> {
  if (leases.active && !ownsGpuLease()) return new GpuLeaseBusyError(leases.active).message;
  return (await gpuBlockerDetail(need))?.message ?? null;
}

/**
 * 从一个错误里取出「谁占着显卡」。不是显卡被占就返回 null。
 *
 * 放在这里（而不是各调用方自己 instanceof）是因为它要能被单测：
 * 调用方那层模块（lib/dub/jobs.ts）引入了 `@/` 路径别名，node 直接跑不了测试。
 */
export function blockerOfError(err: unknown): { id: ServiceId; label: string } | null {
  if (!(err instanceof GpuBusyError)) return null;
  return { id: err.blocker.serviceId, label: err.blocker.label };
}

/**
 * 把引擎错误收成 HTTP 体。显卡被占必须带结构化 blocker，
 * 界面和 Agent 工具才能给出「停掉它再试」，而不是只剩一句 error。
 */
export function failureOf(err: unknown): {
  status: number;
  body: { ok: false; error: string; code?: "gpu_busy"; blocker?: GpuBlockerInfo };
} {
  if (err instanceof GpuBusyError) {
    return {
      status: 409,
      body: { ok: false, error: err.blocker.message, code: "gpu_busy", blocker: err.blocker },
    };
  }
  if (err instanceof GpuLeaseBusyError) {
    return { status: 409, body: { ok: false, error: err.message, code: 'gpu_busy' } };
  }
  return {
    status: 400,
    body: { ok: false, error: err instanceof Error ? err.message : String(err) },
  };
}

export async function ensureExclusive() {
  return serviceOperation('exclusive', async () => {
    const blocker = await gpuBlockerDetail("subprocess");
    if (blocker) throw new GpuBusyError(blocker);
    await stopOwnedExcept();
  });
}

export async function ensureService(id: ServiceId, opts?: { lang?: Lang }) {
  return serviceOperation(`ensure:${id}`, async () => {
    await syncServices();
    const blocker = await gpuBlockerDetail(id);
    if (blocker) throw new GpuBusyError(blocker);
    const rec = procs.get(id);
    if (id === "indextts-worker" && rec?.owned && opts?.lang && rec.lang && rec.lang !== opts.lang) {
      await stopService(id);
    }
    await stopOwnedExcept(id);
    await startProcess(id, { lang: opts?.lang, pin: procs.get(id)?.pinned });
  });
}

export async function releaseIdle() {
  if (leases.active) return;
  // Hold the same lease while stopping services: a new task cannot enter mid-cleanup.
  return serviceOperation('release-idle', async () => {
    await syncServices();
    for (const svc of serviceDefs()) {
      const rec = procs.get(svc.id);
      if (rec?.owned && !rec.pinned) await stopRecordedService(svc.id, rec);
    }
  });
}

export function ffmpegExe() {
  const known = path.join(PATHS.ffmpegDir, "ffmpeg.exe");
  return fs.existsSync(known) ? known : "ffmpeg";
}

export function childEnvFor(kind: "rvc" | "uvr") {
  const env = baseEnv();
  const python = kind === "rvc" ? PATHS.rvcPython : PATHS.gptsovitsPython;
  const conda = python ? path.dirname(python) : "";
  const head = kind === "rvc" ? PATHS.rvc : PATHS.gptsovits;
  const parts = [head, ffmpegDir(), conda];
  if (conda) parts.push(path.join(conda, "Scripts"), path.join(conda, "Library", "bin"));
  prependPath(env, parts);
  if (kind === "rvc") {
    env.PYTHONPATH = PATHS.rvc;
    env.is_half = "True";
    env.PIP_CACHE_DIR = path.join(localAiRoot(), "cache", "pip");
  }
  return env;
}
