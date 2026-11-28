/**
 * 试听和导出。同一时间只跑一个，占着 GPU 的合成结束就关掉 api_v2。
 * 台词和说话人都没变的句子直接用已有 wav。
 */

import path from "node:path";
import { cachedWav, findReadyRow, linesDir, loadDub, loadSpeakers, projectView, rememberWav, resolvedRef } from "./disk.ts";
import { releaseDubApi, resetLoadedWeights, synthesizeLine } from "./engine.ts";
import { renderVideo } from "./render.ts";
import { wavFileName } from "./script.ts";
import { blockerOfError, withGpuLease } from "../services.ts";
import type { DubJob, DubMode, DubRow } from "./types.ts";

interface Registry {
  jobs: Map<string, DubJob>;
  running: boolean;
}

function registry(): Registry {
  const g = globalThis as unknown as { __dubJobs?: Registry };
  if (!g.__dubJobs) g.__dubJobs = { jobs: new Map(), running: false };
  return g.__dubJobs;
}

function log(job: DubJob, message: string) {
  job.logs.push(message);
  if (job.logs.length > 200) job.logs.splice(0, job.logs.length - 200);
  job.updatedAt = new Date().toISOString();
}

async function ensureLine(project: string, row: DubRow, job: DubJob, run?: string | null): Promise<string> {
  const textLang = loadDub(project, run).textLang === "ja" ? "ja" : "zh";
  const cached = cachedWav(project, row, textLang, run);
  if (cached) {
    log(job, `沿用 ${row.panel} 第 ${row.index + 1} 句`);
    return cached;
  }
  const dest = path.join(linesDir(project, run), wavFileName(row.panel, row.index));
  const speaker = loadSpeakers()[row.speaker];
  const ref = speaker ? resolvedRef(speaker, row.tone) : null;
  if (row.tone && !ref) throw new Error(`${row.speakerName} 的语气「${row.tone}」没有可用参考音`);
  log(job, `合成 ${row.speakerName}${row.tone ? ` · ${row.tone}` : ""} · ${row.panel} 第 ${row.index + 1} 句`);
  await synthesizeLine(row.speaker, row.text, dest, textLang, ref);
  rememberWav(project, row, textLang, run);
  return dest;
}

async function finish(job: DubJob, status: DubJob["status"], error?: string) {
  job.status = status;
  job.error = error;
  job.finishedAt = new Date().toISOString();
  job.updatedAt = job.finishedAt;
  try {
    await releaseDubApi();
  } catch (err) {
    log(job, err instanceof Error ? err.message : String(err));
  }
  resetLoadedWeights();
}

/**
 * 失败原因里带不带「显卡被谁占着」。
 *
 * 带上的话界面能在用户点击的位置给出「停掉它再来」的按钮 ——
 * 光有一句 error，用户只会看到按钮闪回原样、什么也没发生（这条是踩出来的）。
 * 真正的判断在 services.ts（那边没有 `@/` 别名，能单测）。
 */
export function blockerOf(err: unknown): { id: string; label: string } | null {
  return blockerOfError(err);
}

function launch(job: DubJob, task: () => Promise<void>) {
  const reg = registry();
  if (reg.running) throw new Error("已有试听或导出在跑。等它结束再开始下一件。");
  reg.running = true;
  reg.jobs.set(job.id, job);
  void withGpuLease({ owner: 'dub', task: job.id, phase: job.kind }, async () => {
    try {
      await task();
      if (job.status === "running") await finish(job, "succeeded");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const blocker = blockerOf(err);
      if (blocker) {
        job.blocker = blocker;
        log(job, `显卡被 ${blocker.label} 占着，试听没法开声`);
      }
      await finish(job, "failed", message);
    }
  }).catch((err) => {
    // Lease acquisition failed: this job never owned the API, so must not release it.
    job.status = 'failed';
    job.error = err instanceof Error ? err.message : String(err);
    job.finishedAt = job.updatedAt = new Date().toISOString();
  }).finally(() => { reg.running = false; });
  return job;
}

export function getDubJob(id: string): DubJob | null {
  return registry().jobs.get(id) ?? null;
}

export function startPreview(project: string, panel: string, index: number, run: string | null = null): DubJob {
  const job: DubJob = {
    id: `preview-${Date.now().toString(36)}`,
    project,
    kind: "preview",
    status: "running",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    logs: [],
  };
  return launch(job, async () => {
    const view = projectView(project, run);
    if (view.refMissing.length) throw new Error(view.refMissing.join("\n"));
    const row = findReadyRow(view, panel, index);
    const file = await ensureLine(project, row, job, run);
    job.audio = path.posix.join("lines", path.basename(file));
    log(job, "可以试听");
  });
}

export function startExport(project: string, mode: DubMode, run: string | null = null): DubJob {
  const job: DubJob = {
    id: `export-${Date.now().toString(36)}`,
    project,
    kind: "export",
    mode,
    status: "running",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    logs: [],
  };
  return launch(job, async () => {
    const view = projectView(project, run);
    if (view.blockers.length) throw new Error(view.blockers.join("\n"));
    const spoken = view.rows.filter((row) => row.status === "ready");
    const bySpeaker = new Map<string, typeof spoken>();
    for (const row of spoken) {
      const list = bySpeaker.get(row.speaker) ?? [];
      list.push(row);
      bySpeaker.set(row.speaker, list);
    }
    for (const rows of bySpeaker.values()) {
      for (const row of rows) await ensureLine(project, row, job, run);
    }
    log(job, mode === "bubble" ? "拼气泡成片" : "拼字幕成片");
    const dest = await renderVideo(project, view, mode);
    job.video = path.basename(dest);
    log(job, `已写出 ${path.basename(dest)}`);
  });
}

export function dubBusy(): boolean {
  return registry().running;
}
