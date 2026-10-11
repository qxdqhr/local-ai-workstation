import fs from "node:fs";
import path from "node:path";
import { resolveView } from "@/lib/comic";
import { ensureThumbnail } from "@/lib/comic/thumb.ts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

/**
 * 送项目目录下的图给浏览器：某个格 panels/p01.png、成品 pages/page_01.png、
 * 或联络表 contact_sheet.png。`?run=<组名>` 时改从那一组的目录取。
 *
 * ?w=360 时返回缩略图（服务端按需生成并缓存），概览网格和侧栏用这个，
 * 避免一次拉十几张 600KB 的原图。
 *
 * 安全：项目名与组名都走白名单校验，文件名只允许白名单扩展名，
 * 然后再用 resolve + startsWith 复核一次 —— 双保险，避免任何形式的目录穿越。
 */
export async function GET(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const params = new URL(request.url).searchParams;
    const view = resolveView(decodeURIComponent(name), params.get("run"));
    const dir = view.dir;

    const rel = params.get("name") ?? "";
    const ext = path.extname(rel).toLowerCase();
    if (!TYPES[ext]) return new Response("不支持的图片类型", { status: 400 });

    const abs = path.resolve(dir, rel);
    const root = path.resolve(dir);
    if (abs !== root && !abs.startsWith(root + path.sep)) {
      return new Response("路径越界", { status: 400 });
    }
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      return new Response("找不到图片", { status: 404 });
    }

    // 缩略图：生成失败就退回原图，不让界面因为缩图把整页搞崩
    let served = abs;
    const want = Number(params.get("w") ?? 0);
    if (Number.isFinite(want) && want >= 64 && want <= 1024) {
      try {
        served = ensureThumbnail(abs, Math.round(want)).file;
      } catch {
        served = abs;
      }
    }

    const data = fs.readFileSync(served);
    const stat = fs.statSync(served);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/png",
        "Content-Length": String(data.length),
        // no-cache = 允许缓存但每次回源校验。
        // 配合 detail 接口给出的 ?v=<mtime> 指纹：重新拼页后 URL 直接变，
        // 浏览器立刻取新图；URL 没变时走 ETag，省掉重复传输。
        // 之前用 max-age=60 会导致「重跑了但成品没更新」的观感。
        "Cache-Control": "no-cache",
        ETag: `"${stat.mtimeMs.toString(36)}-${data.length.toString(36)}"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(message, { status: 400 });
  }
}
