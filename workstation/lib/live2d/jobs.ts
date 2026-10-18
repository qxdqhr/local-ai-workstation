import fs from "node:fs";
import path from "node:path";
import { runGenerate } from "./generate.ts";
import { projectDir } from "./paths.ts";
import { readProject, setExport } from "./project.ts";
import { packPsd } from "./python.ts";
import { describeOutput, findPsd2Live, modelExportArgs, runPsd2Live } from "./psd2live.ts";

export type Live2dAction = "generate" | "export";
export type Live2dJobStatus = "running" | "succeeded" | "failed" | "cancelled";

export interface Live2dJobEvent {
  at: string;
  message: string;
}

export interface Live2dJob {
  id: string;
  project: string;
  action: Live2dAction;
  status: Live2dJobStatus;
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  error?: string;
  events: Live2dJobEvent[];
  progress: { done: number; total: number };
}

interface Registry {
  jobs: Map<string, Live2dJob>;
  controllers: Map<string, AbortController>;
}

function registry(): Registry {
  const g = globalThis as unknown as { __live2dJobs?: Registry };
  if (!g.__live2dJobs) g.__live2dJobs = { jobs: new Map(), controllers: new Map() };
  return g.__live2dJobs;
}

function nowIso() {
  return new Date().toISOString();
}

function touch(job: Live2dJob, message: string) {
  job.events.push({ at: nowIso(), message });
  if (job.events.length > 400) job.events.splice(0, job.events.length - 400);
  job.updatedAt = nowIso();
}

export class BusyError extends Error {}

export function getJob(id: string): Live2dJob | null {
  return registry().jobs.get(id) ?? null;
}

export function runningJob(project?: string): Live2dJob | null {
  for (const job of registry().jobs.values()) {
    if (job.status !== "running") continue;
    if (project && job.project !== project) continue;
    return job;
  }
  return null;
}

export function cancelJob(id: string): boolean {
  const reg = registry();
  const job = reg.jobs.get(id);
  if (!job || job.status !== "running") return false;
  reg.controllers.get(id)?.abort();
  job.status = "cancelled";
  job.finishedAt = nowIso();
  touch(job, "已请求取消");
  return true;
}

export function startJob(input: {
  project: string;
  action: Live2dAction;
  only?: string[];
  force?: boolean;
}): Live2dJob {
  const reg = registry();
  const busy = runningJob();
  if (busy) {
    throw new BusyError(`已有 Live2D 作业在跑（${busy.action} · ${busy.project}）。等它结束或先取消。`);
  }
  readProject(input.project);
  const job: Live2dJob = {
    id: `l${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    project: input.project,
    action: input.action,
    status: "running",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    events: [],
    progress: { done: 0, total: 0 },
  };
  reg.jobs.set(job.id, job);
  const controller = new AbortController();
  reg.controllers.set(job.id, controller);
  void runDetached(job, input.only ?? [], Boolean(input.force), controller.signal).catch(() => undefined);
  return job;
}

async function runDetached(job: Live2dJob, only: string[], force: boolean, signal: AbortSignal): Promise<void> {
  try {
    if (job.action === "generate") {
      await runGenerate({
        name: job.project,
        only,
        force,
        signal,
        onProgress: (event) => {
          job.progress = { done: event.done, total: event.total };
          touch(job, event.message);
        },
      });
    } else {
      await runExport(job, signal);
    }
    if (signal.aborted) return;
    job.status = "succeeded";
    job.finishedAt = nowIso();
    touch(job, "完成");
  } catch (err) {
    if (signal.aborted || job.status === "cancelled") return;
    job.status = "failed";
    job.error = err instanceof Error ? err.message : String(err);
    job.finishedAt = nowIso();
    touch(job, job.error);
  }
}

async function runExport(job: Live2dJob, signal: AbortSignal): Promise<void> {
  const { projectView } = await import("./project.ts");
  const view = projectView(job.project);
  if (view.exportBlocker) throw new Error(view.exportBlocker);
  const bin = findPsd2Live();
  if (!bin) {
    throw new Error("还没装 PSD2Live。把便携包解压到 tools/psd2live，里面要有 PSD2Live.exe。");
  }
  touch(job, "正在合成 PSD");
  const psd = await packPsd(job.project, signal);
  const outDir = path.join(projectDir(job.project), "output");
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  touch(job, "正在调用 PSD2Live");
  await runPsd2Live(bin, modelExportArgs(psd, outDir), signal, (line) => touch(job, line));
  const described = describeOutput(outDir);
  setExport(job.project, { at: nowIso(), ...described });
  touch(job, described.note);
}
