import { assertProjectDir, createRuns, listRuns } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 列出某个项目的所有变体组（不含基准）。 */
export async function GET(_request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    assertProjectDir(project);
    return Response.json({ runs: listRuns(project) });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 404 });
  }
}

/**
 * 建组：给每一种风格各建一组。
 *
 * 每组是基准 spec 的一份快照，只换 style_tag（以及标题后缀），
 * panels/ pages/ exports/ 都是新目录，所以各组互不覆盖。
 */
export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    assertProjectDir(project);

    const body = (await request.json()) as Record<string, unknown>;
    const styles = Array.isArray(body.styles)
      ? (body.styles as unknown[]).map((s) => String(s)).filter(Boolean)
      : [];

    const runs = createRuns({
      project,
      styles,
      copyScenes: body.copyScenes === undefined ? true : Boolean(body.copyScenes),
      reshuffleSeed: Boolean(body.reshuffleSeed),
      titlePrefix: body.titlePrefix == null ? undefined : String(body.titlePrefix),
    });
    return Response.json({ runs, all: listRuns(project) });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
