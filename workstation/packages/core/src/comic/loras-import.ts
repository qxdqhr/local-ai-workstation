import { getCivitaiToken } from '../civitai-token.ts';
import { changeLoraIndex } from "../models/lora-store.ts";
/**
 * 从 Civitai 页面链接导入 LoRA。
 *
 * 两个域名都认（同一套内容，贴哪个都行，漏 https:// 也自动补）：
 *   https://civitai.com/models/12345?modelVersionId=67890
 *   https://civitai.red/models/12345?modelVersionId=67890
 *   /models/12345                     （取最新版本）
 *   /api/download/models/67890        （直接给版本下载页）
 *
 * 做的事：拿元数据 → 下 .safetensors 到 loras 目录 → 下首图当 `<name>.preview.jpg`
 * → 往 scripts/comic/loras.json 里补一条登记（label / baseModels / trigger / note）。
 *
 * 镜像规则：贴 civitai.red 的链接，元数据也从 civitai.red 拿；版本里给的下载地址
 * 是 civitai.com 的，会先换成 civitai.red 再试，连不上再退回原地址。
 *
 * 网络：元数据走「直连 → 代理」，文件走「代理 → 直连」（镜像会 307 到 b2.civitai.com）。
 * 代理按 CIVITAI_PROXY / HTTPS_PROXY / HTTP_PROXY → 本机常见端口（7893 / 7897 /
 * 10808 / 10809 / 7890）的顺序试，谁通谁上。
 */

import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { COMIC_PATHS } from "./paths.ts";
import { lorasWeightDir } from "./loras.ts";

interface CivitaiFile {
  name?: string;
  downloadUrl?: string;
  type?: string;
  sizeKB?: number;
  primary?: boolean;
  metadata?: { format?: string };
  hashes?: { SHA256?: string };
}

interface CivitaiVersion {
  id?: number;
  name?: string;
  baseModel?: string;
  trainedWords?: string[];
  description?: string | null;
  model?: { name?: string; type?: string };
  files?: CivitaiFile[];
  images?: Array<{ url?: string; type?: string }>;
}

export interface ImportedLora {
  name: string;
  label: string;
  bytes: number;
  preview: boolean;
  versionId: number;
  source: string;
}

export interface LoraImportProgress {
  phase: "validating" | "downloading" | "preview" | "completed" | "failed";
  name?: string;
  bytes: number;
  totalBytes?: number;
}

export interface LoraImportJob extends LoraImportProgress {
  id: string;
  url: string;
  result?: ImportedLora;
  error?: string;
}

const importJobs = new Map<string, LoraImportJob>();

/** 校验与下载在宿主继续执行，页面通过任务编号读取进度。 */
export function startLoraImport(input: string): LoraImportJob {
  parseCivitaiUrl(input);
  const url = input.trim();
  for (const job of importJobs.values()) {
    if (job.phase === "completed" || job.phase === "failed") continue;
    if (job.url === url) return { ...job };
    throw new Error("已有 LoRA 正在导入，请等当前下载完成");
  }
  while (importJobs.size >= 50) importJobs.delete(importJobs.keys().next().value!);
  const job: LoraImportJob = { id: randomUUID(), url, phase: "validating", bytes: 0 };
  importJobs.set(job.id, job);
  void importLoraFromCivitai(url, (progress) => Object.assign(job, progress)).then(
    (result) => Object.assign(job, { phase: "completed", bytes: result.bytes, result }),
    (error: unknown) => Object.assign(job, {
      phase: "failed", error: error instanceof Error ? error.message : String(error),
    }),
  );
  return { ...job };
}

export function getLoraImport(id: string): LoraImportJob | undefined {
  const job = importJobs.get(id);
  return job ? { ...job } : undefined;
}



/**
 * 代理候选：环境变量优先，之后挨个试本机常见端口。
 * 这台机器实测能用的是 10808（v2rayN/xray）；7893 只是 Clash 的旧默认值，没在听。
 */
const PROXY_CANDIDATES = resolveProxyCandidates();

function resolveProxyCandidates(): string[] {
  const explicit = [
    process.env.CIVITAI_PROXY,
    process.env.HTTPS_PROXY,
    process.env.https_proxy,
    process.env.HTTP_PROXY,
    process.env.http_proxy,
  ]
    .map((value) => (value ?? "").trim())
    .filter(Boolean);
  const local = [
    "http://127.0.0.1:7893",
    "http://127.0.0.1:7897",
    "http://127.0.0.1:10808",
    "http://127.0.0.1:10809",
    "http://127.0.0.1:7890",
  ];
  return [...new Set([...explicit, ...local])];
}

/** Civitai 的两个门牌，内容同源，贴哪个都认。 */
const CIVITAI_SITES = ["civitai.com", "civitai.red"] as const;
export type CivitaiSite = (typeof CIVITAI_SITES)[number];

/** 从主机名认出是哪个站（www. 之类的子域也算）；不是 Civitai 返回 null。 */
function civitaiSite(hostname: string): CivitaiSite | null {
  const host = hostname.toLowerCase();
  for (const site of CIVITAI_SITES) {
    if (host === site || host.endsWith(`.${site}`)) return site;
  }
  return null;
}

function fail(message: string): never {
  throw new Error(message);
}

/** 解析用户贴的链接，拿到 modelId / versionId，以及贴的是哪个站。 */
export function parseCivitaiUrl(input: string): { modelId?: number; versionId?: number; site: CivitaiSite } {
  const text = input.trim();
  if (!text) fail("链接是空的");
  // civitai.red/models/... 这种漏了协议头的也认。
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    fail("看起来不是完整链接，请贴 https://civitai.com/... 或 https://civitai.red/... 的地址");
  }
  const site = civitaiSite(url.hostname);
  if (!site) fail("只支持 civitai.com / civitai.red 的链接");
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password)
    fail("请使用 http / https 的 Civitai 链接");

  const fromQuery = Number(url.searchParams.get("modelVersionId") ?? "");
  const downloadMatch = /\/api\/download\/models\/(\d+)/i.exec(url.pathname);
  const modelMatch = /\/models\/(\d+)/i.exec(url.pathname);

  if (Number.isInteger(fromQuery) && fromQuery > 0)
    return { versionId: fromQuery, modelId: modelMatch ? Number(modelMatch[1]) : undefined, site };
  if (downloadMatch) return { versionId: Number(downloadMatch[1]), site };
  if (modelMatch) return { modelId: Number(modelMatch[1]), site };
  fail("链接里没找到模型编号（/models/<id> 或 modelVersionId）");
}

/**
 * undici 只装在 packages/plugin（dist/host.js 从那儿的 node_modules 解析），
 * core 自己的 tsconfig 看不到它的类型，所以这里只声明用得到的那一点点。
 */
interface ProxyAgentLike {
  close?: () => Promise<void>;
}
interface UndiciModule {
  ProxyAgent: new (options: { uri: string; connectTimeout?: number }) => ProxyAgentLike;
}

async function pickDispatcher(proxy: string): Promise<ProxyAgentLike | null> {
  try {
    const undici = (await import("undici" as string)) as UndiciModule;
    return new undici.ProxyAgent({ uri: proxy, connectTimeout: 8_000 });
  } catch {
    return null;
  }
}

type Attempt<T> = () => Promise<T>;

/** 依次试，第一个成功的算数；全挂就把最后一个错误抛出去。 */
async function tryInOrder<T>(steps: Array<Attempt<T>>): Promise<T> {
  let lastError: unknown = null;
  for (const step of steps) {
    try {
      return await step();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError ?? "全部失败"));
}

/** 把「某个代理跑一遍」包成一步；代理建不起来就当这一步直接失败。 */
function viaProxy<T>(proxy: string, attempt: (dispatcher: unknown) => Promise<T>): Attempt<T> {
  return async () => {
    const dispatcher = await pickDispatcher(proxy);
    if (!dispatcher) throw new Error(`代理 ${proxy} 起不来（undici 不可用）`);
    try {
      return await attempt(dispatcher);
    } finally {
      await (dispatcher as { close?: () => Promise<void> }).close?.();
    }
  };
}

async function getJson(url: string): Promise<Record<string, unknown>> {
  const attempt = async (dispatcher?: unknown) => {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "local-ai-workstation/1.0" },
      signal: AbortSignal.timeout(20_000),
      ...(dispatcher ? { dispatcher } : {}),
    } as RequestInit);
    if (!response.ok) throw new Error(`Civitai 返回 HTTP ${response.status}`);
    return (await response.json()) as Record<string, unknown>;
  };
  // 元数据：先直连（civitai.red 一般直连就通），不行再挨个代理。
  return await tryInOrder<Record<string, unknown>>([
    () => attempt(),
    ...PROXY_CANDIDATES.map((proxy) => viaProxy(proxy, (dispatcher) => attempt(dispatcher))),
  ]);
}

interface DownloadOptions {
  model?: boolean;
  sha256?: string;
  onProgress?: (bytes: number, totalBytes?: number) => void;
}

/** 下载结束且校验通过才替换正式文件；失败只清理本次临时文件。 */
async function downloadTo(url: string, dest: string, options: DownloadOptions = {}): Promise<DownloadResult> {
  const attempt = async (dispatcher?: unknown) => {
    const response = await fetch(url, {
      headers: { "user-agent": "local-ai-workstation/1.0" },
      redirect: "follow",
      signal: AbortSignal.timeout(options.model ? 30 * 60_000 : 30_000),
      ...(dispatcher ? { dispatcher } : {}),
    } as RequestInit);
    if (response.status === 401) throw new Error('Civitai 认证失败：请在工作站设置的 Civitai 页面配置有效 Token，并确认账号有该模型的下载权限');
    if (!response.ok || !response.body) throw new Error(`下载失败 HTTP ${response.status}`);
    const contentType = response.headers.get("content-type") ?? "";
    if (options.model && /text\/|json|html/i.test(contentType)) {
      await response.body.cancel();
      throw new Error("下载地址返回了网页或错误信息，没有返回 LoRA 文件");
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const tmp = `${dest}.${randomUUID()}.part`;
    let bytes = 0;
    const length = Number(response.headers.get("content-length"));
    const totalBytes = length > 0 && !response.headers.get("content-encoding") ? length : undefined;
    const hash = options.sha256 ? createHash("sha256") : undefined;
    options.onProgress?.(0, totalBytes);
    try {
      const meter = new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          bytes += chunk.length;
          hash?.update(chunk);
          options.onProgress?.(bytes, totalBytes);
          callback(null, chunk);
        },
      });
      await pipeline(Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]), meter, fs.createWriteStream(tmp));
      if (!bytes || (totalBytes !== undefined && bytes !== totalBytes)) throw new Error("下载文件不完整，请重试");
      if (hash && hash.digest("hex").toLowerCase() !== options.sha256!.toLowerCase())
        throw new Error("LoRA 的 SHA256 校验失败，请重试");
      if (options.model) validateSafetensors(tmp);
      fs.renameSync(tmp, dest);
      return { bytes, contentType };
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  };
  // 下文件：镜像把 307 甩到 b2.civitai.com，直连多半不通，所以代理先上、直连兜底。
  return await tryInOrder<DownloadResult>([
    ...PROXY_CANDIDATES.map((proxy) => viaProxy(proxy, (dispatcher) => attempt(dispatcher))),
    () => attempt(),
  ]);
}

/** 防止错误页面、损坏或截断的权重被当作成功下载。 */
function validateSafetensors(file: string): void {
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size;
    const prefix = Buffer.alloc(8);
    if (fs.readSync(fd, prefix, 0, 8, 0) !== 8) fail("LoRA 文件不完整");
    const headerSize = Number(prefix.readBigUInt64LE());
    if (!Number.isSafeInteger(headerSize) || headerSize < 2 || headerSize > 100 * 1024 * 1024 || headerSize + 8 >= size)
      fail("下载文件不是有效的 safetensors 权重");
    const header = Buffer.alloc(headerSize);
    fs.readSync(fd, header, 0, headerSize, 8);
    const tensors = JSON.parse(header.toString("utf8")) as Record<string, { data_offsets?: number[] }>;
    if (!tensors || typeof tensors !== "object" || Array.isArray(tensors)) fail("LoRA 权重头格式不正确");
    const ranges = Object.entries(tensors).filter(([key]) => key !== "__metadata__").map(([, tensor]) => {
      const offsets = tensor?.data_offsets;
      if (!Array.isArray(offsets) || offsets.length !== 2 || !offsets.every(Number.isSafeInteger) || offsets[0] < 0 || offsets[1] < offsets[0])
        fail("LoRA 权重数据范围不正确");
      return offsets;
    }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let end = 0;
    for (const range of ranges) {
      if (range[0] !== end) fail("LoRA 权重数据不连续");
      end = range[1];
    }
    if (!ranges.length || end !== size - headerSize - 8) fail("LoRA 权重数据不完整");
  } finally {
    fs.closeSync(fd);
  }
}

/** 把 civitai.com 的地址换到 civitai.red（只换裸域；image.civitai.com 这种资源域没镜像，不动）。 */
function toMirror(rawUrl: string, site: CivitaiSite): string {
  if (site !== "civitai.red") return rawUrl;
  try {
    const url = new URL(rawUrl);
    if (url.hostname.toLowerCase() !== "civitai.com") return rawUrl;
    url.hostname = "civitai.red";
    return url.toString();
  } catch {
    return rawUrl;
  }
}

/** 下载结果：字节数 + 服务端给的 content-type（预览图靠它决定扩展名）。 */
interface DownloadResult {
  bytes: number;
  contentType: string;
}

/** 依次试几个地址，第一个成功的算数（镜像挂了还能退回原站）。 */
async function downloadFirst(urls: string[], dest: string, options: DownloadOptions): Promise<DownloadResult> {
  let lastError: unknown = null;
  for (const url of new Set(urls)) {
    try {
      return await downloadTo(url, dest, options);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError ?? "下载失败"));
}

/** 预览图该用什么扩展名：先看 content-type，再看地址后缀。 */
function imageExtension(contentType: string, url: string): string {
  const type = contentType.toLowerCase();
  for (const [needle, ext] of [
    ["png", "png"],
    ["webp", "webp"],
    ["avif", "avif"],
    ["gif", "gif"],
    ["jpeg", "jpg"],
    ["jpg", "jpg"],
  ] as const) {
    if (type.includes(needle)) return ext;
  }
  const fromUrl = /\.(jpe?g|png|webp|avif|gif)(?:$|[?#])/i.exec(url);
  return fromUrl ? fromUrl[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
}

const PREVIEW_EXTS = ["jpg", "jpeg", "png", "webp", "gif", "avif"] as const;

/**
 * 触发词：短标签式（角色 LoRA）原样用；整段提示词式（漫画风格 LoRA）只留开头，
 * 别把七八百字塞进人设段。切口落在括号配平后的逗号/句号上。
 */
function triggerFromTrainedWords(words: string[]): string {
  const first = words.map((word) => word.replace(/\s+/g, " ").trim()).find(Boolean) ?? "";
  if (!first) return "";
  const LIMIT = 200;
  if (first.length <= LIMIT) return first;
  const head = first.slice(0, LIMIT);
  let depth = 0;
  let safe = 0;
  for (let index = 0; index < head.length; index += 1) {
    const char = head[index];
    if (char === "(") depth += 1;
    else if (char === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0 && (char === "," || char === "." || char === "。")) safe = index;
  }
  return (safe > 60 ? head.slice(0, safe) : head).trim().replace(/[,.;、。\s]+$/, "");
}

function safeFileName(raw: string): string {
  const base = path.basename(raw).replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim();
  if (!base) fail("Civitai 给的文件名不合法");
  const name = base.replace(/\.(safetensors|ckpt|pt)$/i, "");
  return `${name}.safetensors`;
}

interface LoraCatalog {
  [key: string]: unknown;
  items: Record<string, Record<string, unknown>>;
}

function readLoraCatalog(): LoraCatalog {
  const file = path.join(COMIC_PATHS.scripts, "loras.json");
  if (!fs.existsSync(file)) return { items: {} };
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as LoraCatalog;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
        (parsed.items !== undefined && (!parsed.items || typeof parsed.items !== "object" || Array.isArray(parsed.items))))
      fail("LoRA 清单格式不正确");
    return { ...parsed, items: parsed.items ?? {} };
  } catch {
    fail("LoRA 清单读取失败，请先修复 loras.json 后再导入");
  }
}

function writeLoraCatalog(catalog: LoraCatalog): void {
  const file = path.join(COMIC_PATHS.scripts, "loras.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(tmp, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

/** 主入口：从链接导入一个 LoRA。 */
export async function importLoraFromCivitai(input: string, onProgress?: (progress: LoraImportProgress) => void): Promise<ImportedLora> {
  onProgress?.({ phase: "validating", bytes: 0 });
  readLoraCatalog();
  const { modelId, versionId: directVersion, site } = parseCivitaiUrl(input);
  const base = `https://${site}`;
  let versionId = directVersion;

  if (!versionId && modelId) {
    const model = await getJson(`${base}/api/v1/models/${modelId}`);
    const versions = (model.modelVersions as Array<{ id?: number }> | undefined) ?? [];
    versionId = Number(versions[0]?.id ?? 0);
    if (!versionId) fail("这个模型还没有可用版本");
  }
  if (!versionId) fail("没解析出版本号");

  const version = (await getJson(`${base}/api/v1/model-versions/${versionId}`)) as unknown as CivitaiVersion;
  if (!version.model?.type || !["lora", "locon"].includes(version.model.type.toLowerCase()))
    fail("这个链接不是 LoRA 模型，请选择 LoRA / LoCon");
  const candidates = (version.files ?? []).filter((item) =>
    item.type === "Model" && /\.safetensors$/i.test(item.name ?? "") &&
    (!item.metadata?.format || item.metadata.format.toLowerCase() === "safetensor" || item.metadata.format.toLowerCase() === "safetensors"),
  );
  const file = candidates.find((item) => item.primary) ?? candidates[0];
  if (!file?.downloadUrl) fail("这个版本没有可下载的 safetensors 权重（可能要登录或已下架）");

  const url = new URL(file.downloadUrl);
  const token = getCivitaiToken();
  if (token) url.searchParams.set("token", token);
  const direct = url.toString();
  const name = safeFileName(file.name ?? `${version.model?.name ?? "lora"}-${versionId}.safetensors`);
  const dest = path.join(lorasWeightDir(), name);
  const grab = await downloadFirst([toMirror(direct, site), direct], dest, {
    model: true,
    sha256: file.hashes?.SHA256,
    onProgress: (bytes, totalBytes) => onProgress?.({ phase: "downloading", name, bytes, totalBytes }),
  });
  const bytes = grab.bytes;
  onProgress?.({ phase: "preview", name, bytes });

  let preview = false;
  const images = (version.images ?? []).filter((item) => typeof item.url === "string" && item.url);
  // 首图经常是 mp4（动图示例），要挑一张静态图当预览。
  const image =
    images.find((item) => item.type === "image" && !/\.(mp4|webm)$/i.test(item.url ?? "")) ??
    images.find((item) => !/\.(mp4|webm)$/i.test(item.url ?? ""));
  if (image?.url) {
    const staging = path.join(lorasWeightDir(), `${name}.preview.download`);
    try {
      const shot = await downloadTo(image.url, staging);
      // 扩展名按真实类型给：civitai 的图常有 png 冒充 .jpeg 的。
      const ext = imageExtension(shot.contentType, image.url);
      fs.renameSync(staging, path.join(lorasWeightDir(), `${name}.preview.${ext}`));
      for (const other of PREVIEW_EXTS) {
        if (other === ext) continue;
        const stale = path.join(lorasWeightDir(), `${name}.preview.${other}`);
        if (fs.existsSync(stale)) fs.rmSync(stale, { force: true });
      }
      preview = true;
    } catch {
      if (fs.existsSync(staging)) fs.rmSync(staging, { force: true });
      preview = false;
    }
  }

  const label = `${version.model?.name ?? name}${version.name ? ` · ${version.name}` : ""}`.slice(0, 80);
  const trained = (version.trainedWords ?? []).filter(Boolean);
  const trigger = triggerFromTrainedWords(trained);
  // 触发词是短短几个标签 → 角色 LoRA；是整段漫画提示词 → 风格 LoRA。
  const kind = trigger && (trained[0] ?? "").length <= 60 ? "character" : "style";
  const note = (version.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 240);

  const catalog = readLoraCatalog();
  catalog.items[name] = {
    label,
    kind,
    ...(trigger ? { trigger } : {}),
    baseModels: version.baseModel ? [version.baseModel] : [],
    ...(note ? { note } : {}),
    downloadUrl: input.trim(),
  };
  // Share the management lock; a successful explicit re-import restores registration.
  changeLoraIndex(index => {
    writeLoraCatalog(catalog);
    index.deleted = index.deleted.filter(deleted => deleted !== name);
  });

  return { name, label, bytes, preview, versionId, source: input.trim() };
}
