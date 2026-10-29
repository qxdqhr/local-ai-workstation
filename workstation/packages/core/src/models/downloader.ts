/**
 * 权重下载器（最小可用版）。
 *
 * - 断点续传：目标 `.part` 存在时带 Range；服务端不支持 Range 就从头写。
 * - 校验：完成后算 SHA256，不匹配就删 `.part` 并报错。
 * - 只允许 catalog 里的 id / target；不执行下载内容。
 * - 代理字段暂未接（Node fetch 不认 HTTP_PROXY）；先用系统级代理或直连。
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { catalogView, itemById, targetPath, type CatalogItem } from "./catalog.ts";

export type DownloadState = "queued" | "running" | "done" | "error" | "cancelled";

export interface DownloadJob {
  id: string;
  label: string;
  state: DownloadState;
  bytes: number;
  total: number;
  error?: string;
  startedAt: number;
  updatedAt: number;
}

interface Active {
  job: DownloadJob;
  controller: AbortController;
}

const jobs = new Map<string, Active>();

function now() {
  return Date.now();
}

function snapshot(active: Active): DownloadJob {
  return { ...active.job, updatedAt: now() };
}

export function downloadJobs(): DownloadJob[] {
  return [...jobs.values()].map(snapshot);
}

export function downloadJob(id: string): DownloadJob | null {
  const active = jobs.get(id);
  return active ? snapshot(active) : null;
}

async function sha256(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(file);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(hash.digest("hex")));
  });
}

async function downloadOne(item: CatalogItem, job: DownloadJob, signal: AbortSignal): Promise<void> {
  const target = targetPath(item);
  const part = `${target}.part`;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const existing = fs.existsSync(part) ? fs.statSync(part).size : 0;
  const urls = item.urls.filter(Boolean);
  if (!urls.length) throw new Error("这个条目没有直链；请按 source 手动下载");

  let lastError: unknown = null;
  for (const url of urls) {
    try {
      job.state = "running";
      job.bytes = existing;
      job.error = undefined;
      const headers: Record<string, string> = {
        "user-agent": "Mozilla/5.0 LocalAI-ModelDownloader/1.0",
      };
      if (existing > 0) headers.range = `bytes=${existing}-`;
      const response = await fetch(url, { headers, signal, redirect: "follow" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const ranged = response.status === 206 && existing > 0;
      const length = Number(response.headers.get("content-length") ?? 0);
      const totalHeader = Number((response.headers.get("content-range") ?? "").split("/").pop());
      job.total = Number.isFinite(totalHeader) && totalHeader > 0 ? totalHeader : existing + length;
      job.bytes = ranged ? existing : 0;

      const stream = fs.createWriteStream(part, { flags: ranged ? "a" : "w" });
      if (!response.body) throw new Error("响应没有 body");
      const reader = response.body.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            job.bytes += value.byteLength;
            job.updatedAt = now();
            if (!stream.write(Buffer.from(value))) {
              await new Promise<void>((resolve) => stream.once("drain", () => resolve()));
            }
          }
        }
      } finally {
        await new Promise<void>((resolve, reject) => {
          stream.end(() => resolve());
          stream.on("error", reject);
        });
      }

      if (item.sha256) {
        const got = await sha256(part);
        if (got.toLowerCase() !== item.sha256.toLowerCase()) {
          fs.rmSync(part, { force: true });
          throw new Error(`SHA256 不匹配（期望 ${item.sha256.slice(0, 12)}…，实际 ${got.slice(0, 12)}…）`);
        }
      }
      fs.renameSync(part, target);
      job.bytes = item.bytes || job.bytes;
      job.total = item.bytes || job.total;
      job.state = "done";
      return;
    } catch (error) {
      if (signal.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("下载失败");
}

export function startDownload(id: string): DownloadJob {
  const item = itemById(id);
  if (!item) throw new Error(`catalog 里没有 ${id}`);
  const current = jobs.get(id);
  if (current && (current.job.state === "running" || current.job.state === "queued")) return snapshot(current);

  /*
   * 已经装好的不要再下一次。
   *
   * 以前这里不看到货状态：界面上「下载」按钮对已安装的条目照样可点，点一下就从 0
   * 重下一遍（还白算一次 4GB 的 SHA256）。现在按 catalog 的判定直接拒绝，
   * 要重装只能先删文件（或校验失败后按提示处理），避免把「已安装」当成「没装」。
   */
  const installed = catalogView().find((entry) => entry.id === id)?.status === "installed";
  if (installed) {
    throw new Error("已安装（本地字节数与目录一致），不重复下载；要重装请先手动删除该文件");
  }

  const controller = new AbortController();
  const job: DownloadJob = {
    id,
    label: item.label,
    state: "queued",
    bytes: 0,
    total: item.bytes,
    startedAt: now(),
    updatedAt: now(),
  };
  const active: Active = { job, controller };
  jobs.set(id, active);

  void (async () => {
    try {
      await downloadOne(item, job, controller.signal);
    } catch (error) {
      if (controller.signal.aborted) {
        job.state = "cancelled";
        job.error = "已取消";
      } else {
        job.state = "error";
        job.error = error instanceof Error ? error.message : String(error);
      }
    } finally {
      job.updatedAt = now();
    }
  })();
  return snapshot(active);
}

export function cancelDownload(id: string): DownloadJob | null {
  const active = jobs.get(id);
  if (!active) return null;
  active.controller.abort();
  active.job.state = "cancelled";
  active.job.error = "已取消";
  active.job.updatedAt = now();
  return snapshot(active);
}

export async function verifyItem(id: string): Promise<{ ok: boolean; expected: string; actual: string }> {
  const item = itemById(id);
  if (!item) throw new Error(`catalog 里没有 ${id}`);
  const target = targetPath(item);
  if (!fs.existsSync(target)) throw new Error("文件不存在");
  const actual = await sha256(target);
  return { ok: actual.toLowerCase() === item.sha256.toLowerCase(), expected: item.sha256, actual };
}
