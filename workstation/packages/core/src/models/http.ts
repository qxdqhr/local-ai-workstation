/**
 * 模型目录 / 下载 HTTP。
 */

import { catalogView } from "./catalog.ts";
import { cancelDownload, downloadJob, downloadJobs, startDownload, verifyItem } from "./downloader.ts";

export function catalogGet(): Response {
  return Response.json({
    ok: true,
    items: catalogView().map((item) => ({
      ...item,
      download: downloadJob(item.id) ?? null,
    })),
    downloads: downloadJobs(),
  });
}

export function catalogDownloadStart(id: string): Response {
  try {
    const job = startDownload(id);
    return Response.json({ ok: true, job });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 400 });
  }
}

export function catalogDownloadCancel(id: string): Response {
  const job = cancelDownload(id);
  if (!job) return Response.json({ ok: false, error: "没有这个下载任务" }, { status: 404 });
  return Response.json({ ok: true, job });
}

export async function catalogVerify(id: string): Promise<Response> {
  try {
    return Response.json(await verifyItem(id));
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 400 });
  }
}
