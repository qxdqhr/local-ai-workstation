var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};

// ../core/src/config.ts
import path from "node:path";
function configureCore(next) {
  override = { ...override, ...next };
}
function defaultRoot() {
  const cwd = process.cwd();
  return path.basename(cwd).toLowerCase() === "workstation" ? path.resolve(cwd, "..") : cwd;
}
function localAiRoot() {
  return path.resolve(override.root ?? defaultRoot());
}
function workstationRoot() {
  return path.resolve(override.workstation ?? path.join(localAiRoot(), "workstation"));
}
function configuredFfmpegDir() {
  return override.ffmpegDir ?? DEFAULT_FFMPEG_DIR;
}
var override, DEFAULT_FFMPEG_DIR;
var init_config = __esm({
  "../core/src/config.ts"() {
    "use strict";
    override = {};
    DEFAULT_FFMPEG_DIR = "C:\\Users\\95166\\AppData\\Local\\ffmpeg\\ffmpeg-9.0.2-essentials_build\\bin";
  }
});

// ../core/src/paths.ts
import path2 from "node:path";
function compute() {
  const root = localAiRoot();
  const ws = workstationRoot();
  return {
    jobsDir: path2.join(ws, "data", "jobs"),
    logsDir: path2.join(ws, "data", "logs"),
    workJobs: path2.join(root, "work", "jobs"),
    voices: path2.join(root, "models", "voices"),
    rvcWeights: path2.join(root, "models", "rvc", "weights"),
    rvcIndexes: path2.join(root, "models", "rvc", "indexes"),
    uvrWeights: path2.join(root, "models", "uvr"),
    comfy: path2.join(root, "tools", "ComfyUI"),
    indexTts: path2.join(root, "tools", "IndexTTS"),
    indexPython: path2.join(root, "tools", "IndexTTS", ".venv", "Scripts", "python.exe"),
    rvc: path2.join(root, "tools", "RVC"),
    rvcPython: "D:\\anaconda3\\envs\\rvc\\python.exe",
    gptsovits: path2.join(root, "tools", "GPT-SoVITS"),
    gptsovitsPython: "D:\\anaconda3\\envs\\GPTSoVits\\python.exe",
    pythonDir: path2.join(ws, "python"),
    ffmpegDir: configuredFfmpegDir()
  };
}
function current() {
  const key = `${localAiRoot()}|${workstationRoot()}|${configuredFfmpegDir()}`;
  if (cached === null || key !== cachedKey) {
    cached = compute();
    cachedKey = key;
  }
  return cached;
}
function jobWorkDir(id) {
  return path2.join(PATHS.workJobs, id);
}
var cachedKey, cached, PATHS;
var init_paths = __esm({
  "../core/src/paths.ts"() {
    "use strict";
    init_config();
    cachedKey = "";
    cached = null;
    PATHS = new Proxy({}, {
      get(_target, key) {
        return current()[key];
      },
      ownKeys() {
        return Reflect.ownKeys(current());
      },
      getOwnPropertyDescriptor() {
        return { enumerable: true, configurable: true };
      }
    });
  }
});

// ../core/src/store.ts
var store_exports = {};
__export(store_exports, {
  appendLog: () => appendLog,
  listJobs: () => listJobs,
  logPath: () => logPath,
  newJobId: () => newJobId,
  readJob: () => readJob,
  readLogTail: () => readLogTail,
  updateJob: () => updateJob,
  writeJob: () => writeJob
});
import fs from "fs";
import path3 from "path";
function ensure() {
  fs.mkdirSync(jobsDir, { recursive: true });
  fs.mkdirSync(PATHS.logsDir, { recursive: true });
  fs.mkdirSync(PATHS.workJobs, { recursive: true });
}
function fileOf(id) {
  if (!/^[\w-]+$/.test(id)) throw new Error("\u975E\u6CD5\u4F5C\u4E1A\u7F16\u53F7");
  return path3.join(jobsDir, `${id}.json`);
}
function listJobs() {
  ensure();
  return fs.readdirSync(jobsDir).filter((name2) => name2.endsWith(".json")).map((name2) => JSON.parse(fs.readFileSync(path3.join(jobsDir, name2), "utf8"))).sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
}
function readJob(id) {
  ensure();
  const file = fileOf(id);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
function writeJob(job) {
  ensure();
  const file = fileOf(job.id);
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(job, null, 2), "utf8");
  fs.renameSync(tmp, file);
}
function updateJob(id, change) {
  const run = chain.then(() => {
    const current2 = readJob(id);
    if (!current2) throw new Error("\u4F5C\u4E1A\u4E0D\u5B58\u5728");
    const next = change(current2);
    next.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    writeJob(next);
    return next;
  });
  chain = run.then(
    () => void 0,
    () => void 0
  );
  return run;
}
function logPath(id) {
  return path3.join(PATHS.workJobs, id, "log.txt");
}
function appendLog(id, text) {
  const file = logPath(id);
  fs.mkdirSync(path3.dirname(file), { recursive: true });
  fs.appendFileSync(file, text.endsWith("\n") ? text : `${text}
`, "utf8");
}
function readLogTail(id, maxLines = 120) {
  const file = logPath(id);
  if (!fs.existsSync(file)) return "";
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);
  return lines.slice(-maxLines).join("\n");
}
function newJobId() {
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").replace(/\..+$/, "").replace("T", "-");
  const rand = Math.random().toString(36).slice(2, 6);
  return `${stamp}-${rand}`;
}
var jobsDir, chain;
var init_store = __esm({
  "../core/src/store.ts"() {
    init_paths();
    jobsDir = PATHS.jobsDir;
    chain = Promise.resolve();
  }
});

// ../core/src/index.ts
init_config();
init_paths();

// ../core/src/services.ts
init_paths();
import fs3 from "fs";
import path5 from "path";

// ../core/src/proc.ts
init_store();
import { spawn, execFile, execFileSync } from "child_process";
import fs2 from "fs";
import net from "net";
import path4 from "path";
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function portOpen(port) {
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
function listeningPid(port) {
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
function killPid(pid) {
  if (!pid) return Promise.resolve();
  return new Promise((resolve) => {
    execFile("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true }, () => resolve());
  });
}
function baseEnv() {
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
var Cancelled = class extends Error {
  constructor() {
    super("\u5DF2\u53D6\u6D88");
    this.name = "Cancelled";
  }
};
function runLogged(jobId, command, args, opts, signal) {
  return new Promise((resolve, reject2) => {
    const child = spawn(command, args, {
      cwd: opts.cwd,
      env: opts.env ?? baseEnv(),
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const onAbort = () => {
      if (child.pid) void killPid(child.pid);
    };
    if (signal.aborted) {
      onAbort();
      reject2(new Cancelled());
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
    const write = (chunk) => appendLog(jobId, chunk.toString("utf8"));
    child.stdout?.on("data", write);
    child.stderr?.on("data", write);
    child.on("error", (err) => {
      signal.removeEventListener("abort", onAbort);
      reject2(err);
    });
    child.on("close", (code) => {
      signal.removeEventListener("abort", onAbort);
      if (signal.aborted) {
        reject2(new Cancelled());
        return;
      }
      if (code === 0) resolve();
      else reject2(new Error(`${command} \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}`));
    });
  });
}
function spawnService(command, args, opts) {
  fs2.mkdirSync(path4.dirname(opts.logFile), { recursive: true });
  const fd = fs2.openSync(opts.logFile, "a");
  return spawn(command, args, {
    cwd: opts.cwd,
    env: opts.env ?? baseEnv(),
    windowsHide: true,
    stdio: ["ignore", fd, fd]
  });
}
function resolveUserPython() {
  const candidates = [];
  for (const name2 of ["python", "py"]) {
    try {
      const out = execFileSync("where", [name2], { encoding: "utf8", windowsHide: true });
      for (const line of out.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)) {
        if (/WindowsApps/i.test(line)) continue;
        if (/\\py\.exe$/i.test(line)) continue;
        if (!candidates.includes(line)) candidates.push(line);
      }
    } catch {
    }
  }
  for (const exe of candidates) {
    try {
      execFileSync(exe, ["-c", "import torch"], { windowsHide: true, stdio: "ignore", timeout: 6e4 });
      return exe;
    } catch {
    }
  }
  throw new Error("\u627E\u4E0D\u5230\u5E26 torch \u7684 Python\u3002ComfyUI \u9700\u8981\u5B83\uFF0C\u7A7A\u7684 py \u542F\u52A8\u5668\u4E0D\u80FD\u7528\u3002");
}
async function waitForPort(port, label, ms = 12e4) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await portOpen(port)) return;
    await sleep(1e3);
  }
  throw new Error(`${label} \u542F\u52A8\u8D85\u65F6\uFF08127.0.0.1:${port}\uFF09`);
}

// ../core/src/services.ts
var SERVICES = [
  { id: "comfyui", label: "ComfyUI", port: 8188, url: "http://127.0.0.1:8188", gpu: true },
  { id: "indextts", label: "IndexTTS \u9875\u9762", port: 7860, url: "http://127.0.0.1:7860", gpu: true },
  { id: "indextts-worker", label: "IndexTTS \u5FF5\u7A3F", port: 7861, url: null, gpu: true },
  { id: "rvc", label: "RVC", port: 7865, url: "http://127.0.0.1:7865", gpu: true },
  { id: "uvr", label: "UVR5", port: 9873, url: "http://127.0.0.1:9873", gpu: true },
  { id: "gptsovits", label: "GPT-SoVITS", port: 9874, url: "http://127.0.0.1:9874", gpu: true }
];
var procs = /* @__PURE__ */ new Map();
function defOf(id) {
  const found = SERVICES.find((item) => item.id === id);
  if (!found) throw new Error(`\u672A\u77E5\u670D\u52A1 ${id}`);
  return found;
}
async function syncServices() {
  for (const svc of SERVICES) {
    const open = await portOpen(svc.port);
    if (!open) {
      procs.delete(svc.id);
      continue;
    }
    if (!procs.has(svc.id)) {
      const pid = await listeningPid(svc.port) ?? 0;
      procs.set(svc.id, { pid, owned: false, pinned: false });
    }
  }
}
async function serviceViews() {
  await syncServices();
  return SERVICES.map((svc) => {
    const rec = procs.get(svc.id);
    return {
      id: svc.id,
      label: svc.label,
      port: svc.port,
      url: svc.url,
      gpu: svc.gpu,
      listening: Boolean(rec),
      owned: Boolean(rec?.owned),
      pinned: Boolean(rec?.pinned)
    };
  });
}
function ffmpegDir() {
  return fs3.existsSync(path5.join(PATHS.ffmpegDir, "ffmpeg.exe")) ? PATHS.ffmpegDir : "";
}
function prependPath(env, parts) {
  env.PATH = [...parts.filter(Boolean), env.PATH ?? ""].join(";");
  return env;
}
async function startProcess(id, opts) {
  const svc = defOf(id);
  if (await portOpen(svc.port)) {
    const rec = procs.get(id) ?? {
      pid: await listeningPid(svc.port) ?? 0,
      owned: false,
      pinned: false
    };
    if (opts?.pin) rec.pinned = true;
    if (opts?.lang) rec.lang = opts.lang;
    procs.set(id, rec);
    return;
  }
  const env = baseEnv();
  const logFile = path5.join(PATHS.logsDir, `${id}.log`);
  let child;
  if (id === "comfyui") {
    const python = resolveUserPython();
    child = spawnService(python, ["main.py", "--listen", "127.0.0.1", "--port", "8188", "--disable-auto-launch"], {
      cwd: PATHS.comfy,
      env,
      logFile
    });
  } else if (id === "indextts") {
    if (!fs3.existsSync(PATHS.indexPython)) throw new Error(`\u627E\u4E0D\u5230 IndexTTS \u73AF\u5883: ${PATHS.indexPython}`);
    const modelDir = path5.join(localAiRoot(), "models", "indextts", "IndexTTS-2");
    child = spawnService(
      PATHS.indexPython,
      ["webui.py", "--version", "2", "--model_dir", modelDir, "--host", "127.0.0.1", "--port", "7860", "--fp16"],
      { cwd: PATHS.indexTts, env, logFile }
    );
  } else if (id === "indextts-worker") {
    if (!fs3.existsSync(PATHS.indexPython)) throw new Error(`\u627E\u4E0D\u5230 IndexTTS \u73AF\u5883: ${PATHS.indexPython}`);
    const lang = opts?.lang ?? "ZH";
    child = spawnService(
      PATHS.indexPython,
      [path5.join(PATHS.pythonDir, "tts_worker.py"), "--port", "7861", "--lang", lang],
      { cwd: PATHS.indexTts, env, logFile }
    );
  } else if (id === "rvc") {
    ensureRvcFfmpeg();
    const conda = "D:\\anaconda3\\envs\\rvc";
    prependPath(env, [PATHS.rvc, ffmpegDir(), conda, path5.join(conda, "Scripts"), path5.join(conda, "Library", "bin")]);
    env.is_half = "True";
    child = spawnService(PATHS.rvcPython, ["webui.py", "--pycmd", PATHS.rvcPython, "--port", "7865", "--noautoopen"], {
      cwd: PATHS.rvc,
      env,
      logFile
    });
  } else if (id === "uvr") {
    const conda = "D:\\anaconda3\\envs\\GPTSoVits";
    prependPath(env, [
      PATHS.gptsovits,
      ffmpegDir(),
      conda,
      path5.join(conda, "Library", "bin"),
      path5.join(conda, "Scripts")
    ]);
    child = spawnService(PATHS.gptsovitsPython, ["-s", "tools\\uvr5\\webui.py", "cuda:0", "True", "9873", "False"], {
      cwd: PATHS.gptsovits,
      env,
      logFile
    });
  } else if (id === "gptsovits") {
    const conda = "D:\\anaconda3\\envs\\GPTSoVits";
    prependPath(env, [PATHS.gptsovits, conda, path5.join(conda, "Library", "bin"), path5.join(conda, "Scripts")]);
    env.is_half = "True";
    child = spawnService(PATHS.gptsovitsPython, ["webui.py", "zh_CN"], {
      cwd: PATHS.gptsovits,
      env,
      logFile
    });
  } else {
    throw new Error(`\u4E0D\u80FD\u542F\u52A8 ${id}`);
  }
  const pid = child.pid ?? 0;
  procs.set(id, { pid, owned: true, pinned: Boolean(opts?.pin), lang: opts?.lang });
  try {
    await waitForPort(svc.port, svc.label, id === "comfyui" ? 18e4 : 12e4);
  } catch (err) {
    if (pid) await killPid(pid);
    procs.delete(id);
    throw err;
  }
}
function ensureRvcFfmpeg() {
  const bin = ffmpegDir();
  if (!bin) return;
  for (const exe of ["ffmpeg.exe", "ffprobe.exe"]) {
    const dst = path5.join(PATHS.rvc, exe);
    if (!fs3.existsSync(dst)) fs3.copyFileSync(path5.join(bin, exe), dst);
  }
}
async function stopService(id) {
  await syncServices();
  const rec = procs.get(id);
  const pid = rec?.pid || await listeningPid(defOf(id).port) || 0;
  if (pid) await killPid(pid);
  procs.delete(id);
  const start = Date.now();
  while (Date.now() - start < 15e3) {
    if (!await portOpen(defOf(id).port)) return;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}
async function openService(id) {
  if (id === "indextts-worker") throw new Error("\u5FF5\u7A3F\u8FDB\u7A0B\u6CA1\u6709\u9875\u9762");
  const blocker = await gpuBlockerDetail(id);
  if (blocker) throw new GpuBusyError(blocker);
  await stopOwnedExcept(id);
  await startProcess(id, { pin: true });
  const url = defOf(id).url;
  if (!url) throw new Error("\u8BE5\u670D\u52A1\u6CA1\u6709\u9875\u9762");
  return url;
}
async function startService(id) {
  const blocker = await gpuBlockerDetail(id);
  if (blocker) throw new GpuBusyError(blocker);
  await stopOwnedExcept(id);
  await startProcess(id, { pin: false });
}
async function stopOwnedExcept(keep) {
  await syncServices();
  for (const svc of SERVICES) {
    if (svc.id === keep) continue;
    const rec = procs.get(svc.id);
    if (rec?.owned && !rec.pinned) await stopService(svc.id);
  }
}
var GpuBusyError = class extends Error {
  blocker;
  constructor(blocker) {
    super(blocker.message);
    this.name = "GpuBusyError";
    this.blocker = blocker;
  }
};
async function gpuBlockerDetail(need) {
  await syncServices();
  for (const svc of SERVICES) {
    if (need !== "subprocess" && svc.id === need) continue;
    const rec = procs.get(svc.id);
    if (!rec) continue;
    if (rec.pinned) {
      return {
        serviceId: svc.id,
        label: svc.label,
        kind: "pinned",
        message: `${svc.label} \u6B63\u7531\u300C\u6253\u5F00\u539F\u9875\u9762\u300D\u5360\u7528 GPU\u3002\u8BF7\u5148\u5728\u670D\u52A1\u53F0\u505C\u6B62\u5B83\u3002`
      };
    }
    if (!rec.owned) {
      return {
        serviceId: svc.id,
        label: svc.label,
        kind: "external",
        message: `${svc.label} \u5DF2\u5728\u8FD0\u884C\uFF0C\u4F46\u4E0D\u662F\u5DE5\u4F5C\u7AD9\u542F\u52A8\u7684\u3002\u8BF7\u5148\u5728\u670D\u52A1\u53F0\u505C\u6B62\u5B83\u3002`
      };
    }
  }
  return null;
}
async function gpuBlocker(need) {
  return (await gpuBlockerDetail(need))?.message ?? null;
}
function failureOf(err) {
  if (err instanceof GpuBusyError) {
    return {
      status: 409,
      body: { ok: false, error: err.blocker.message, code: "gpu_busy", blocker: err.blocker }
    };
  }
  return {
    status: 400,
    body: { ok: false, error: err instanceof Error ? err.message : String(err) }
  };
}
async function ensureExclusive() {
  const blocker = await gpuBlockerDetail("subprocess");
  if (blocker) throw new GpuBusyError(blocker);
  await stopOwnedExcept();
}
async function ensureService(id, opts) {
  await syncServices();
  const blocker = await gpuBlocker(id);
  if (blocker) throw new Error(blocker);
  const rec = procs.get(id);
  if (id === "indextts-worker" && rec?.owned && opts?.lang && rec.lang && rec.lang !== opts.lang) {
    await stopService(id);
  }
  await stopOwnedExcept(id);
  await startProcess(id, { lang: opts?.lang, pin: procs.get(id)?.pinned });
}
async function releaseIdle() {
  const { listJobs: listJobs2 } = await Promise.resolve().then(() => (init_store(), store_exports));
  const active = listJobs2().some((job) => job.status === "queued" || job.status === "running");
  if (active) return;
  await syncServices();
  for (const svc of SERVICES) {
    const rec = procs.get(svc.id);
    if (rec?.owned && !rec.pinned) await stopService(svc.id);
  }
}
function ffmpegExe() {
  const known = path5.join(PATHS.ffmpegDir, "ffmpeg.exe");
  return fs3.existsSync(known) ? known : "ffmpeg";
}
function childEnvFor(kind) {
  const env = baseEnv();
  const conda = kind === "rvc" ? "D:\\anaconda3\\envs\\rvc" : "D:\\anaconda3\\envs\\GPTSoVits";
  const head = kind === "rvc" ? PATHS.rvc : PATHS.gptsovits;
  prependPath(env, [head, ffmpegDir(), conda, path5.join(conda, "Scripts"), path5.join(conda, "Library", "bin")]);
  if (kind === "rvc") {
    env.PYTHONPATH = PATHS.rvc;
    env.is_half = "True";
    env.PIP_CACHE_DIR = path5.join(localAiRoot(), "cache", "pip");
  }
  return env;
}

// src/host/index.ts
init_store();

// ../core/src/create-job.ts
import fs8 from "fs";
import path10 from "path";

// ../core/src/review.ts
init_paths();
init_store();
import fs5 from "fs";
import path7 from "path";

// ../core/src/voices.ts
init_paths();
import fs4 from "fs";
import path6 from "path";
var NAME_RE = /^[\p{L}\p{N}_-]+$/u;
function assertCharacterName(name2) {
  if (!NAME_RE.test(name2) || name2.startsWith("_") || name2.includes("..")) {
    throw new Error("\u89D2\u8272\u540D\u53EA\u80FD\u5305\u542B\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u548C\u77ED\u6A2A\u7EBF");
  }
}
function voiceDir(name2) {
  assertCharacterName(name2);
  return path6.join(PATHS.voices, name2);
}
function parseBuild(text) {
  const map = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (match) map[match[1]] = match[2].trim();
  }
  const num2 = (key) => {
    if (map[key] == null || map[key] === "") return null;
    const value = Number(map[key]);
    return Number.isFinite(value) ? value : null;
  };
  return {
    f0Lo: num2("f0_lo"),
    f0Hi: num2("f0_hi"),
    lang: map.lang === "JA" ? "JA" : "ZH"
  };
}
function formatBuild(config) {
  return `f0_lo=${config.f0Lo ?? ""}
f0_hi=${config.f0Hi ?? ""}
lang=${config.lang}
`;
}
function readBuild(name2) {
  const file = path6.join(voiceDir(name2), "build.txt");
  if (!fs4.existsSync(file)) return { f0Lo: null, f0Hi: null, lang: "ZH" };
  return parseBuild(fs4.readFileSync(file, "utf8"));
}
function writeBuild(name2, config) {
  const dir = voiceDir(name2);
  fs4.mkdirSync(dir, { recursive: true });
  fs4.writeFileSync(path6.join(dir, "build.txt"), formatBuild(config), "utf8");
}
function ensureCharacterDefaults() {
  const saki = path6.join(PATHS.voices, "saki");
  if (!fs4.existsSync(saki)) return;
  const build = path6.join(saki, "build.txt");
  if (!fs4.existsSync(build)) {
    writeBuild("saki", { f0Lo: 165, f0Hi: 420, lang: "ZH" });
  }
  const persona = path6.join(saki, "persona.txt");
  if (!fs4.existsSync(persona)) fs4.writeFileSync(persona, "", "utf8");
}
function ensureCharacterDir(name2, build) {
  const dir = voiceDir(name2);
  fs4.mkdirSync(path6.join(dir, "train_raw"), { recursive: true });
  const persona = path6.join(dir, "persona.txt");
  if (!fs4.existsSync(persona)) fs4.writeFileSync(persona, "", "utf8");
  const existing = fs4.existsSync(path6.join(dir, "build.txt")) ? readBuild(name2) : { f0Lo: null, f0Hi: null, lang: "ZH" };
  writeBuild(name2, {
    f0Lo: build.f0Lo,
    f0Hi: build.f0Hi,
    lang: existing.lang
  });
  return dir;
}

// ../core/src/review.ts
function safeName(name2) {
  if (!name2 || name2 !== path7.basename(name2) || name2.includes("..")) throw new Error("\u975E\u6CD5\u7247\u6BB5\u540D");
  return name2;
}
function copyClip(batchDir, bucket, name2, destDir) {
  const src = path7.join(batchDir, "slices", bucket, safeName(name2));
  if (!fs5.existsSync(src)) throw new Error(`\u627E\u4E0D\u5230\u7247\u6BB5 ${name2}`);
  let destName = name2;
  if (fs5.existsSync(path7.join(destDir, destName))) {
    destName = `${path7.basename(batchDir)}_${name2}`;
  }
  fs5.copyFileSync(src, path7.join(destDir, destName));
  return { src, dest: path7.join(destDir, destName) };
}
function pickAuto(files) {
  const ranked = files.map((file) => ({ file, size: fs5.statSync(file).size })).sort((a, b) => b.size - a.size);
  return ranked.length > 5 ? ranked[5].file : null;
}
async function continueCharacter(id, body) {
  const job = readJob(id);
  if (!job || job.type !== "character") throw new Error("\u4E0D\u662F\u89D2\u8272\u6784\u5EFA\u4F5C\u4E1A");
  if (job.status !== "awaiting_review") throw new Error("\u5F53\u524D\u4E0D\u5728\u8BD5\u542C\u6B65\u9AA4");
  const manifest = job.output?.manifest;
  if (!manifest) throw new Error("\u6CA1\u6709\u5207\u7247\u6E05\u5355");
  const character = String(job.input.character);
  const batchDir = String(job.input.batchDir);
  const trainRaw = path7.join(voiceDir(character), "train_raw");
  fs5.mkdirSync(trainRaw, { recursive: true });
  const passed = new Map(manifest.passed.map((clip) => [clip.name, clip]));
  const rejected = new Map(manifest.rejectedPitch.map((clip) => [clip.name, clip]));
  const selected = [];
  for (const name2 of body.keep ?? []) {
    const clip = passed.get(safeName(name2));
    if (!clip) throw new Error(`\u4E3B\u5217\u8868\u6CA1\u6709 ${name2}`);
    selected.push({ clip, bucket: "passed" });
  }
  for (const name2 of body.restore ?? []) {
    const clip = rejected.get(safeName(name2));
    if (!clip) throw new Error(`\u97F3\u9AD8\u4E0D\u7B26\u5217\u8868\u6CA1\u6709 ${name2}`);
    selected.push({ clip, bucket: "rejected_pitch" });
  }
  const copied = [];
  for (const item of selected) {
    copied.push(copyClip(batchDir, item.bucket, item.clip.name, trainRaw).dest);
  }
  const refPath = path7.join(voiceDir(character), "ref.wav");
  const hadRef = fs5.existsSync(refPath) && fs5.statSync(refPath).size > 0;
  if (body.ref) {
    const match = selected.find((item) => item.clip.name === body.ref);
    if (!match) throw new Error("\u53C2\u8003\u97F3\u5FC5\u987B\u662F\u8FD9\u6B21\u7559\u4E0B\u7684\u7247\u6BB5");
    const src = path7.join(batchDir, "slices", match.bucket, safeName(body.ref));
    fs5.copyFileSync(src, refPath);
  } else if (!hadRef) {
    const auto = pickAuto(copied);
    if (!auto) throw new Error("\u7559\u4E0B\u7684\u65B0\u7247\u6BB5\u5C11\u4E8E 6 \u6761\uFF0C\u8BF7\u6307\u5B9A\u4E00\u6761\u53C2\u8003\u97F3");
    fs5.copyFileSync(auto, refPath);
  }
  const existingWavs = fs5.readdirSync(trainRaw).filter((name2) => name2.toLowerCase().endsWith(".wav"));
  if (!existingWavs.length) throw new Error("\u6CA1\u6709\u53EF\u8BAD\u7EC3\u7684\u5E72\u58F0");
  const seconds = (manifest.existingSec || 0) + selected.reduce((sum, item) => sum + item.clip.seconds, 0);
  await updateJob(id, (current2) => ({
    ...current2,
    status: "queued",
    phase: "train",
    waitReason: void 0,
    output: {
      ...current2.output ?? {},
      added: selected.map((item) => item.clip.name),
      trainSeconds: seconds,
      short: seconds < 300
    }
  }));
  return { seconds, short: seconds < 300, count: existingWavs.length };
}

// ../core/src/runners.ts
import fs7 from "fs";
import path9 from "path";

// ../core/src/comfy.ts
import fs6 from "fs";
import path8 from "path";
var COMFY = "http://127.0.0.1:8188";
async function comfyPrompt(prompt, signal) {
  const res = await fetch(`${COMFY}/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, client_id: "local-ai-workstation" }),
    signal
  });
  const body = await res.json();
  if (!res.ok || !body.prompt_id) {
    throw new Error(`ComfyUI \u62D2\u7EDD\u4E86\u5DE5\u4F5C\u6D41: ${JSON.stringify(body.error ?? body.node_errors ?? body)}`);
  }
  return body.prompt_id;
}
async function comfyInterrupt() {
  await fetch(`${COMFY}/interrupt`, { method: "POST" }).catch(() => void 0);
}
async function comfyWait(promptId, signal) {
  const started = Date.now();
  while (Date.now() - started < 60 * 60 * 1e3) {
    if (signal.aborted) {
      await comfyInterrupt();
      throw new DOMException("Aborted", "AbortError");
    }
    const res = await fetch(`${COMFY}/history/${promptId}`, { signal });
    const data = await res.json();
    const item = data[promptId];
    if (item?.status?.status_str === "error") {
      throw new Error(`ComfyUI \u6267\u884C\u5931\u8D25: ${JSON.stringify(item.status.messages ?? item.status)}`);
    }
    if (item?.status?.status_str === "success" || item?.outputs && Object.keys(item.outputs).length > 0 && item.status?.status_str !== "error") {
      if (item.status?.status_str === "success" || hasFiles(item.outputs)) return item.outputs ?? {};
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("ComfyUI \u7B49\u5F85\u7ED3\u679C\u8D85\u65F6");
}
function hasFiles(outputs) {
  return collectOutputs(outputs ?? {}).length > 0;
}
async function comfyDownload(file, dest) {
  const params = new URLSearchParams({
    filename: file.filename,
    subfolder: file.subfolder ?? "",
    type: file.type ?? "output"
  });
  const res = await fetch(`${COMFY}/view?${params}`);
  if (!res.ok) throw new Error(`\u4E0B\u8F7D ComfyUI \u6587\u4EF6\u5931\u8D25: ${file.filename}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs6.mkdirSync(path8.dirname(dest), { recursive: true });
  fs6.writeFileSync(dest, buf);
}
async function comfyUploadImage(filePath, signal) {
  const bytes = fs6.readFileSync(filePath);
  const body = new FormData();
  body.append("image", new Blob([new Uint8Array(bytes)]), path8.basename(filePath));
  body.append("overwrite", "true");
  const res = await fetch(`${COMFY}/upload/image`, { method: "POST", body, signal });
  const data = await res.json();
  if (!res.ok || !data.name) throw new Error("\u4E0A\u4F20\u56FE\u7247\u5230 ComfyUI \u5931\u8D25");
  return data.name;
}
function imagePrompt(input) {
  return {
    "53": {
      class_type: "CheckpointLoaderSimple",
      inputs: { ckpt_name: "anima-base-v1.0.safetensors" }
    },
    "45": {
      class_type: "CLIPLoader",
      inputs: { clip_name: "qwen_3_06b_base.safetensors", type: "pixeldit", device: "default" }
    },
    "15": {
      class_type: "VAELoader",
      inputs: { vae_name: "qwen_image_vae.safetensors" }
    },
    "28": {
      class_type: "EmptyLatentImage",
      inputs: { width: input.width, height: input.height, batch_size: 1 }
    },
    "11": {
      class_type: "CLIPTextEncode",
      inputs: { text: input.positive, clip: ["45", 0] }
    },
    "12": {
      class_type: "CLIPTextEncode",
      inputs: { text: input.negative, clip: ["45", 0] }
    },
    "19": {
      class_type: "KSampler",
      inputs: {
        model: ["53", 0],
        positive: ["11", 0],
        negative: ["12", 0],
        latent_image: ["28", 0],
        seed: input.seed,
        steps: 30,
        cfg: 5,
        sampler_name: "er_sde",
        scheduler: "simple",
        denoise: 1
      }
    },
    "8": {
      class_type: "VAEDecode",
      inputs: { samples: ["19", 0], vae: ["15", 0] }
    },
    "9": {
      class_type: "SaveImage",
      inputs: { images: ["8", 0], filename_prefix: "workstation/image" }
    }
  };
}
function modelPrompt(input) {
  return {
    "1": {
      class_type: "LoadImage",
      inputs: { image: input.imageName, upload: "image" }
    },
    "3": {
      class_type: "TripoSGLocalRun",
      inputs: {
        image: ["1", 0],
        seed: input.seed,
        steps: 50,
        guidance_scale: 7,
        faces: input.faces
      }
    },
    "5": {
      class_type: "SaveGLB",
      inputs: { mesh: ["3", 0], filename_prefix: "3d/workstation" }
    }
  };
}
function collectOutputs(outputs) {
  const files = [];
  for (const node of Object.values(outputs ?? {})) {
    for (const value of Object.values(node)) {
      if (!Array.isArray(value)) continue;
      for (const item of value) {
        if (item && typeof item === "object" && "filename" in item) {
          files.push(item);
        }
      }
    }
  }
  return files;
}

// ../core/src/runners.ts
init_paths();
init_store();
function num(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}
async function throwIfAborted(signal) {
  if (signal.aborted) throw new Cancelled();
}
async function runImage(job, signal) {
  await ensureService("comfyui");
  await throwIfAborted(signal);
  const seed = job.input.seed == null || job.input.seed === "" ? randomSeed() : num(job.input.seed, randomSeed());
  const width = num(job.input.width, 896);
  const height = num(job.input.height, 1152);
  appendLog(job.id, `\u6587\u751F\u56FE seed=${seed} ${width}x${height}`);
  const promptId = await comfyPrompt(
    imagePrompt({
      positive: String(job.input.positive ?? ""),
      negative: String(job.input.negative ?? ""),
      seed,
      width,
      height
    }),
    signal
  );
  const outputs = await comfyWait(promptId, signal);
  const files = collectOutputs(outputs);
  if (!files.length) throw new Error("ComfyUI \u6CA1\u6709\u8FD4\u56DE\u56FE\u7247");
  const saved = [];
  const dir = path9.join(jobWorkDir(job.id), "output");
  for (const [index, file] of files.entries()) {
    const ext = path9.extname(file.filename) || ".png";
    const name2 = `image-${index}${ext}`;
    await comfyDownload(file, path9.join(dir, name2));
    saved.push(name2);
  }
  await updateJob(job.id, (current2) => ({
    ...current2,
    status: "succeeded",
    output: { files: saved, seed, width, height }
  }));
}
async function runModel(job, signal) {
  await ensureService("comfyui");
  await throwIfAborted(signal);
  const source = String(job.input.imagePath ?? "");
  if (!fs7.existsSync(source)) throw new Error("\u627E\u4E0D\u5230\u8F93\u5165\u56FE\u7247");
  const seed = job.input.seed == null || job.input.seed === "" ? randomSeed() : num(job.input.seed, randomSeed());
  const faces = num(job.input.faces, 16e3);
  appendLog(job.id, `\u5EFA\u6A21 seed=${seed} faces=${faces}`);
  const uploaded = await comfyUploadImage(source, signal);
  const promptId = await comfyPrompt(modelPrompt({ imageName: uploaded, seed, faces }), signal);
  const outputs = await comfyWait(promptId, signal);
  const files = collectOutputs(outputs).filter((file) => file.filename.toLowerCase().endsWith(".glb"));
  const picked = files[0] ?? collectOutputs(outputs)[0];
  if (!picked) throw new Error("ComfyUI \u6CA1\u6709\u8FD4\u56DE GLB");
  const dest = path9.join(jobWorkDir(job.id), "output", "model.glb");
  await comfyDownload(picked, dest);
  if (!fs7.existsSync(dest)) throw new Error("GLB \u4E0B\u8F7D\u5931\u8D25");
  await updateJob(job.id, (current2) => ({
    ...current2,
    status: "succeeded",
    output: { files: ["model.glb"], seed, faces }
  }));
}
async function runTts(job, signal) {
  const character = String(job.input.character ?? "");
  const lang = job.input.lang === "JA" ? "JA" : "ZH";
  const text = String(job.input.text ?? "").trim();
  const ref = path9.join(voiceDir(character), "ref.wav");
  if (!text) throw new Error("\u6587\u7A3F\u662F\u7A7A\u7684");
  if (!fs7.existsSync(ref)) throw new Error(`\u627E\u4E0D\u5230\u53C2\u8003\u97F3 ${ref}`);
  await ensureService("indextts-worker", { lang });
  await throwIfAborted(signal);
  const outDir = path9.join(jobWorkDir(job.id), "output");
  fs7.mkdirSync(outDir, { recursive: true });
  const out = path9.join(outDir, "speech.wav");
  appendLog(job.id, `\u5FF5\u7A3F ${character} ${lang}`);
  const res = await fetch("http://127.0.0.1:7861/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ref, text, out, lang }),
    signal
  });
  const body = await res.text();
  appendLog(job.id, body);
  if (!res.ok) throw new Error(body || "IndexTTS \u5408\u6210\u5931\u8D25");
  if (!fs7.existsSync(out)) throw new Error("\u6CA1\u6709\u751F\u6210 wav");
  await updateJob(job.id, (current2) => ({
    ...current2,
    status: "succeeded",
    output: { files: ["speech.wav"], character, lang }
  }));
}
async function runCharacterPrepare(job, signal) {
  await ensureExclusive();
  await throwIfAborted(signal);
  const character = String(job.input.character);
  const batchDir = String(job.input.batchDir);
  const sources = job.input.sources;
  const rawDir = path9.join(batchDir, "raw");
  const vocalDir = path9.join(batchDir, "vocals");
  const insDir = path9.join(batchDir, "instrumental");
  for (const dir of [rawDir, vocalDir, insDir, path9.join(batchDir, "slices", "passed"), path9.join(batchDir, "slices", "rejected_pitch")]) {
    fs7.mkdirSync(dir, { recursive: true });
  }
  appendLog(job.id, `\u62BD\u97F3\u8F68 ${sources.length} \u4E2A\u6587\u4EF6`);
  for (const [index, source] of sources.entries()) {
    await throwIfAborted(signal);
    const base2 = `${String(index + 1).padStart(2, "0")}_${path9.parse(source).name}.wav`;
    const dest = path9.join(rawDir, base2);
    await runLogged(
      job.id,
      ffmpegExe(),
      ["-y", "-i", source, "-vn", "-ac", "1", "-ar", "44100", dest],
      { env: childEnvFor("uvr") },
      signal
    );
  }
  const model = String(job.input.uvr ?? "HP5_only_main_vocal");
  appendLog(job.id, `UVR ${model}`);
  await runLogged(
    job.id,
    PATHS.gptsovitsPython,
    [
      path9.join(PATHS.pythonDir, "uvr_separate.py"),
      "--input-dir",
      rawDir,
      "--vocal-dir",
      vocalDir,
      "--ins-dir",
      insDir,
      "--model",
      model,
      "--root",
      localAiRoot()
    ],
    { cwd: path9.join(PATHS.gptsovits, "tools", "uvr5"), env: childEnvFor("uvr") },
    signal
  );
  const manifestPath = path9.join(batchDir, "manifest.json");
  const build = readBuild(character);
  const f0Lo = job.input.f0Lo == null || job.input.f0Lo === "" ? "" : String(job.input.f0Lo);
  const f0Hi = job.input.f0Hi == null || job.input.f0Hi === "" ? "" : String(job.input.f0Hi);
  appendLog(job.id, `\u5207\u7247 f0=${f0Lo || "\u4E0D\u8FC7\u6EE4"}-${f0Hi || "\u4E0D\u8FC7\u6EE4"}`);
  await runLogged(
    job.id,
    PATHS.rvcPython,
    [
      path9.join(PATHS.pythonDir, "slice_vocals.py"),
      "--vocal-dir",
      vocalDir,
      "--out-dir",
      path9.join(batchDir, "slices"),
      "--manifest",
      manifestPath,
      "--train-raw",
      path9.join(voiceDir(character), "train_raw"),
      "--f0-lo",
      f0Lo,
      "--f0-hi",
      f0Hi,
      "--prefix",
      character
    ],
    { cwd: PATHS.rvc, env: childEnvFor("rvc") },
    signal
  );
  const manifest = JSON.parse(fs7.readFileSync(manifestPath, "utf8"));
  appendLog(
    job.id,
    `\u5207\u7247\u5B8C\u6210 \u901A\u8FC7 ${manifest.passed.length}\uFF0C\u97F3\u9AD8\u4E0D\u7B26 ${manifest.rejectedPitch.length}\uFF0C\u5DF2\u6709\u5E72\u58F0 ${manifest.existingSec.toFixed(1)} \u79D2`
  );
  void build;
  await updateJob(job.id, (current2) => ({
    ...current2,
    status: "awaiting_review",
    phase: "review",
    output: { manifest }
  }));
}
async function runCharacterTrain(job, signal) {
  await ensureExclusive();
  await throwIfAborted(signal);
  const character = String(job.input.character);
  const dataset = path9.join(voiceDir(character), "train_raw");
  appendLog(job.id, `\u5F00\u59CB\u8BAD\u7EC3 ${character}`);
  await runLogged(
    job.id,
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      path9.join(PATHS.pythonDir, "train_character.ps1"),
      "-Name",
      character,
      "-Dataset",
      dataset,
      "-LocalRoot",
      localAiRoot()
    ],
    { cwd: PATHS.rvc, env: childEnvFor("rvc") },
    signal
  );
  const weight = path9.join(PATHS.rvcWeights, `${character}.pth`);
  const index = path9.join(PATHS.rvcIndexes, `${character}.index`);
  if (!fs7.existsSync(weight)) throw new Error("\u8BAD\u7EC3\u7ED3\u675F\u4F46\u6CA1\u6709\u627E\u5230 pth");
  await updateJob(job.id, (current2) => ({
    ...current2,
    status: "succeeded",
    phase: "train",
    output: {
      ...current2.output ?? {},
      weight,
      index: fs7.existsSync(index) ? index : null
    }
  }));
}

// ../core/src/queue.ts
init_store();
var controllers = /* @__PURE__ */ new Map();
var timer = null;
var ticking = false;
var activeId = null;
function bootState() {
  const g = globalThis;
  return g;
}
function boot() {
  const state = bootState();
  if (state.__wsBooted) return;
  state.__wsBooted = true;
  ensureCharacterDefaults();
  for (const job of listJobs()) {
    if (job.status === "running") {
      appendLog(job.id, "\u5DE5\u4F5C\u7AD9\u8FDB\u7A0B\u91CD\u542F\uFF0C\u4F5C\u4E1A\u5DF2\u4E2D\u65AD");
      void updateJob(job.id, (current2) => ({
        ...current2,
        status: "failed",
        error: "\u5DE5\u4F5C\u7AD9\u8FDB\u7A0B\u91CD\u542F\uFF0C\u4F5C\u4E1A\u5DF2\u4E2D\u65AD"
      }));
    }
  }
  timer = setInterval(() => {
    void tick();
  }, 1500);
  void tick();
}
async function tick() {
  if (ticking || activeId) return;
  ticking = true;
  try {
    if (activeId || listJobs().some((job) => job.status === "running")) return;
    const next = listJobs().filter((job) => job.status === "queued").sort((a, b) => a.createdAt < b.createdAt ? -1 : 1)[0];
    if (!next) {
      await releaseIdle();
      return;
    }
    activeId = next.id;
    void startJob(next);
  } finally {
    ticking = false;
  }
}
async function startJob(job) {
  const blocker = await gpuBlocker(needOf(job));
  if (blocker) {
    await updateJob(job.id, (current2) => ({
      ...current2,
      status: "queued",
      waitReason: blocker
    }));
    activeId = null;
    return;
  }
  const controller = new AbortController();
  controllers.set(job.id, controller);
  await updateJob(job.id, (current2) => ({
    ...current2,
    status: "running",
    waitReason: void 0,
    error: void 0
  }));
  try {
    if (job.type === "image") await runImage(job, controller.signal);
    else if (job.type === "model") await runModel(job, controller.signal);
    else if (job.type === "tts") await runTts(job, controller.signal);
    else if (job.phase === "train") await runCharacterTrain(job, controller.signal);
    else await runCharacterPrepare(job, controller.signal);
  } catch (err) {
    const cancelled = err instanceof Cancelled || controller.signal.aborted;
    const message = err instanceof Error ? err.message : String(err);
    appendLog(job.id, cancelled ? "\u5DF2\u53D6\u6D88" : message);
    await updateJob(job.id, (current2) => ({
      ...current2,
      status: cancelled ? "cancelled" : "failed",
      error: cancelled ? void 0 : message
    }));
  } finally {
    controllers.delete(job.id);
    activeId = null;
    void tick();
  }
}
function needOf(job) {
  if (job.type === "image" || job.type === "model") return "comfyui";
  if (job.type === "tts") return "indextts-worker";
  return "subprocess";
}
async function cancelJob(id) {
  boot();
  const job = readJob(id);
  if (!job) throw new Error("\u4F5C\u4E1A\u4E0D\u5B58\u5728");
  if (job.status === "queued" || job.status === "awaiting_review") {
    await updateJob(id, (current2) => ({ ...current2, status: "cancelled", waitReason: void 0 }));
    return;
  }
  if (job.status !== "running") throw new Error("\u8FD9\u4E2A\u4F5C\u4E1A\u4E0D\u80FD\u53D6\u6D88");
  controllers.get(id)?.abort();
}
function queueReady() {
  boot();
}

// ../core/src/create-job.ts
init_paths();
init_store();
function clean(text) {
  return text.replace(/\0/g, "").trim();
}
async function createJob(request) {
  boot();
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("multipart/form-data")) return createFromForm(await request.formData());
  const body = await request.json();
  const kind = String(body.type ?? "");
  if (kind === "image") return createImage(body);
  if (kind === "tts") return createTts(body);
  if (kind === "character") {
    const listed = Array.isArray(body.sources) ? body.sources : Array.isArray(body.paths) ? body.paths : [];
    return createCharacter(body, listed.map((item) => String(item)));
  }
  throw new Error("\u672A\u77E5\u4F5C\u4E1A\u7C7B\u578B");
}
async function createFromForm(form) {
  const kind = String(form.get("type") ?? "");
  if (kind === "model") return createModel(form);
  if (kind === "character") {
    const files = form.getAll("files").filter((item) => item instanceof File && item.size > 0);
    const saved = [];
    const id = newJobId();
    const inputDir = path10.join(jobWorkDir(id), "input");
    fs8.mkdirSync(inputDir, { recursive: true });
    for (const file of files) {
      const name2 = path10.basename(file.name).replace(/[\\/:*?"<>|]/g, "_");
      const dest = path10.join(inputDir, name2);
      fs8.writeFileSync(dest, Buffer.from(await file.arrayBuffer()));
      saved.push(dest);
    }
    const paths = String(form.get("paths") ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    return createCharacter(
      {
        character: form.get("character"),
        uvr: form.get("uvr"),
        f0Lo: form.get("f0Lo"),
        f0Hi: form.get("f0Hi")
      },
      [...saved, ...paths],
      id
    );
  }
  throw new Error("\u672A\u77E5\u4E0A\u4F20\u4F5C\u4E1A");
}
function createImage(body) {
  const positive = clean(String(body.positive ?? ""));
  if (!positive) throw new Error("\u8BF7\u586B\u5199\u6B63\u5411\u63D0\u793A\u8BCD");
  const width = Number(body.width ?? 896);
  const height = Number(body.height ?? 1152);
  if (width < 256 || width > 2048 || height < 256 || height > 2048) throw new Error("\u5BBD\u9AD8\u9700\u5728 256 \u5230 2048 \u4E4B\u95F4");
  const job = base("image", positive.slice(0, 32) || "\u6587\u751F\u56FE", {
    positive,
    negative: clean(String(body.negative ?? "")),
    seed: body.seed === "" || body.seed == null ? "" : Number(body.seed),
    width,
    height
  });
  writeJob(job);
  return job;
}
async function createModel(form) {
  const file = form.get("image");
  if (!(file instanceof File) || file.size <= 0) throw new Error("\u8BF7\u4E0A\u4F20\u56FE\u7247");
  const id = newJobId();
  const inputDir = path10.join(jobWorkDir(id), "input");
  fs8.mkdirSync(inputDir, { recursive: true });
  const name2 = path10.basename(file.name).replace(/[\\/:*?"<>|]/g, "_") || "input.png";
  const dest = path10.join(inputDir, name2);
  fs8.writeFileSync(dest, Buffer.from(await file.arrayBuffer()));
  const faces = Number(form.get("faces") ?? 16e3);
  if (faces < 500 || faces > 2e4) throw new Error("\u9762\u6570\u9700\u5728 500 \u5230 20000 \u4E4B\u95F4");
  const job = base(
    "model",
    "\u5EFA\u6A21",
    {
      imagePath: dest,
      seed: String(form.get("seed") ?? ""),
      faces
    },
    id
  );
  writeJob(job);
  return job;
}
function createTts(body) {
  const character = String(body.character ?? "");
  assertCharacterName(character);
  const text = clean(String(body.text ?? ""));
  if (!text) throw new Error("\u8BF7\u586B\u5199\u6587\u7A3F");
  const ref = path10.join(voiceDir(character), "ref.wav");
  if (!fs8.existsSync(ref)) throw new Error("\u8FD9\u4E2A\u89D2\u8272\u8FD8\u6CA1\u6709 ref.wav");
  const lang = body.lang === "JA" ? "JA" : "ZH";
  const job = base("tts", `\u5FF5\u7A3F ${character}`, { character, text, lang });
  writeJob(job);
  return job;
}
function createCharacter(body, sources, presetId) {
  const character = String(body.character ?? "").trim();
  assertCharacterName(character);
  const existing = sources.filter((item) => {
    if (!fs8.existsSync(item) || !fs8.statSync(item).isFile()) throw new Error(`\u627E\u4E0D\u5230\u6587\u4EF6: ${item}`);
    return true;
  });
  if (!existing.length) throw new Error("\u8BF7\u63D0\u4F9B\u81F3\u5C11\u4E00\u6BB5\u89C6\u9891\u6216\u97F3\u9891");
  const uvr = body.uvr === "HP2_all_vocals" ? "HP2_all_vocals" : "HP5_only_main_vocal";
  const f0Lo = body.f0Lo === "" || body.f0Lo == null ? null : Number(body.f0Lo);
  const f0Hi = body.f0Hi === "" || body.f0Hi == null ? null : Number(body.f0Hi);
  if (f0Lo == null !== (f0Hi == null) || f0Lo != null && !Number.isFinite(f0Lo) || f0Hi != null && !Number.isFinite(f0Hi)) {
    throw new Error("\u97F3\u9AD8\u4E0A\u4E0B\u9650\u9700\u8981\u540C\u65F6\u586B\u5199\uFF0C\u6216\u540C\u65F6\u7559\u7A7A");
  }
  const id = presetId ?? newJobId();
  const batchDir = path10.join(voiceDir(character), "_work", id);
  ensureCharacterDir(character, { f0Lo, f0Hi, lang: "ZH" });
  fs8.mkdirSync(batchDir, { recursive: true });
  const job = base("character", `\u6784\u5EFA ${character}`, { character, uvr, f0Lo, f0Hi, batchDir, sources: existing }, id);
  job.phase = "prepare";
  writeJob(job);
  return job;
}
function base(type, title, input, id = newJobId()) {
  fs8.mkdirSync(jobWorkDir(id), { recursive: true });
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return { id, type, title, status: "queued", createdAt: now, updatedAt: now, input };
}

// src/host/actions.ts
init_store();
function isServiceId(id) {
  return SERVICES.some((item) => item.id === id);
}
async function runServiceAction(id, action) {
  if (!isServiceId(id)) {
    return { status: 404, body: { ok: false, error: `\u672A\u77E5\u670D\u52A1 ${id}` } };
  }
  try {
    if (action === "stop") {
      await stopService(id);
      return { status: 200, body: { ok: true, services: await serviceViews() } };
    }
    if (action === "open") {
      const url = await openService(id);
      return { status: 200, body: { ok: true, url, services: await serviceViews() } };
    }
    await startService(id);
    return { status: 200, body: { ok: true, services: await serviceViews() } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
var JSON_JOB_TYPES = /* @__PURE__ */ new Set(["image", "tts", "character"]);
async function submitJob(body) {
  const kind = String(body.type ?? "");
  if (kind === "model") {
    return { status: 400, body: { ok: false, error: "\u5EFA\u6A21\u4F5C\u4E1A\u9700\u8981\u4E0A\u4F20\u56FE\u7247\uFF0C\u8FD9\u4E00\u7248\u8DEF\u7531\u53EA\u63A5\u53D7 JSON" } };
  }
  if (!JSON_JOB_TYPES.has(kind)) {
    return { status: 400, body: { ok: false, error: "\u672A\u77E5\u4F5C\u4E1A\u7C7B\u578B" } };
  }
  try {
    const job = await createJob(
      new Request("http://127.0.0.1/jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      })
    );
    return { status: 200, body: { ok: true, job } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
async function cancelJobAction(id) {
  if (!readJob(id)) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  try {
    await cancelJob(id);
    return { status: 200, body: { ok: true } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
async function continueJobAction(id, body) {
  if (!readJob(id)) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  try {
    queueReady();
    const result = await continueCharacter(id, body);
    return { status: 200, body: { ok: true, ...result } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
function jobStatus(id) {
  const job = readJob(id);
  if (!job) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  return { status: 200, body: { ok: true, job, log: readLogTail(id, 40) } };
}

// src/host/tools.ts
var SERVICE_ACTIONS = /* @__PURE__ */ new Set(["list", "start", "stop", "open"]);
var JOB_ACTIONS = /* @__PURE__ */ new Set(["start", "status", "cancel", "log", "continue"]);
function textResult(value) {
  return [{ type: "text", text: JSON.stringify(value, null, 2) }];
}
function reject(error) {
  return { ok: false, error };
}
function wsServiceTool() {
  return {
    name: "ws_service",
    description: "\u7BA1\u7406\u672C\u673A GPU \u670D\u52A1\uFF08ComfyUI\u3001IndexTTS\u3001RVC\u3001UVR5\u3001GPT-SoVITS\uFF09\u3002action=list \u5217\u51FA\u7AEF\u53E3\u4E0E\u662F\u5426\u5728\u542C\uFF1Bstart \u542F\u52A8\uFF1Bstop \u505C\u6B62\uFF08\u542B\u4E0D\u662F\u672C\u63D2\u4EF6\u542F\u52A8\u7684\u8FDB\u7A0B\uFF09\uFF1Bopen \u542F\u52A8\u5E76\u9489\u4F4F GPU\uFF0C\u8FD4\u56DE\u9875\u9762\u5730\u5740\u3002\u663E\u5361\u88AB\u5360\u65F6\u8FD4\u56DE code=gpu_busy \u4E0E blocker\uFF0C\u5148 stop \u90A3\u4E2A\u670D\u52A1\u518D\u91CD\u8BD5\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["list", "start", "stop", "open"],
          description: "list \u4E0D\u9700\u8981 id\uFF1B\u5176\u4F59\u52A8\u4F5C\u9700\u8981 id"
        },
        id: {
          type: "string",
          description: "comfyui | indextts | indextts-worker | rvc | uvr | gptsovits"
        }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = args?.action ?? "";
      if (!SERVICE_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F list\u3001start\u3001stop \u6216 open");
      if (action === "list") return { ok: true, services: await serviceViews() };
      if (!args.id) return reject("start / stop / open \u9700\u8981 id");
      const result = await runServiceAction(args.id, action);
      return result.body;
    }
  };
}
function wsJobTool() {
  return {
    name: "ws_job",
    description: "\u63D0\u4EA4\u6216\u67E5\u770B\u901A\u7528\u4F5C\u4E1A\uFF08\u6587\u751F\u56FE image\u3001\u5FF5\u7A3F tts\u3001\u89D2\u8272\u6784\u5EFA character\uFF09\u3002action=start \u63D0\u4EA4\u5E76\u8FDB\u5165\u961F\u5217\uFF1Bstatus \u770B\u72B6\u6001\uFF1Blog \u770B\u65E5\u5FD7\u5C3E\u90E8\uFF1Bcancel \u53D6\u6D88\u6392\u961F\u6216\u6B63\u5728\u8DD1\u7684\u4F5C\u4E1A\uFF1Bcontinue \u5728\u89D2\u8272\u8BD5\u542C\u540E\u7EE7\u7EED\u8BAD\u7EC3\u3002\u5EFA\u6A21\uFF08model\uFF09\u9700\u8981\u4E0A\u4F20\u56FE\u7247\uFF0C\u8FD9\u4E00\u7248\u5DE5\u5177\u4E0D\u63A5\u53D7\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["start", "status", "cancel", "log", "continue"]
        },
        id: { type: "string", description: "status / log / cancel / continue \u5FC5\u586B" },
        type: { type: "string", enum: ["image", "tts", "character"], description: "start \u5FC5\u586B" },
        positive: { type: "string", description: "\u6587\u751F\u56FE\u6B63\u5411\u63D0\u793A\u8BCD" },
        negative: { type: "string" },
        seed: { description: "\u6570\u5B57\uFF0C\u6216\u7A7A\u5B57\u7B26\u4E32\u8868\u793A\u968F\u673A" },
        width: { type: "number" },
        height: { type: "number" },
        character: { type: "string", description: "\u5FF5\u7A3F\u6216\u89D2\u8272\u6784\u5EFA\u7684\u89D2\u8272\u540D" },
        text: { type: "string", description: "\u5FF5\u7A3F\u6587\u7A3F" },
        lang: { type: "string", enum: ["ZH", "JA"] },
        sources: {
          type: "array",
          items: { type: "string" },
          description: "\u89D2\u8272\u6784\u5EFA\u7684\u672C\u5730\u97F3\u89C6\u9891\u7EDD\u5BF9\u8DEF\u5F84"
        },
        uvr: { type: "string" },
        f0Lo: { type: "number" },
        f0Hi: { type: "number" },
        keep: { type: "array", items: { type: "string" }, description: "continue\uFF1A\u7559\u4E0B\u7684\u7247\u6BB5\u540D" },
        restore: { type: "array", items: { type: "string" }, description: "continue\uFF1A\u4ECE\u97F3\u9AD8\u4E0D\u7B26\u91CC\u635E\u56DE\u7684\u7247\u6BB5\u540D" },
        ref: { type: "string", description: "continue\uFF1A\u53C2\u8003\u97F3\u7247\u6BB5\u540D\uFF0C\u53EF\u7701\u7565" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!JOB_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F start\u3001status\u3001cancel\u3001log \u6216 continue");
      const id = typeof args.id === "string" ? args.id : "";
      if (action === "status" || action === "log") {
        if (!id) return reject(`${action} \u9700\u8981 id`);
        return jobStatus(id).body;
      }
      if (action === "cancel") {
        if (!id) return reject("cancel \u9700\u8981 id");
        return (await cancelJobAction(id)).body;
      }
      if (action === "continue") {
        if (!id) return reject("continue \u9700\u8981 id");
        const result = await continueJobAction(id, {
          keep: Array.isArray(args.keep) ? args.keep.map(String) : [],
          restore: Array.isArray(args.restore) ? args.restore.map(String) : [],
          ref: typeof args.ref === "string" ? args.ref : null
        });
        return result.body;
      }
      const type = String(args.type ?? "");
      if (!type) return reject("start \u9700\u8981 type");
      const body = { type };
      for (const key of ["positive", "negative", "seed", "width", "height", "character", "text", "lang", "sources", "uvr", "f0Lo", "f0Hi"]) {
        if (args[key] !== void 0) body[key] = args[key];
      }
      return (await submitJob(body)).body;
    }
  };
}

// src/host/index.ts
var name = "@local/local-ai-workstation";
var inject = ["webServer", "tools"];
var VERSION = "0.1.0";
var PREFIX = "/dsh-local/ws";
var DEFAULT_ROOT = "D:\\Local_AI";
var LOOPBACK = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
var SERVICE_ACTIONS2 = /* @__PURE__ */ new Set(["start", "stop", "open"]);
function isLoopback(req) {
  const address = req?.socket?.remoteAddress;
  return typeof address === "string" && LOOPBACK.has(address);
}
function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("content-length", Buffer.byteLength(text));
  res.end(text);
}
async function readJson(req) {
  if (req.body != null && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  let text = "";
  if (typeof req.body === "string") text = req.body;
  else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    text = Buffer.concat(chunks).toString("utf8");
  }
  const trimmed = text.trim();
  if (!trimmed) return {};
  return JSON.parse(trimmed);
}
async function route(req, res) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const path11 = url.pathname.slice(PREFIX.length).replace(/\/+$/, "") || "/";
  if (req.method === "GET" && (path11 === "/" || path11 === "/ping")) {
    sendJson(res, 200, {
      ok: true,
      plugin: name,
      version: VERSION,
      node: process.version,
      pid: process.pid,
      root: localAiRoot(),
      now: (/* @__PURE__ */ new Date()).toISOString()
    });
    return;
  }
  if (req.method === "GET" && path11 === "/services") {
    sendJson(res, 200, { ok: true, root: localAiRoot(), services: await serviceViews() });
    return;
  }
  const serviceWrite = /^\/services\/([^/]+)\/(start|stop|open)$/.exec(path11);
  if (req.method === "POST" && serviceWrite && SERVICE_ACTIONS2.has(serviceWrite[2])) {
    const result = await runServiceAction(serviceWrite[1], serviceWrite[2]);
    sendJson(res, result.status, result.body);
    return;
  }
  if (req.method === "GET" && path11 === "/jobs") {
    const limit = Math.min(Number.parseInt(url.searchParams.get("limit") ?? "20", 10) || 20, 100);
    const jobs = listJobs().slice(0, limit);
    sendJson(res, 200, { ok: true, total: jobs.length, jobs });
    return;
  }
  if (req.method === "POST" && path11 === "/jobs") {
    let body;
    try {
      body = await readJson(req);
    } catch {
      sendJson(res, 400, { ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" });
      return;
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      sendJson(res, 400, { ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON \u5BF9\u8C61" });
      return;
    }
    const result = await submitJob(body);
    sendJson(res, result.status, result.body);
    return;
  }
  const jobCancel = /^\/jobs\/([\w-]+)\/cancel$/.exec(path11);
  if (req.method === "POST" && jobCancel) {
    const result = await cancelJobAction(jobCancel[1]);
    sendJson(res, result.status, result.body);
    return;
  }
  const jobContinue = /^\/jobs\/([\w-]+)\/continue$/.exec(path11);
  if (req.method === "POST" && jobContinue) {
    let body = {};
    try {
      body = await readJson(req);
    } catch {
      sendJson(res, 400, { ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" });
      return;
    }
    const record = body && typeof body === "object" && !Array.isArray(body) ? body : {};
    const result = await continueJobAction(jobContinue[1], {
      keep: Array.isArray(record.keep) ? record.keep.map(String) : [],
      restore: Array.isArray(record.restore) ? record.restore.map(String) : [],
      ref: typeof record.ref === "string" ? record.ref : null
    });
    sendJson(res, result.status, result.body);
    return;
  }
  const jobDetail = /^\/jobs\/([\w-]+)$/.exec(path11);
  if (req.method === "GET" && jobDetail) {
    const result = jobStatus(jobDetail[1]);
    sendJson(res, result.status, result.body);
    return;
  }
  sendJson(res, 404, { ok: false, error: "not found", path: path11 });
}
async function handler(req, res) {
  res.on("error", () => {
  });
  if (!isLoopback(req)) {
    sendJson(res, 403, { ok: false, error: "loopback only" });
    return;
  }
  try {
    await route(req, res);
  } catch (error) {
    const failure = failureOf(error);
    sendJson(res, failure.status, failure.body);
  }
}
function apply(ctx, config) {
  configureCore({ root: config?.root ?? DEFAULT_ROOT });
  ctx.effect(
    () => ctx.webServer.register({ kind: "prefix", path: PREFIX, handler }),
    "local-ai-workstation: /dsh-local/ws"
  );
  ctx.tools.register(wsServiceTool());
  ctx.tools.register(wsJobTool());
}
export {
  apply,
  inject,
  name
};
