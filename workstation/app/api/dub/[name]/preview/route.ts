import { startPreview } from "@/lib/dub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const body = (await request.json()) as Record<string, unknown>;
    const panel = String(body.panel ?? "");
    const index = Number(body.index);
    if (!panel || !Number.isInteger(index) || index < 0) {
      return Response.json({ error: "缺格子或序号" }, { status: 400 });
    }
    const job = startPreview(decodeURIComponent(name), panel, index);
    return Response.json({ job });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
