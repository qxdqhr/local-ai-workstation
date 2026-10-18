import fs from "node:fs";
import path from "node:path";
import { dubDir } from "@/lib/dub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED = new Set(["video_bubble.mp4", "video_subtitle.mp4"]);

export async function GET(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const root = path.resolve(dubDir(decodeURIComponent(name)));
    const rel = new URL(request.url).searchParams.get("file") ?? "";
    const safe =
      ALLOWED.has(rel) || /^lines\/[A-Za-z0-9_\u4e00-\u9fa5-]+_\d+\.wav$/.test(rel);
    if (!safe) return new Response("不能读取这个文件", { status: 400 });
    const abs = path.resolve(root, rel);
    if (abs !== root && !abs.startsWith(root + path.sep)) return new Response("路径越界", { status: 400 });
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return new Response("找不到文件", { status: 404 });
    const data = fs.readFileSync(abs);
    const ext = path.extname(abs).toLowerCase();
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": ext === ".mp4" ? "video/mp4" : "audio/wav",
        "Content-Length": String(data.length),
        "Cache-Control": "no-cache",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(message, { status: 400 });
  }
}
