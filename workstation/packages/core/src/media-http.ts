/**
 * 作业产物。查询参数 job / kind / name，文件位置交给 review.mediaFile。
 * ComfyUI 直出见 media-external.ts（/media/external）。
 */

import fs from "node:fs";
import path from "node:path";
import { mediaFile } from "./review.ts";

export { externalMediaFileGet, externalMediaListGet } from "./media-external.ts";

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".glb": "model/gltf-binary",
};

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** GET /media?job=&kind=&name= —— 缺参数或作业错误 400，文件不存在 404。 */
export function jobMediaGet(request: Request): Response {
  const url = new URL(request.url);
  const job = url.searchParams.get("job") ?? "";
  const kind = url.searchParams.get("kind") ?? "";
  const name = url.searchParams.get("name") ?? "";
  if (!job || !kind || !name) return json({ error: "缺少 job、kind 或 name" }, 400);

  let file: string;
  try {
    file = mediaFile(job, kind, name);
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }

  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return json({ error: "文件不存在" }, 404);

  const data = fs.readFileSync(file);
  const type = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "no-store",
    },
  });
}
