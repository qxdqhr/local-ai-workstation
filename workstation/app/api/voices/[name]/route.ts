import { readBuild, writeBuild, writePersona } from "@/lib/voices";
import type { Lang } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PUT(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const body = (await request.json()) as { persona?: string; lang?: Lang; f0Lo?: number | null; f0Hi?: number | null };
    if (typeof body.persona === "string") writePersona(decodeURIComponent(name), body.persona);
    if (body.lang != null || body.f0Lo !== undefined || body.f0Hi !== undefined) {
      const current = readBuild(decodeURIComponent(name));
      writeBuild(decodeURIComponent(name), {
        lang: body.lang === "JA" || body.lang === "ZH" ? body.lang : current.lang,
        f0Lo: body.f0Lo === undefined ? current.f0Lo : body.f0Lo,
        f0Hi: body.f0Hi === undefined ? current.f0Hi : body.f0Hi,
      });
    }
    return Response.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
