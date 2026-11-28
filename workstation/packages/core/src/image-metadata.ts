/**
 * 单次生成产物元数据：侧车 JSON + PNG 内嵌文本块（ws.* 与 A1111 parameters）。
 * 生成完立即写入；失败只记日志，不抛出到作业层。
 */

import fs from "node:fs";
import path from "node:path";
import type { Job } from "./types.ts";
import type { LoraSpec, SamplingConfig } from "./comic/types.ts";

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/** iTXt：UTF-8、无压缩。 */
function iTxtChunk(keyword: string, text: string): Buffer {
  const keywordBuf = Buffer.from(keyword, "latin1");
  const textBuf = Buffer.from(text, "utf8");
  const data = Buffer.concat([
    keywordBuf,
    Buffer.from([0]),
    Buffer.from([0]), // compression flag
    Buffer.from([0]), // compression method
    Buffer.from([0]), // empty language tag
    Buffer.from([0]), // empty translated keyword
    textBuf,
  ]);
  return pngChunk("iTXt", data);
}

/** tEXt：keyword\\0text，parameters 用 A1111 惯例的 tEXt。 */
function tExtChunk(keyword: string, text: string): Buffer {
  const data = Buffer.concat([Buffer.from(keyword, "latin1"), Buffer.from([0]), Buffer.from(text, "utf8")]);
  return pngChunk("tEXt", data);
}

export interface ImageMetadataLora {
  name: string;
  kind: string;
  strength_model: number;
  strength_clip: number;
  strengthSource?: "policy" | "hint";
  trigger?: string;
}

export interface ImageOutputMetadata {
  schema: 1;
  jobId: string;
  type: "image";
  createdAt: string;
  prompt: { positive: string; negative: string };
  image: { file: string; width: number; height: number; seed: number };
  model: { modelVersion: string; mode: string; denoise: number | null };
  loras: ImageMetadataLora[];
  random: {
    promptSources?: Record<string, { id: string; revision: number; name: string }>;
    loraSources?: ImageMetadataLora[];
  };
  sources: { app: string; version: string };
  sampling?: Partial<SamplingConfig>;
}

export interface WriteImageMetadataOptions {
  job: Job;
  imagePath: string;
  fileName: string;
  seed: number;
  width: number;
  height: number;
  mode: string;
  denoise?: number;
  modelVersion: string;
  sampling?: Partial<SamplingConfig>;
  onError?: (message: string) => void;
}

function buildLorasMeta(job: Job): ImageMetadataLora[] {
  const loras = ((job.input.loras as LoraSpec[] | undefined) ?? []).filter((l) => l.enabled !== false);
  const randomRaw = job.input.randomLoraSources;
  const randomByName = new Map<string, ImageMetadataLora>();
  if (Array.isArray(randomRaw)) {
    for (const item of randomRaw) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      if (typeof row.name !== "string" || !row.name) continue;
      randomByName.set(row.name, {
        name: row.name,
        kind: typeof row.kind === "string" ? row.kind : "other",
        strength_model: Number(row.strength_model),
        strength_clip: Number(row.strength_clip),
        ...(row.strengthSource === "policy" || row.strengthSource === "hint"
          ? { strengthSource: row.strengthSource }
          : {}),
        trigger: typeof row.trigger === "string" ? row.trigger : "",
      });
    }
  }
  return loras.map((l) => {
    const fromRandom = randomByName.get(l.name);
    if (fromRandom) return { ...fromRandom, trigger: l.trigger ?? fromRandom.trigger ?? "" };
    return {
      name: l.name,
      kind: "other",
      strength_model: l.strength_model,
      strength_clip: l.strength_clip,
      trigger: l.trigger ?? "",
    };
  });
}

export function buildImageOutputMetadata(opts: WriteImageMetadataOptions): ImageOutputMetadata {
  const { job, fileName, seed, width, height, mode, denoise, modelVersion, sampling } = opts;
  const positive = String(job.input.positive ?? "");
  const negative = String(job.input.negative ?? "");
  const randomPromptSources = job.input.randomPromptSources as
    | Record<string, { id: string; revision: number; name: string }>
    | undefined;
  const lorasMeta = buildLorasMeta(job);
  const randomLoraRaw = job.input.randomLoraSources;
  const randomLoraSources =
    Array.isArray(randomLoraRaw) && randomLoraRaw.length
      ? randomLoraRaw.map((item) => {
          const row = item as Record<string, unknown>;
          return {
            name: String(row.name ?? ""),
            kind: String(row.kind ?? "other"),
            strength_model: Number(row.strength_model),
            strength_clip: Number(row.strength_clip),
            ...(row.strengthSource === "policy" || row.strengthSource === "hint"
              ? { strengthSource: row.strengthSource as "policy" | "hint" }
              : {}),
            trigger: typeof row.trigger === "string" ? row.trigger : "",
          } satisfies ImageMetadataLora;
        })
      : undefined;
  const meta: ImageOutputMetadata = {
    schema: 1,
    jobId: job.id,
    type: "image",
    createdAt: new Date().toISOString(),
    prompt: { positive, negative },
    image: { file: fileName, width, height, seed },
    model: {
      modelVersion,
      mode,
      denoise: denoise == null || !Number.isFinite(denoise) ? null : denoise,
    },
    loras: lorasMeta,
    random: {
      ...(randomPromptSources ? { promptSources: randomPromptSources } : {}),
      ...(randomLoraSources ? { loraSources: randomLoraSources } : {}),
    },
    sources: { app: "local-ai-workstation", version: "1" },
  };
  if (sampling) meta.sampling = sampling;
  return meta;
}

function buildA1111Parameters(meta: ImageOutputMetadata): string {
  const lines: string[] = [meta.prompt.positive];
  if (meta.prompt.negative) lines.push(`Negative prompt: ${meta.prompt.negative}`);
  const parts: string[] = [];
  const steps = meta.sampling?.steps;
  const sampler = meta.sampling?.sampler_name;
  const cfg = meta.sampling?.cfg;
  if (steps != null) parts.push(`Steps: ${steps}`);
  if (sampler) parts.push(`Sampler: ${sampler}`);
  if (cfg != null) parts.push(`CFG scale: ${cfg}`);
  parts.push(`Seed: ${meta.image.seed}`);
  parts.push(`Size: ${meta.image.width}x${meta.image.height}`);
  if (meta.model.modelVersion) parts.push(`Model: ${meta.model.modelVersion}`);
  if (parts.length) lines.push(parts.join(", "));
  return lines.join("\n");
}

function buildWsMeta(meta: ImageOutputMetadata): string {
  return JSON.stringify({
    jobId: meta.jobId,
    seed: meta.image.seed,
    modelVersion: meta.model.modelVersion,
    mode: meta.model.mode,
    width: meta.image.width,
    height: meta.image.height,
  });
}

function sidecarPath(imagePath: string): string {
  const base = path.basename(imagePath, path.extname(imagePath));
  return path.join(path.dirname(imagePath), `${base}.json`);
}

export function writeSidecarJson(meta: ImageOutputMetadata, imagePath: string): void {
  const dest = sidecarPath(imagePath);
  fs.writeFileSync(dest, JSON.stringify(meta, null, 2), "utf8");
}

/** 第一个 IDAT 的起始偏移（chunk length 字段处）。文本元数据必须插在此之前，PIL 等库才读得到。 */
function firstIdatOffset(data: Buffer): number {
  let offset = 8;
  while (offset + 8 <= data.length) {
    const len = data.readUInt32BE(offset);
    const type = data.toString("ascii", offset + 4, offset + 8);
    if (type === "IDAT") return offset;
    if (type === "IEND") break;
    offset += 12 + len;
  }
  throw new Error("PNG 缺少 IDAT");
}

/** 列出 PNG chunk 类型序列，供验收与单测用。 */
export function listPngChunkTypes(filePath: string): string[] {
  const data = fs.readFileSync(filePath);
  if (data.length < 8 || !data.subarray(0, 8).equals(PNG_SIG)) return [];
  const types: string[] = [];
  let offset = 8;
  while (offset + 8 <= data.length) {
    const len = data.readUInt32BE(offset);
    const type = data.toString("ascii", offset + 4, offset + 8);
    types.push(type);
    if (type === "IEND") break;
    offset += 12 + len;
  }
  return types;
}

export function embedPngMetadata(imagePath: string, meta: ImageOutputMetadata): void {
  const data = fs.readFileSync(imagePath);
  if (data.length < 8 || !data.subarray(0, 8).equals(PNG_SIG)) throw new Error("不是 PNG");

  const idat = firstIdatOffset(data);
  const parameters = buildA1111Parameters(meta);
  const chunks = [
    iTxtChunk("ws.positive", meta.prompt.positive),
    iTxtChunk("ws.negative", meta.prompt.negative),
    iTxtChunk("ws.seed", String(meta.image.seed)),
    iTxtChunk("ws.jobId", meta.jobId),
    iTxtChunk("ws.meta", buildWsMeta(meta)),
    tExtChunk("parameters", parameters),
  ];
  const inserted = Buffer.concat([data.subarray(0, idat), ...chunks, data.subarray(idat)]);
  fs.writeFileSync(imagePath, inserted);
}

/** 写入侧车 JSON；PNG 额外内嵌文本块。失败不抛出。 */
export function writeImageOutputMetadata(opts: WriteImageMetadataOptions): void {
  const logError = opts.onError ?? (() => {});
  try {
    const meta = buildImageOutputMetadata(opts);
    writeSidecarJson(meta, opts.imagePath);
    const ext = path.extname(opts.imagePath).toLowerCase();
    if (ext === ".png") embedPngMetadata(opts.imagePath, meta);
  } catch (err) {
    logError(err instanceof Error ? err.message : String(err));
  }
}

/** 读取 PNG 文本块（tEXt / iTXt / zTXt），按 keyword 匹配。 */
export function readPngTextByKeyword(filePath: string, keyword: string): string | null {
  let fd: number | null = null;
  try {
    fd = fs.openSync(filePath, "r");
    const sig = Buffer.alloc(8);
    if (fs.readSync(fd, sig, 0, 8, 0) !== 8 || !sig.equals(PNG_SIG)) return null;
    let offset = 8;
    const header = Buffer.alloc(8);
    const MAX_CHUNK = 32 * 1024 * 1024;
    for (;;) {
      if (fs.readSync(fd, header, 0, 8, offset) < 8) return null;
      const len = header.readUInt32BE(0);
      const type = header.toString("ascii", 4, 8);
      offset += 8;
      if (len < 0 || len > MAX_CHUNK) return null;
      if (type === "IEND") return null;
      if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
        const chunkData = Buffer.alloc(len);
        if (fs.readSync(fd, chunkData, 0, len, offset) !== len) return null;
        const decoded = decodePngTextChunk(type, chunkData);
        if (decoded?.keyword === keyword) return decoded.value;
      }
      offset += len + 4;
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

function decodePngTextChunk(type: string, data: Buffer): { keyword: string; value: string } | null {
  const nul = data.indexOf(0);
  if (nul <= 0) return null;
  const keyword = data.toString("latin1", 0, nul);
  if (type === "tEXt") return { keyword, value: data.toString("utf8", nul + 1) };
  if (type === "iTXt") {
    if (nul + 2 > data.length) return null;
    let p = nul + 3; // compression flag + method
    const langEnd = data.indexOf(0, p);
    if (langEnd < 0) return null;
    p = langEnd + 1;
    const transEnd = data.indexOf(0, p);
    if (transEnd < 0) return null;
    return { keyword, value: data.toString("utf8", transEnd + 1) };
  }
  return null;
}

/** 最小合法 PNG（1×1），供单测用。 */
export function minimalPngBuffer(): Buffer {
  // 标准 1x1 透明 PNG
  return Buffer.from(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a4944415408d76360000002000101e221bc330000000049454e44ae426082",
    "hex",
  );
}