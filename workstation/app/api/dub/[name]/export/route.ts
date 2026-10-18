import { startExport } from "@/lib/dub";
import type { DubMode } from "@/lib/dub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const body = (await request.json()) as Record<string, unknown>;
    const mode = String(body.mode ?? "");
    if (mode !== "bubble" && mode !== "subtitle") {
      return Response.json({ error: "画面样式只能是气泡或字幕" }, { status: 400 });
    }
    const job = startExport(decodeURIComponent(name), mode as DubMode);
    return Response.json({ job });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
