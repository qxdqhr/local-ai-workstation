/**
 * ComfyUI 直出产物：只读列出默认目录和工作站备用目录的图片。
 * 顺带从 PNG tEXt/iTXt `prompt` 块解析正向/反向提示词与采样参数。
 * 不改作业逻辑，不复制文件。
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createHash } from "node:crypto";
import { localAiRoot, PATHS, managedComfyOutputDir } from "./paths.ts";

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export interface ExternalLoraItem {
  name: string;
  strengthModel: number | null;
  strengthClip: number | null;
}

export interface ExternalMediaItem {
  category: 'project' | 'single' | 'unknown';
  relPath: string;
  name: string;
  size: number;
  mtime: string;
  url: string;
  positive: string | null;
  negative: string | null;
  seed: number | null;
  steps: number | null;
  cfg: number | null;
  sampler: string | null;
  checkpoint: string | null;
  loras: ExternalLoraItem[] | null;
  width: number | null;
  height: number | null;
}

type PromptNode = {
  class_type?: string;
  inputs?: Record<string, unknown>;
};

type PromptGraph = Record<string, PromptNode>;

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

export function comfyOutputRoot(): string {
  return path.resolve(PATHS.comfy, "output");
}

/** 把相对路径解析到 output 内；越界或空路径返回 null。 */
export function resolveInsideOutput(relPath: string, root = comfyOutputRoot()): string | null {
  const raw = String(relPath ?? "").replace(/\\/g, "/").trim();
  if (!raw || raw.includes("\0") || path.isAbsolute(raw)) return null;
  const target = path.resolve(root, raw);
  const rel = path.relative(root, target);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return null;
  return target;
}

function emptyMeta(): Omit<ExternalMediaItem, "relPath" | "name" | "size" | "mtime" | "url" | "category"> {
  return {
    positive: null,
    negative: null,
    seed: null,
    steps: null,
    cfg: null,
    sampler: null,
    checkpoint: null,
    loras: null,
    width: null,
    height: null,
  };
}

/** 读 PNG 文本块，返回 keyword === "prompt" 的原文（失败返回 null）。 */
export function readPngPromptText(filePath: string): string | null {
  let fd: number | null = null;
  try {
    fd = fs.openSync(filePath, "r");
    const sig = Buffer.alloc(8);
    if (fs.readSync(fd, sig, 0, 8, 0) !== 8) return null;
    if (!sig.equals(PNG_SIG)) return null;

    let offset = 8;
    const header = Buffer.alloc(8);
    // 元数据通常在文件前部；读到 IEND 或文件尾就停。单块上限 32MB 防坏图撑爆内存。
    const MAX_CHUNK = 32 * 1024 * 1024;
    for (;;) {
      const n = fs.readSync(fd, header, 0, 8, offset);
      if (n < 8) return null;
      const len = header.readUInt32BE(0);
      const type = header.toString("ascii", 4, 8);
      offset += 8;
      if (len < 0 || len > MAX_CHUNK) return null;
      if (type === "IEND") return null;

      if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
        const data = Buffer.alloc(len);
        if (fs.readSync(fd, data, 0, len, offset) !== len) return null;
        const text = decodePngTextChunk(type, data);
        if (text && text.keyword === "prompt" && text.value) return text.value;
      }
      offset += len + 4; // data + CRC
    }
  } catch {
    return null;
  } finally {
    if (fd != null) {
      try {
        fs.closeSync(fd);
      } catch {
        /* ignore */
      }
    }
  }
}

function decodePngTextChunk(
  type: string,
  data: Buffer,
): { keyword: string; value: string } | null {
  try {
    const nul = data.indexOf(0);
    if (nul <= 0) return null;
    const keyword = data.toString("latin1", 0, nul);

    if (type === "tEXt") {
      return { keyword, value: data.toString("latin1", nul + 1) };
    }

    if (type === "zTXt") {
      // keyword\\0 compressionMethod compressedText
      if (nul + 2 > data.length) return null;
      const inflated = zlib.inflateSync(data.subarray(nul + 2));
      return { keyword, value: inflated.toString("utf8") };
    }

    // iTXt: keyword\\0 compressionFlag compressionMethod languageTag\\0 translatedKeyword\\0 text
    if (nul + 2 > data.length) return null;
    let p = nul + 1;
    const compressionFlag = data[p++]!;
    p += 1; // compressionMethod
    const langEnd = data.indexOf(0, p);
    if (langEnd < 0) return null;
    p = langEnd + 1;
    const translatedEnd = data.indexOf(0, p);
    if (translatedEnd < 0) return null;
    p = translatedEnd + 1;
    const raw = data.subarray(p);
    const value = compressionFlag
      ? zlib.inflateSync(raw).toString("utf8")
      : raw.toString("utf8");
    return { keyword, value };
  } catch {
    return null;
  }
}

function asLink(value: unknown): [string, number] | null {
  if (!Array.isArray(value) || value.length < 1) return null;
  const id = String(value[0] ?? "");
  if (!id) return null;
  return [id, Number(value[1] ?? 0)];
}

function asString(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function resolveClipText(graph: PromptGraph, link: unknown): string | null {
  const ref = asLink(link);
  if (!ref) return null;
  const node = graph[ref[0]];
  if (!node) return null;
  const ct = String(node.class_type ?? "");
  // 常见：CLIPTextEncode；少数图会套一层 Conditional 包装，再往 inputs 里找 text
  if (ct.includes("CLIPTextEncode") || ct === "CLIPTextEncode") {
    return asString(node.inputs?.text);
  }
  if (node.inputs && "text" in node.inputs) {
    return asString(node.inputs.text);
  }
  return null;
}

function longestClipText(graph: PromptGraph): string | null {
  let best: string | null = null;
  for (const node of Object.values(graph)) {
    const ct = String(node.class_type ?? "");
    if (!ct.includes("CLIPTextEncode")) continue;
    const text = asString(node.inputs?.text);
    if (!text) continue;
    if (!best || text.length > best.length) best = text;
  }
  return best;
}

/** 从 ComfyUI prompt JSON 图提取展示用字段；失败全部 null。 */
export function parseComfyPromptMeta(promptJson: string): Omit<
  ExternalMediaItem,
  "relPath" | "name" | "size" | "mtime" | "url" | "category"
> {
  const blank = emptyMeta();
  try {
    const graph = JSON.parse(promptJson) as PromptGraph;
    if (!graph || typeof graph !== "object" || Array.isArray(graph)) return blank;

    let samplerNode: PromptNode | null = null;
    for (const node of Object.values(graph)) {
      const ct = String(node.class_type ?? "");
      if (ct === "KSampler" || ct === "KSamplerAdvanced" || ct.startsWith("KSampler")) {
        samplerNode = node;
        break;
      }
    }

    let positive: string | null = null;
    let negative: string | null = null;
    let seed: number | null = null;
    let steps: number | null = null;
    let cfg: number | null = null;
    let sampler: string | null = null;

    if (samplerNode?.inputs) {
      positive = resolveClipText(graph, samplerNode.inputs.positive);
      negative = resolveClipText(graph, samplerNode.inputs.negative);
      seed = asNumber(samplerNode.inputs.seed ?? samplerNode.inputs.noise_seed);
      steps = asNumber(samplerNode.inputs.steps);
      cfg = asNumber(samplerNode.inputs.cfg);
      sampler = asString(samplerNode.inputs.sampler_name ?? samplerNode.inputs.sampler);
    }
    if (!positive) positive = longestClipText(graph);

    let checkpoint: string | null = null;
    for (const node of Object.values(graph)) {
      if (String(node.class_type ?? "") === "CheckpointLoaderSimple") {
        checkpoint = asString(node.inputs?.ckpt_name);
        if (checkpoint) break;
      }
    }

    const loras: ExternalLoraItem[] = [];
    for (const node of Object.values(graph)) {
      const ct = String(node.class_type ?? "");
      if (ct !== "LoraLoader" && ct !== "LoraLoaderModelOnly") continue;
      const name = asString(node.inputs?.lora_name);
      if (!name) continue;
      loras.push({
        name,
        strengthModel: asNumber(node.inputs?.strength_model),
        strengthClip: asNumber(node.inputs?.strength_clip),
      });
    }

    let width: number | null = null;
    let height: number | null = null;
    for (const node of Object.values(graph)) {
      const ct = String(node.class_type ?? "");
      if (ct === "EmptyLatentImage" || ct === "EmptySD3LatentImage" || ct.includes("EmptyLatent")) {
        width = asNumber(node.inputs?.width);
        height = asNumber(node.inputs?.height);
        if (width != null || height != null) break;
      }
    }

    return {
      positive,
      negative,
      seed,
      steps,
      cfg,
      sampler,
      checkpoint,
      loras: loras.length ? loras : null,
      width,
      height,
    };
  } catch {
    return blank;
  }
}

export function extractImageMeta(absPath: string): Omit<
  ExternalMediaItem,
  "relPath" | "name" | "size" | "mtime" | "url" | "category"
> {
  try {
    const ext = path.extname(absPath).toLowerCase();
    if (ext !== ".png") return emptyMeta();
    const promptText = readPngPromptText(absPath);
    if (!promptText) return emptyMeta();
    return parseComfyPromptMeta(promptText);
  } catch {
    return emptyMeta();
  }
}

function walkImages(root: string, dir: string, out: { abs: string; rel: string; size: number; mtimeMs: number }[]) {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkImages(root, abs, out);
      continue;
    }
    if (!entry.isFile()) continue;
    if (entry.name.startsWith(".") || entry.name.toLowerCase().endsWith(".tmp")) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_EXT.has(ext)) continue;
    let stat: fs.Stats;
    try {
      stat = fs.statSync(abs);
    } catch {
      continue;
    }
    if (!stat.isFile() || stat.size <= 0) continue;
    const rel = path.relative(root, abs).split(path.sep).join("/");
    out.push({ abs, rel, size: stat.size, mtimeMs: stat.mtimeMs });
  }
}

/** GET /media/external —— 最多 200 条，mtime 倒序。 */
const imageHashes = new Map<string, { mtimeMs: number; size: number; hash: string }>();

function imageHash(row: { abs: string; mtimeMs: number; size: number }): string | undefined {
  const cached = imageHashes.get(row.abs);
  if (cached?.mtimeMs === row.mtimeMs && cached.size === row.size) return cached.hash;
  try {
    const hash = createHash('sha256').update(fs.readFileSync(row.abs)).digest('hex');
    if (imageHashes.size >= 12000) imageHashes.clear();
    imageHashes.set(row.abs, { mtimeMs: row.mtimeMs, size: row.size, hash });
    return hash;
  } catch { return undefined; }
}

function legacySingleRuns() {
  const times = new Map<string, number[]>();
  if (!fs.existsSync(PATHS.workJobs)) return times;
  for (const entry of fs.readdirSync(PATHS.workJobs, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const log = path.join(PATHS.workJobs, entry.name, 'log.txt');
    try {
      const run = /^(?:t2i|img2img|inpaint|edit) seed=(\d+) (\d+x\d+)/m.exec(fs.readFileSync(log, 'utf8'));
      if (!run) continue;
      const key = `${run[1]}:${run[2]}`;
      const matches = times.get(key) ?? [];
      matches.push(fs.statSync(log).mtimeMs);
      times.set(key, matches);
    } catch { /* A log can be missing or removed during a scan. */ }
  }
  return times;
}

export function externalMediaListGet(request: Request): Response {
  const root = comfyOutputRoot();
  const collected: { abs: string; rel: string; size: number; mtimeMs: number; managed?: boolean }[] = [];
  walkImages(root, root, collected);
  const managed = managedComfyOutputDir();
  const managedImages: typeof collected = [];
  walkImages(managed, managed, managedImages);
  for (const row of managedImages) collected.push({ ...row, managed: true });
  const key = (row: typeof collected[number]) => `${row.managed ? 'managed' : 'default'}:${row.rel}`;
  collected.sort((a, b) => b.mtimeMs - a.mtimeMs || key(a).localeCompare(key(b)));
  const query = new URL(request.url).searchParams;
  const categoryFilter = query.get('category');
  const legacyRows = collected.filter(row => /^comic\/_tmp_\d+_\.png$/i.test(row.rel));
  const legacySizes = new Set(legacyRows.map(row => row.size));
  const projectsRoot = path.join(localAiRoot(), 'projects', 'comic');
  const projectRows: typeof collected = [];
  if (legacyRows.length) walkImages(projectsRoot, projectsRoot, projectRows);
  const projectHashes = new Set(projectRows.filter(row =>
    legacySizes.has(row.size) && row.rel.split('/').includes('panels')).map(imageHash).filter(Boolean));
  const singleTimes = legacyRows.length ? legacySingleRuns() : new Map<string, number[]>();
  const metaCache = new Map<string, ReturnType<typeof extractImageMeta>>();
  const metaFor = (row: typeof collected[number]) => {
    const meta = metaCache.get(row.abs) ?? extractImageMeta(row.abs);
    metaCache.set(row.abs, meta);
    return meta;
  };
  const legacyPaths = new Set(legacyRows.map(row => row.abs));
  function categoryFor(row: typeof collected[number]): ExternalMediaItem['category'] {
    if (row.rel.startsWith('comic/project/')) return 'project';
    if (row.rel.startsWith('workstation/single/')) return 'single';
    if (!legacyPaths.has(row.abs)) return 'unknown';
    if (projectHashes.size && projectHashes.has(imageHash(row))) return 'project';
    const { seed, width, height } = metaFor(row);
    const times = singleTimes.get(`${seed}:${width}x${height}`) ?? [];
    const matches = times.filter(time => row.mtimeMs >= time && row.mtimeMs - time <= 300000);
    return matches.length === 1 ? 'single' : 'unknown';
  }
  const filtered = categoryFilter ? collected.filter(row => categoryFor(row) === categoryFilter) : collected;
  const before = query.get('before');
  const beforeKey = query.get('key');
  const candidates = before && beforeKey ? filtered.filter(row => row.mtimeMs < Number(before) ||
    (row.mtimeMs === Number(before) && key(row).localeCompare(beforeKey) > 0)) : filtered;
  const batch = candidates.slice(0, 50);
  const last = batch.at(-1);
  const items: ExternalMediaItem[] = batch.map((row) => {
    const meta = metaFor(row);
    return {
      relPath: row.managed ? `comfy-output/${row.rel}` : row.rel,
      category: categoryFor(row),
      name: path.basename(row.rel),
      size: row.size,
      mtime: new Date(row.mtimeMs).toISOString(),
      url: `/media/external/file?path=${encodeURIComponent(row.rel)}${row.managed ? "&source=managed" : ""}`,
      ...meta,
    };
  });
  return json({ ok: true, root, items, total: filtered.length,
    next: last && candidates.length > batch.length ? { before: String(last.mtimeMs), key: key(last) } : null }, 200);
}

function writableImage(rel: string, root: string): string | null {
  const file = resolveInsideOutput(rel, root);
  if (!file || !IMAGE_EXT.has(path.extname(file).toLowerCase()) || !fs.lstatSync(file, { throwIfNoEntry: false })?.isFile()) return null;
  const relative = path.relative(fs.realpathSync(root), fs.realpathSync(file));
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative) ? file : null;
}

export function externalMediaFileDelete(request: Request): Response {
  const query = new URL(request.url).searchParams;
  const root = query.get('source') === 'managed' ? managedComfyOutputDir() : comfyOutputRoot();
  const file = writableImage(query.get('path') ?? '', root);
  if (!file) return json({ error: '找不到可删除的直出图片' }, 404);
  fs.unlinkSync(file);
  return json({ ok: true }, 200);
}

export function deleteLinkedComfyImages(refs: unknown): string[] {
  if (!Array.isArray(refs) || !refs.length) return ['作业没有可核验的 ComfyUI 原图关联，已保留原图。'];
  const warnings: string[] = [];
  for (const ref of refs) {
    try {
      if (!ref || typeof ref.rel !== 'string' || typeof ref.sha256 !== 'string') throw new Error('原图关联无效');
      const matches = [...new Set([comfyOutputRoot(), managedComfyOutputDir()])]
        .map(root => writableImage(ref.rel, root))
        .filter((file): file is string => file !== null && createHash('sha256').update(fs.readFileSync(file)).digest('hex') === ref.sha256);
      if (matches.length !== 1) throw new Error('未找到唯一且内容一致的原图');
      fs.unlinkSync(matches[0]);
    } catch (error) {
      warnings.push(`${ref?.rel ?? 'ComfyUI 原图'}：${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return warnings;
}

/** GET /media/external/file?path= —— 限定在 output 内。 */
export function externalMediaFileGet(request: Request): Response {
  const url = new URL(request.url);
  const rel = url.searchParams.get("path") ?? "";
  const file = resolveInsideOutput(rel, url.searchParams.get("source") === "managed" ? managedComfyOutputDir() : comfyOutputRoot());
  if (!file) return json({ error: "非法路径" }, 400);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return json({ error: "文件不存在" }, 404);
  const ext = path.extname(file).toLowerCase();
  if (!IMAGE_EXT.has(ext)) return json({ error: "不是图片" }, 400);
  const data = fs.readFileSync(file);
  if (data.byteLength === 0) return json({ error: "空文件" }, 404);
  const type = CONTENT_TYPES[ext] ?? "application/octet-stream";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "no-store",
    },
  });
}
