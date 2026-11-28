/**
 * 作业产物。查询参数 job / kind / name，文件位置交给 review.mediaFile。
 * ComfyUI 直出见 media-external.ts（/media/external）。
 */

import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { mediaFile } from "./review.ts";
import { favoriteImage } from "./prompts/job-prompt-lists.ts";

export { externalMediaFileGet, externalMediaListGet } from "./media-external.ts";

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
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
    file = kind === "favorite" ? favoriteImage(job, name) : mediaFile(job, kind, name);
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }

  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return json({ error: "文件不存在" }, 404);

  const type = CONTENT_TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  if (type.startsWith("video/")) {
    const size = fs.statSync(file).size;
    const headers = new Headers({ "Content-Type": type, "Cache-Control": "no-store", "Accept-Ranges": "bytes" });
    const range = request.headers.get("range");
    if (!range) {
      headers.set("Content-Length", String(size));
      return new Response(Readable.toWeb(fs.createReadStream(file)) as ReadableStream, { headers });
    }
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    const start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]));
    const end = match?.[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (!match || !(match[1] || match[2]) || start > end || start >= size) {
      headers.set("Content-Range", `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    const stream = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new Response(stream, { status: 206, headers });
  }
  const data = fs.readFileSync(file);
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "no-store",
    },
  });
}
