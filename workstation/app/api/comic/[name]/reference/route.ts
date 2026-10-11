/**
 * 角色设定图：把外部图片登记成项目内可复用的 img2img 参考。
 *
 * POST multipart/form-data
 *   image   文件（必填）
 *   id      引用名（可选；留空则由文件名推导并规范化）
 *   label   显示名（可选）
 *
 * 也保留 JSON { path } 的旧形式：本机路径对命令行/脚本方便，
 * 而浏览器出于安全不会给出 `file` 输入的完整路径，所以界面走 multipart。
 *
 * 为什么需要这个功能：img2img 的参考图原本只能取「项目里已出图的格」，
 * 于是新项目**第一格无处可参考**、全篇也没法锚同一张设定图。
 * 有了它，第一格也能图生图，并且整部漫画可以锁同一张脸。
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
/** 立绘/设定图不会太大；给足余量但挡住误传的大文件 */
const MAX_BYTES = 32 * 1024 * 1024;

/** 由文件名推导一个合法引用名；中文/空格等会被替换掉 */
function deriveId(filename: string): string {
  const stem = path.basename(filename, path.extname(filename));
  const cleaned = stem
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
  return cleaned || `ref_${Date.now().toString(36)}`;
}

export async function POST(req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const view = resolveView(decodeURIComponent(name), null);
  const { spec } = loadSpec(view.specPath);

  const ctype = req.headers.get("content-type") ?? "";
  let bytes: Buffer;
  let ext: string;
  let rawName = "";
  let idWanted = "";
  let label = "";

  if (ctype.includes("multipart/form-data")) {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return Response.json({ error: "表单解析失败" }, { status: 400 });
    }
    const file = form.get("image");
    if (!(file instanceof File)) {
      return Response.json({ error: "缺少 image 文件" }, { status: 400 });
    }
    if (file.size === 0) {
      return Response.json({ error: "文件是空的" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return Response.json(
        {
          error: `文件 ${(file.size / 1024 / 1024).toFixed(1)} MB 超过 ${
            MAX_BYTES / 1024 / 1024
          } MB 上限`,
        },
        { status: 400 },
      );
    }
    rawName = file.name || "upload";
    ext = path.extname(rawName).toLowerCase();
    // 有些来源不带扩展名，用 MIME 兜一下
    if (!ext) {
      const m = file.type;
      ext = m === "image/jpeg" ? ".jpg" : m === "image/webp" ? ".webp" : ".png";
    }
    idWanted = String(form.get("id") ?? "").trim();
    label = String(form.get("label") ?? "").trim();
    bytes = Buffer.from(await file.arrayBuffer());
  } else {
    // 旧形式：本机路径
    let body: { path?: string; label?: string; id?: string };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return Response.json({ error: "请求体既不是 multipart 也不是合法 JSON" }, { status: 400 });
    }
    const src = String(body.path ?? "").trim();
    if (!src) return Response.json({ error: "缺少 path（本机图片路径）" }, { status: 400 });
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) {
      return Response.json({ error: `找不到这个文件：${src}` }, { status: 400 });
    }
    ext = path.extname(src).toLowerCase();
    rawName = path.basename(src);
    idWanted = String(body.id ?? "").trim();
    label = String(body.label ?? "").trim();
    bytes = fs.readFileSync(src);
  }

  if (!EXT_OK.has(ext)) {
    return Response.json(
      { error: `不支持的格式 ${ext || "（未知）"}，只接受 ${[...EXT_OK].join(" / ")}` },
      { status: 400 },
    );
  }
  /*
   * 扩展名可以是伪造的，所以用文件头复核；并且要**比"前两个字节像不像"更严**。
   *
   * 为什么要更严：只查 2 字节的话，一个只写着 JPEG 魔数、后面全是垃圾的文件
   * 也能通过 —— 它会被存进项目，直到出图时才在 ComfyUI 侧失败。
   * 那正是「事后才发现」，与这个校验的目的相反。
   * 所以顺带查结构标记：PNG 的 IHDR、JPEG 的结束标记、WebP 的 VP8/VP8L/VP8X。
   */
  const head8 = bytes.subarray(0, 8);
  const isPng =
    head8.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) &&
    bytes.length > 33 &&
    bytes.subarray(12, 16).toString("ascii") === "IHDR";
  const isJpg =
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes.length > 128 &&
    // JPEG 必须以 FFD9 结束；没有就是被截断了
    bytes[bytes.length - 2] === 0xff &&
    bytes[bytes.length - 1] === 0xd9;
  const isWebp =
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP" &&
    bytes.length > 30;
  if (!isPng && !isJpg && !isWebp) {
    return Response.json(
      {
        error:
          "这个文件的内容不像是完整的 PNG / JPEG / WebP（可能是截断的、或扩展名不对）",
      },
      { status: 400 },
    );
  }

  const id = idWanted || deriveId(rawName);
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
  // 避免空格/中文/超长名在后续路径拼接里出问题。
  const dir = path.join(specDir(view.specPath), "references");
  fs.mkdirSync(dir, { recursive: true });
  const rel = `references/${id}${ext}`;
  const dest = path.join(specDir(view.specPath), rel);
  fs.writeFileSync(dest, bytes);

  // 顺手推进 ComfyUI 的 input/：这样第一次出图就能用上它
  let staged = false;
  let stageError = "";
  try {
    await comfyUploadImage(dest);
    staged = true;
  } catch (e) {
    stageError = e instanceof Error ? e.message : String(e);
  }

  try {
    const next = {
      ...spec,
      references: [...(spec.references ?? []), { id, file: rel, label: label || id }],
    };
    saveSpec(view.dir, next);
  } catch (e) {
    // 写 spec 失败就别把图留在项目里，免得变成孤儿文件
    fs.rmSync(dest, { force: true });
    throw e;
  }

  return Response.json({
    reference: { id, file: rel, label: label || id },
    staged,
    stageError,
    bytes: bytes.length,
    references: loadSpec(view.specPath).spec.references ?? [],
  });
}

/** DELETE ?id=saki —— 从登记表移除（项目内的图也删掉） */
export async function DELETE(req: Request, ctx: { params: Promise<{ name: string }> }) {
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
