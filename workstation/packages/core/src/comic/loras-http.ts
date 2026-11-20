/**
 * 顶层 /loras。不要挂在 /comic/ 下。
 */

import { previewFile, readLoraIndex, validLoraName } from "../models/lora-store.ts";
import fs from "node:fs";
import path from "node:path";
import { listLoras, type LoraEntry } from "./loras.ts";

export type LoraView = Omit<LoraEntry, "compatibleWith">;

export function lorasGet(): Response {
  const items: LoraView[] = listLoras().map((item) => ({
    name: item.name,
    createdAt: item.createdAt, updatedAt: item.updatedAt, sizeBytes: item.sizeBytes, source: item.source, downloads: item.downloads,
    label: item.label,
    kind: item.kind,
    kindPending: item.kindPending,
    trigger: item.trigger,
    baseModels: item.baseModels,
    strengthHint: item.strengthHint,
    note: item.note,
    downloadUrl: item.downloadUrl,
    downloadNote: item.downloadNote,
    preview: item.preview,
    present: item.present,
    catalogued: item.catalogued,
    usedBy: item.usedBy,
  }));
  return Response.json({ ok: true, data: { items }, items });
}

/**
 * 风格图。只读 LoRA 目录里的 sidecar：`<lora>.preview.jpg|jpeg|png|webp`。
 * 不按用户传入的路径读任意文件；名字只允许是目录里的一个文件名。
 */
export function loraPreviewGet(name: string): Response {
  if (!validLoraName(name)) return Response.json({ ok: false, error: "Invalid LoRA name" }, { status: 400 });
  const file = previewFile(name);
  if (file && !readLoraIndex().items[name]?.previewRemoved) return new Response(fs.readFileSync(file), { headers: { 'content-type': 'image/' + (path.extname(file) === '.jpg' ? 'jpeg' : path.extname(file).slice(1)), 'cache-control': 'no-store' } });
  return Response.json({ ok: false, error: 'Preview not found' }, { status: 404 });
}

