import fs from "node:fs";
import path from "node:path";
import { resolveMedia } from "@/lib/live2d";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".json": "application/json",
};

export async function GET(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const file = new URL(request.url).searchParams.get("file") ?? "";
    const full = resolveMedia(decodeURIComponent(name), file);
    const ext = path.extname(full).toLowerCase();
    const type = TYPES[ext] ?? "application/octet-stream";
    const download = new URL(request.url).searchParams.get("download") === "1";
    const body = fs.readFileSync(full);
    const headers: Record<string, string> = {
      "Content-Type": type,
      "Cache-Control": "no-store",
    };
    if (download || type === "application/octet-stream") {
      headers["Content-Disposition"] = `attachment; filename="${path.basename(full)}"`;
    }
    return new Response(body, { headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 404 });
  }
}
