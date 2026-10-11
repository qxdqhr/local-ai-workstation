/**
 * 角色设定图：把外部图片登记成项目内可复用的 img2img 参考。
 *
 * POST { path: "D:\\...\\saki.png", label?: "咲季 设定图", id?: "saki" }
 *
 * 为什么需要：img2img 的参考图原本只能取「项目里已出图的格」，
 * 于是新项目**第一格无处可参考**、全篇也没法锚同一张设定图。
 * 有了它，第一格也能图生图，并且整部漫画可以锁同一张脸。
 *
 * 只接受本机路径而不是 multipart 上传：这是本地桌面工具，
 * 现有启动器本来就读本机路径；少一层上传界面，也不会把大图塞进请求体。
 */
import fs from "node:fs";
import path from "node:path";
import { comfyUploadImage } from "@/lib/comic/comfy.ts";
import { loadSpec, resolveView, saveSpec, specDir } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 引用名要能安全地当目录项用，也会写进 comic.json */
const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
const EXT_OK = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export async function POST(
  req: Request,
  ctx: { params: Promise<{ name: string }> },
) {
  const { name } = await ctx.params;
  let body: { path?: string; label?: string; id?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "请求体不是合法 JSON" }, { status: 400 });
  }

  const src = String(body.path ?? "").trim();
  if (!src) return Response.json({ error: "缺少 path（本机图片路径）" }, { status: 400 });
  if (!fs.existsSync(src) || !fs.statSync(src).isFile()) {
    return Response.json({ error: `找不到这个文件：${src}` }, { status: 400 });
  }
  const ext = path.extname(src).toLowerCase();
  if (!EXT_OK.has(ext)) {
    return Response.json(
      { error: `不支持的格式 ${ext}，只接受 ${[...EXT_OK].join(" / ")}` },
      { status: 400 },
    );
  }

  const view = resolveView(decodeURIComponent(name), null);
  const { spec } = loadSpec(view.specPath);

  const id = (body.id?.trim() || path.basename(src, ext).toLowerCase().replace(/[^a-z0-9_-]/g, "_")).slice(0, 32);
  if (!ID_RE.test(id)) {
    return Response.json(
      { error: `引用名 "${id}" 不合法，只能用字母数字下划线短横（≤32 字）` },
      { status: 400 },
    );
  }
  if ((spec.references ?? []).some((r) => r.id === id)) {
    return Response.json({ error: `引用名 "${id}" 已存在，换一个或先删掉` }, { status: 409 });
  }

  // 固定落在 references/ 下，文件名用 id 规范化 —— 不保留原文件名，
  // 避免出现空格/中文/超长名在后续路径拼接里出问题。
  const dir = path.join(specDir(view.specPath), "references");
  fs.mkdirSync(dir, { recursive: true });
  const rel = path.join("references", `${id}${ext}`).replace(/\\/g, "/");
  const dest = path.join(specDir(view.specPath), rel);
  fs.copyFileSync(src, dest);

  // 顺手推进 ComfyUI 的 input/：这样第一次出图就能用上它
  let staged = false;
  let stageError = "";
  try {
    await comfyUploadImage(dest);
    staged = true;
  } catch (e) {
    stageError = e instanceof Error ? e.message : String(e);
  }

  const next = {
    ...spec,
    references: [
      ...(spec.references ?? []),
      { id, file: rel, label: body.label?.trim() || id },
    ],
  };
  saveSpec(view.dir, next);

  return Response.json({
    reference: { id, file: rel, label: body.label?.trim() || id, src },
    staged,
    stageError,
    references: next.references,
  });
}

/** DELETE ?id=saki —— 从登记表移除（项目内的图也删掉） */
export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ name: string }> },
) {
  const { name } = await ctx.params;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const view = resolveView(decodeURIComponent(name), null);
  const { spec } = loadSpec(view.specPath);
  const hit = (spec.references ?? []).find((r) => r.id === id);
  if (!hit) return Response.json({ error: `没有登记过 "${id}"` }, { status: 404 });

  const file = path.join(specDir(view.specPath), hit.file);
  if (fs.existsSync(file)) fs.rmSync(file, { force: true });

  const next = { ...spec, references: (spec.references ?? []).filter((r) => r.id !== id) };
  saveSpec(view.dir, next);
  return Response.json({ removed: id, references: next.references });
}
