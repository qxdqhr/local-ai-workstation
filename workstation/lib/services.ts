import fs from "fs";
import path from "path";
import { PATHS, LOCAL_AI_ROOT } from "./paths";
import {
  baseEnv,
  killPid,
  listeningPid,
  portOpen,
  resolveUserPython,
  spawnService,
  waitForPort,
} from "./proc";
import type { Lang, ServiceId, ServiceView } from "./types";

interface ProcRec {
  pid: number;
  owned: boolean;
  pinned: boolean;
  lang?: Lang;
}

interface ServiceDef {
  id: ServiceId;
  label: string;
  port: number;
  url: string | null;
  gpu: boolean;
}

export const SERVICES: ServiceDef[] = [
  { id: "comfyui", label: "ComfyUI", port: 8188, url: "http://127.0.0.1:8188", gpu: true },
  { id: "indextts", label: "IndexTTS 页面", port: 7860, url: "http://127.0.0.1:7860", gpu: true },
  { id: "indextts-worker", label: "IndexTTS 念稿", port: 7861, url: null, gpu: true },
  { id: "rvc", label: "RVC", port: 7865, url: "http://127.0.0.1:7865", gpu: true },
  { id: "uvr", label: "UVR5", port: 9873, url: "http://127.0.0.1:9873", gpu: true },
  { id: "gptsovits", label: "GPT-SoVITS", port: 9874, url: "http://127.0.0.1:9874", gpu: true },
];

const procs = new Map<ServiceId, ProcRec>();

function defOf(id: ServiceId) {
  const found = SERVICES.find((item) => item.id === id);
  if (!found) throw new Error(`未知服务 ${id}`);
  return found;
}

export async function syncServices() {
  for (const svc of SERVICES) {
    const open = await portOpen(svc.port);
    if (!open) {
      procs.delete(svc.id);
      continue;
    }
    if (!procs.has(svc.id)) {
      const pid = (await listeningPid(svc.port)) ?? 0;
      procs.set(svc.id, { pid, owned: false, pinned: false });
    }
  }
}

export async function serviceViews(): Promise<ServiceView[]> {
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
      pinned: Boolean(rec?.pinned),
    };
  });
}

function ffmpegDir() {
  return fs.existsSync(path.join(PATHS.ffmpegDir, "ffmpeg.exe")) ? PATHS.ffmpegDir : "";
}

function prependPath(env: NodeJS.ProcessEnv, parts: string[]) {
  env.PATH = [...parts.filter(Boolean), env.PATH ?? ""].join(";");
  return env;
}

async function startProcess(id: ServiceId, opts?: { pin?: boolean; lang?: Lang }) {
  const svc = defOf(id);
  if (await portOpen(svc.port)) {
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

  const env = baseEnv();
  const logFile = path.join(PATHS.logsDir, `${id}.log`);
  let child;

  if (id === "comfyui") {
    const python = resolveUserPython();
    child = spawnService(python, ["main.py", "--listen", "127.0.0.1", "--port", "8188", "--disable-auto-launch"], {
      cwd: PATHS.comfy,
      env,
      logFile,
    });
  } else if (id === "indextts") {
    if (!fs.existsSync(PATHS.indexPython)) throw new Error(`找不到 IndexTTS 环境: ${PATHS.indexPython}`);
    const modelDir = path.join(LOCAL_AI_ROOT, "models", "indextts", "IndexTTS-2");
    child = spawnService(
      PATHS.indexPython,
      ["webui.py", "--version", "2", "--model_dir", modelDir, "--host", "127.0.0.1", "--port", "7860", "--fp16"],
      { cwd: PATHS.indexTts, env, logFile },
    );
  } else if (id === "indextts-worker") {
    if (!fs.existsSync(PATHS.indexPython)) throw new Error(`找不到 IndexTTS 环境: ${PATHS.indexPython}`);
    const lang = opts?.lang ?? "ZH";
    child = spawnService(
      PATHS.indexPython,
      [path.join(PATHS.pythonDir, "tts_worker.py"), "--port", "7861", "--lang", lang],
      { cwd: PATHS.indexTts, env, logFile },
    );
  } else if (id === "rvc") {
    ensureRvcFfmpeg();
    const conda = "D:\\anaconda3\\envs\\rvc";
    prependPath(env, [PATHS.rvc, ffmpegDir(), conda, path.join(conda, "Scripts"), path.join(conda, "Library", "bin")]);
    env.is_half = "True";
    child = spawnService(PATHS.rvcPython, ["webui.py", "--pycmd", PATHS.rvcPython, "--port", "7865", "--noautoopen"], {
      cwd: PATHS.rvc,
      env,
      logFile,
    });
  } else if (id === "uvr") {
    const conda = "D:\\anaconda3\\envs\\GPTSoVits";
    prependPath(env, [
      PATHS.gptsovits,
      ffmpegDir(),
      conda,
      path.join(conda, "Library", "bin"),
      path.join(conda, "Scripts"),
    ]);
    child = spawnService(PATHS.gptsovitsPython, ["-s", "tools\\uvr5\\webui.py", "cuda:0", "True", "9873", "False"], {
      cwd: PATHS.gptsovits,
      env,
      logFile,
    });
  } else if (id === "gptsovits") {
    const conda = "D:\\anaconda3\\envs\\GPTSoVits";
    prependPath(env, [PATHS.gptsovits, conda, path.join(conda, "Library", "bin"), path.join(conda, "Scripts")]);
    env.is_half = "True";
    child = spawnService(PATHS.gptsovitsPython, ["webui.py", "zh_CN"], {
      cwd: PATHS.gptsovits,
      env,
      logFile,
    });
  } else {
    throw new Error(`不能启动 ${id}`);
  }

  const pid = child.pid ?? 0;
  procs.set(id, { pid, owned: true, pinned: Boolean(opts?.pin), lang: opts?.lang });
  try {
    await waitForPort(svc.port, svc.label);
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
    const dst = path.join(PATHS.rvc, exe);
    if (!fs.existsSync(dst)) fs.copyFileSync(path.join(bin, exe), dst);
  }
}

export async function stopService(id: ServiceId) {
  await syncServices();
  const rec = procs.get(id);
  const pid = rec?.pid || (await listeningPid(defOf(id).port)) || 0;
  if (pid) await killPid(pid);
  procs.delete(id);
  const start = Date.now();
  while (Date.now() - start < 15000) {
    if (!(await portOpen(defOf(id).port))) return;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}

export async function openService(id: ServiceId) {
  if (id === "indextts-worker") throw new Error("念稿进程没有页面");
  const running = await gpuBlocker(id);
  if (running) throw new Error(running);
  await stopOwnedExcept(id);
  await startProcess(id, { pin: true });
  const url = defOf(id).url;
  if (!url) throw new Error("该服务没有页面");
  return url;
}

export async function startService(id: ServiceId) {
  const running = await gpuBlocker(id);
  if (running) throw new Error(running);
  await stopOwnedExcept(id);
  await startProcess(id, { pin: false });
}

async function stopOwnedExcept(keep?: ServiceId) {
  await syncServices();
  for (const svc of SERVICES) {
    if (svc.id === keep) continue;
    const rec = procs.get(svc.id);
    if (rec?.owned && !rec.pinned) await stopService(svc.id);
  }
}

/** Pinned or external listeners that we must not kill automatically. */
export async function gpuBlocker(need: ServiceId | "subprocess"): Promise<string | null> {
  await syncServices();
  for (const svc of SERVICES) {
    if (need !== "subprocess" && svc.id === need) continue;
    const rec = procs.get(svc.id);
    if (!rec) continue;
    if (rec.pinned) {
      return `${svc.label} 正由「打开原页面」占用 GPU。请先在服务台停止它。`;
    }
    if (!rec.owned) {
      return `${svc.label} 已在运行，但不是工作站启动的。请先在服务台停止它。`;
    }
  }
  return null;
}

export async function ensureService(id: ServiceId, opts?: { lang?: Lang }) {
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

export async function ensureExclusive() {
  const blocker = await gpuBlocker("subprocess");
  if (blocker) throw new Error(blocker);
  await stopOwnedExcept();
}

export async function releaseIdle() {
  const { listJobs } = await import("./store");
  const active = listJobs().some((job) => job.status === "queued" || job.status === "running");
  if (active) return;
  await syncServices();
  for (const svc of SERVICES) {
    const rec = procs.get(svc.id);
    if (rec?.owned && !rec.pinned) await stopService(svc.id);
  }
}

export function ffmpegExe() {
  const known = path.join(PATHS.ffmpegDir, "ffmpeg.exe");
  return fs.existsSync(known) ? known : "ffmpeg";
}

export function childEnvFor(kind: "rvc" | "uvr") {
  const env = baseEnv();
  const conda =
    kind === "rvc" ? "D:\\anaconda3\\envs\\rvc" : "D:\\anaconda3\\envs\\GPTSoVits";
  const head = kind === "rvc" ? PATHS.rvc : PATHS.gptsovits;
  prependPath(env, [head, ffmpegDir(), conda, path.join(conda, "Scripts"), path.join(conda, "Library", "bin")]);
  if (kind === "rvc") {
    env.PYTHONPATH = PATHS.rvc;
    env.is_half = "True";
    env.PIP_CACHE_DIR = path.join(LOCAL_AI_ROOT, "cache", "pip");
  }
  return env;
}
