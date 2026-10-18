import { clearBinding, projectView, setBinding } from "@/lib/dub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    return Response.json(projectView(decodeURIComponent(name)));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    const body = (await request.json()) as Record<string, unknown>;
    const panel = String(body.panel ?? "");
    const index = Number(body.index);
    if (!panel || !Number.isInteger(index)) return Response.json({ error: "缺格子或序号" }, { status: 400 });
    const tone = "tone" in body ? String(body.tone ?? "") : undefined;
    const view = body.speaker
      ? setBinding(project, panel, index, String(body.speaker), tone)
      : clearBinding(project, panel, index);
    return Response.json(view);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
