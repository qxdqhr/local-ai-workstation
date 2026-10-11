import fs from "node:fs";
import path from "node:path";
import { exportZip, resolveView } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 导出成品页为 zip，直接以附件下载。
 *
 * 查询参数：
 *   run=<组名> 导出某一组变体（不带就是基准项目）
 *   panels=1   连分格原图一起打
 *   spec=1     连 comic.json / layout.json / fixes.json 一起打
 *
 * zip 落在该视图目录的 exports/ 下，同时回流给浏览器。落盘是有意的：
 * 导出过的东西能留着，也便于排障时直接看文件。
 */
export async function GET(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    const params = new URL(request.url).searchParams;
    // 先过白名单/存在性校验，避免从 URL 段拼出目录穿越
    const view = resolveView(project, params.get("run"));

    const result = exportZip({
      project,
      run: view.run,
      includePanels: params.get("panels") === "1",
      includeSpec: params.get("spec") === "1",
    });

    const data = fs.readFileSync(result.file);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Length": String(data.length),
        // 文件名已带时间戳，每次导出都是新 URL，可以放心让浏览器缓存
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="${result.downloadName}"`,
        "X-Export-Pages": String(result.pages),
        "X-Export-Bytes": String(result.bytes),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // 没成品页是可预期的状态（还没点「拼页」），给 409 而不是 400，
    // 让界面能把它当提示而不是报错。注意 `!! 还没有成品页` 是 Python 的 stderr，
    // 它被包在 RenderError 的信息里，所以只匹配正文即可。
    const status = message.includes("还没有成品页") ? 409 : 400;
    return Response.json({ error: message }, { status });
  }
}

/** 列出已导出过的 zip，界面用来显示「导出过几次」。支持 ?run=。 */
export async function HEAD(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const run = new URL(request.url).searchParams.get("run");
    const view = resolveView(decodeURIComponent(name), run);
    const exportsDir = path.join(view.dir, "exports");
    const files = fs.existsSync(exportsDir)
      ? fs.readdirSync(exportsDir).filter((f) => f.endsWith(".zip"))
      : [];
    return new Response(null, { status: 200, headers: { "X-Export-Count": String(files.length) } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
