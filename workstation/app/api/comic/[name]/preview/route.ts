import { loadSpec, previewPanel, resolveView } from "@/lib/comic";
import type { Dialogue } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 单格对白的**真实预览**。
 *
 * 界面在拖对白框时调它：把「界面上的当前值」交给和成品同一份 PIL 排版，
 * 返回每一条对白各自的透明 PNG（格子尺寸），界面把图叠在分格图上 ——
 * 于是你拖的就是实际样式，而不是一个示意方块。
 *
 * POST 而不是 GET：对白数组可能很长（中文 + 各处坐标），塞进 query 不体面。
 * 不落盘、不改任何文件：`--dialogue` 走临时文件，预览结果直接回流。
 */
export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    const run = new URL(request.url).searchParams.get("run");
    // 先过白名单/存在性校验（防目录穿越），拿到这一视图的 spec
    const view = resolveView(project, run);

    const body = (await request.json()) as { panelId?: unknown; dialogue?: unknown };
    const panelId = String(body.panelId ?? "");
    const { spec } = loadSpec(view.specPath);
    if (!panelId || !spec.panels.some((p) => p.id === panelId)) {
      return Response.json({ error: `没有这一格: ${panelId}` }, { status: 400 });
    }

    const result = await previewPanel({
      project,
      run: view.run,
      panelId,
      dialogue: sanitizeDialogue(body.dialogue),
    });
    // 预览是纯派生数据，别让浏览器缓存住旧的那一版
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}

/** 一条对白里能进渲染器的字段。其余一律丢掉 —— 这是从请求体直通 Python 的路径。 */
const DIALOGUE_KEYS = [
  "kind",
  "at",
  "size",
  "tail",
  "tail_from",
  "tail_width",
  "no_tail",
  "no_fill",
  "text",
  "zh",
  "lead",
] as const;

const KINDS = new Set(["speech", "thought", "narration"]);

function pair(value: unknown): [number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  const out = value.map(Number);
  if (!out.every((n) => Number.isFinite(n))) return undefined;
  // 坐标是格子内 0~1 的比例：夹一下，免得越界值把画布撑爆
  return [Math.min(1, Math.max(0, out[0])), Math.min(1, Math.max(0, out[1]))];
}

/**
 * 只保留已知字段、且逐个校验类型。
 *
 * 为什么这么啰嗦：这是唯一一条「请求体直接变成 Python 参数」的路径，
 * 而参数又是以 JSON 文件落地的 —— 少一层校验就等于把渲染器暴露给任意输入。
 */
function sanitizeDialogue(input: unknown): Dialogue[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 12).map((raw) => {
    const src = (raw ?? {}) as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of DIALOGUE_KEYS) {
      if (!(key in src)) continue;
      const value = src[key];
      if (key === "text" || key === "zh") out[key] = String(value ?? "").slice(0, 500);
      else if (key === "at" || key === "size" || key === "tail" || key === "tail_from") {
        const p = pair(value);
        if (p) out[key] = p;
      } else if (key === "no_tail" || key === "no_fill") out[key] = Boolean(value);
      else if (key === "tail_width") {
        // 根部宽度：占格子宽度的比例。夹到渲染器能接受的范围，别让它把画布吃穿
        const n = Number(value);
        if (Number.isFinite(n) && n > 0) out[key] = Math.min(0.5, Math.max(0.004, n));
      }
      else if (key === "kind") out[key] = KINDS.has(String(value)) ? String(value) : "speech";
      else if (key === "lead") {
        const n = Number(value);
        if (Number.isFinite(n)) out[key] = n;
      }
    }
    // 渲染器读 text 时不接受 undefined
    if (typeof out.text !== "string") out.text = "";
    return out as unknown as Dialogue;
  });
}
