import fs from "node:fs";
import path from "node:path";
import {
  assertProjectDir,
  deleteProject,
  loadFixes,
  loadSpec,
  promoteTake,
  removeTake,
  resolveView,
  saveFixes,
  saveSpec,
} from "@/lib/comic";
import type { ComicSpec } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 删项目。先校验名字，避免从 URL 段拼出目录穿越。 */
export async function DELETE(_request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    deleteProject(decodeURIComponent(name));
    return Response.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}

/**
 * 保存界面编辑过的分格与对白。
 *
 * `?run=<组名>` 时写进那一组自己的 comic.json —— 各组独立，
 * 改一组的剧情/对白不会动到基准，也不会动到别的组。
 *
 * 另外支持 `?clearFix=<格id>`：解除那一格在 fixes.json 里的锁定。
 *
 * 为什么需要它：`compile.ts` 的取值顺序是 `fixes[格].seed ?? 格.seed ?? 全篇.seed`，
 * 所以某格一旦被写进 fixes.json（单格重跑/换种子就会写），
 * 之后在界面上改它的种子、按「随机」都**不会生效** —— 静默无效。
 * 必须给用户一条把锁解开的路径，否则那个输入框看起来就是坏的。
 */
export async function PUT(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const url = new URL(request.url);
    const run = url.searchParams.get("run");
    const clearFix = url.searchParams.get("clearFix");
    const view = resolveView(decodeURIComponent(name), run);

    if (clearFix) {
      const fixes = loadFixes(view.specPath);
      if (fixes[clearFix]) {
        delete fixes[clearFix];
        saveFixes(view.specPath, fixes);
      }
      return Response.json({ ok: true, cleared: clearFix, file: view.specPath });
    }

    /*
     * 历史版本的两个操作。用 PUT + body.action 而不是新开路由，
     * 是因为它们和 clearFix 一样都是「对某一格做一次即时写」。
     *
     * 这两个是本项目里唯一由客户端传**文件名**进来的写操作，
     * 所以 takeId 过 assertTakeId 校验（拒绝任何分隔符/穿越），
     * 再由 takes.ts 拼绝对路径 —— 不拼接用户给的路由段。
     */
    const body0 = (await request.json()) as {
      spec?: ComicSpec;
      action?: "promoteTake" | "removeTake";
      panelId?: string;
      takeId?: string;
    };

    if (body0.action === "promoteTake" || body0.action === "removeTake") {
      const panelId = String(body0.panelId ?? "");
      const takeId = String(body0.takeId ?? "");
      if (!panelId) return Response.json({ error: "缺少 panelId" }, { status: 400 });
      const known = new Set(loadSpec(view.specPath).spec.panels.map((p) => p.id));
      if (!known.has(panelId)) {
        return Response.json({ error: `没有这一格: ${panelId}` }, { status: 400 });
      }
      if (body0.action === "promoteTake") {
        const file = promoteTake(view.specPath, panelId, takeId);
        return Response.json({ ok: true, adopted: takeId, panelId, file });
      }
      removeTake(view.specPath, panelId, takeId);
      return Response.json({ ok: true, removed: takeId, panelId });
    }

    const body = body0;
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

/** 供界面判断项目文件是否存在（不常用，但便于排障）。 */
export async function HEAD(_request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const dir = assertProjectDir(decodeURIComponent(name));
    return new Response(null, { status: fs.existsSync(path.join(dir, "comic.json")) ? 200 : 404 });
  } catch {
    return new Response(null, { status: 404 });
  }
}
