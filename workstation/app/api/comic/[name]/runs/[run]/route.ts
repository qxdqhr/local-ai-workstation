import fs from "node:fs";
import path from "node:path";
import { deleteRun, resolveView, saveSpec } from "@/lib/comic";
import type { ComicSpec, Layout } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 一组的读写删。
 *
 * PUT/DELETE 与 `PUT /api/comic/<项目>?run=<组>` 等价 —— 两条路都通是有意的：
 * 界面统一走带 query 的那条（基准和组共用一个调用点），
 * 这里保留路径式，便于手工调接口和以后做「组详情页」。
 */
export async function PUT(request: Request, ctx: { params: Promise<{ name: string; run: string }> }) {
  try {
    const { name, run } = await ctx.params;
    const view = resolveView(decodeURIComponent(name), decodeURIComponent(run));
    const body = (await request.json()) as { spec?: ComicSpec };
    if (!body.spec || !Array.isArray(body.spec.panels)) {
      return Response.json({ error: "缺少 spec.panels" }, { status: 400 });
    }
    saveSpec(view.dir, body.spec);
    return Response.json({ ok: true, file: view.specPath, savedAt: new Date().toISOString() });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}

/** 删掉整组（含它的图、成品页、导出）。 */
export async function DELETE(_request: Request, ctx: { params: Promise<{ name: string; run: string }> }) {
  try {
    const { name, run } = await ctx.params;
    deleteRun(decodeURIComponent(name), decodeURIComponent(run));
    return Response.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}

/** 这一组的落版参数（供界面显示/排障）。 */
export async function GET(_request: Request, ctx: { params: Promise<{ name: string; run: string }> }) {
  try {
    const { name, run } = await ctx.params;
    const view = resolveView(decodeURIComponent(name), decodeURIComponent(run));
    const layout = JSON.parse(fs.readFileSync(path.join(view.dir, "layout.json"), "utf8")) as Layout;
    return Response.json({ run: view.run, dir: view.dir, layout });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 404 });
  }
}
