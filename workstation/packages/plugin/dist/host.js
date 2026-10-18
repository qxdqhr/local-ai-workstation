var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};

// packages/core/src/config.ts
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
  "packages/core/src/config.ts"() {
    "use strict";
    override = {};
    DEFAULT_FFMPEG_DIR = "C:\\Users\\95166\\AppData\\Local\\ffmpeg\\ffmpeg-9.0.2-essentials_build\\bin";
  }
});

// packages/core/src/paths.ts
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
var cachedKey, cached, PATHS;
var init_paths = __esm({
  "packages/core/src/paths.ts"() {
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

// packages/core/src/store.ts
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
function logPath(id) {
  return path3.join(PATHS.workJobs, id, "log.txt");
}
function readLogTail(id, maxLines = 120) {
  const file = logPath(id);
  if (!fs.existsSync(file)) return "";
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);
  return lines.slice(-maxLines).join("\n");
}
var jobsDir, chain;
var init_store = __esm({
  "packages/core/src/store.ts"() {
    init_paths();
    jobsDir = PATHS.jobsDir;
    chain = Promise.resolve();
  }
});

// packages/core/src/index.ts
init_config();
init_paths();

// packages/plugin/src/host/index.ts
init_store();

// packages/core/src/services.ts
init_paths();

// packages/core/src/proc.ts
import { spawn, execFile, execFileSync } from "child_process";
import net from "net";
init_store();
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

// packages/core/src/services.ts
var SERVICES = [
  { id: "comfyui", label: "ComfyUI", port: 8188, url: "http://127.0.0.1:8188", gpu: true },
  { id: "indextts", label: "IndexTTS \u9875\u9762", port: 7860, url: "http://127.0.0.1:7860", gpu: true },
  { id: "indextts-worker", label: "IndexTTS \u5FF5\u7A3F", port: 7861, url: null, gpu: true },
  { id: "rvc", label: "RVC", port: 7865, url: "http://127.0.0.1:7865", gpu: true },
  { id: "uvr", label: "UVR5", port: 9873, url: "http://127.0.0.1:9873", gpu: true },
  { id: "gptsovits", label: "GPT-SoVITS", port: 9874, url: "http://127.0.0.1:9874", gpu: true }
];
var procs = /* @__PURE__ */ new Map();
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

// packages/plugin/src/host/index.ts
var name = "@local/local-ai-workstation";
var inject = ["webServer"];
var VERSION = "0.1.0";
var PREFIX = "/dsh-local/ws";
var DEFAULT_ROOT = "D:\\Local_AI";
var LOOPBACK = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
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
async function route(req, res) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const path4 = url.pathname.slice(PREFIX.length).replace(/\/+$/, "") || "/";
  if (req.method === "GET" && (path4 === "/" || path4 === "/ping")) {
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
  if (req.method === "GET" && path4 === "/services") {
    sendJson(res, 200, { ok: true, root: localAiRoot(), services: await serviceViews() });
    return;
  }
  if (req.method === "GET" && path4 === "/jobs") {
    const limit = Math.min(Number.parseInt(url.searchParams.get("limit") ?? "20", 10) || 20, 100);
    const jobs = listJobs().slice(0, limit);
    sendJson(res, 200, { ok: true, total: jobs.length, jobs });
    return;
  }
  const jobDetail = /^\/jobs\/([\w-]+)$/.exec(path4);
  if (req.method === "GET" && jobDetail) {
    const job = readJob(jobDetail[1]);
    if (!job) {
      sendJson(res, 404, { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id: jobDetail[1] });
      return;
    }
    sendJson(res, 200, { ok: true, job, log: readLogTail(jobDetail[1], 40) });
    return;
  }
  sendJson(res, 404, { ok: false, error: "not found", path: path4 });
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
    sendJson(res, 500, {
      ok: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
}
function apply(ctx, config) {
  configureCore({ root: config?.root ?? DEFAULT_ROOT });
  ctx.effect(
    () => ctx.webServer.register({ kind: "prefix", path: PREFIX, handler }),
    "local-ai-workstation: /dsh-local/ws"
  );
}
export {
  apply,
  inject,
  name
};
