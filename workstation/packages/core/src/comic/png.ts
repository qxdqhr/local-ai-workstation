/**
 * 极小的 PNG 解码器（只做 drift 需要的事）
 *
 * 为什么自己写而不用 sharp / canvas：
 *   drift 只需要「读像素、算色相统计」。为此拉一个原生依赖不值得，
 *   而 PNG 的解压与反滤波都是确定性的、有明确规范的活。
 *
 * 支持范围：8-bit、非隔行、color type 2(RGB) / 6(RGBA) / 0(灰) / 4(灰+A)。
 * 我们的图全部来自 ComfyUI 的 SaveImage（8-bit RGB 非隔行）。
 * 超出范围会明确报错，不会静默给错数。
 *
 * 依赖：node:zlib（内置）。
 */

import fs from "node:fs";
import zlib from "node:zlib";

export interface RgbImage {
  width: number;
  height: number;
  /** 长度 = width*height*3，RGB 顺序 */
  data: Uint8Array;
}

export class PngError extends Error {}

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** 每像素通道数 -> PNG 规范里的「每像素字节数」 */
function channelsFor(colorType: number): number {
  switch (colorType) {
    case 0:
      return 1; // 灰度
    case 2:
      return 3; // RGB
    case 4:
      return 2; // 灰度 + alpha
    case 6:
      return 4; // RGBA
    default:
      throw new PngError(`不支持的 PNG color type ${colorType}（调色板/16-bit 未实现）`);
  }
}

/** Paeth 预测器（PNG 规范的 filter type 4） */
function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

export function decodePng(file: string): RgbImage {
  const raw = fs.readFileSync(file);
  if (raw.length < 8 || !raw.subarray(0, 8).equals(SIGNATURE)) {
    throw new PngError(`不是 PNG 文件: ${file}`);
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  let bitDepth = 0;
  let interlace = 0;
  const idat: Buffer[] = [];

  while (offset + 8 <= raw.length) {
    const length = raw.readUInt32BE(offset);
    const type = raw.toString("ascii", offset + 4, offset + 8);
    const body = raw.subarray(offset + 8, offset + 8 + length);
    if (body.length < length) throw new PngError(`PNG 块 ${type} 被截断`);

    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      bitDepth = body[8];
      channels = channelsFor(body[9]);
      interlace = body[12];
    } else if (type === "IDAT") {
      idat.push(Buffer.from(body));
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length; // 长度 + 类型 + 数据 + CRC
  }

  if (!width || !height) throw new PngError(`PNG 缺 IHDR: ${file}`);
  if (bitDepth !== 8) throw new PngError(`只支持 8-bit PNG，实际 ${bitDepth}-bit`);
  if (interlace !== 0) throw new PngError("不支持隔行(Adam7) PNG");
  if (!idat.length) throw new PngError(`PNG 没有 IDAT: ${file}`);

  const inflated = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  if (inflated.length < (stride + 1) * height) {
    throw new PngError("PNG 像素数据不完整");
  }

  // 逐行反滤波。cur 是上一行，line 是当前行（先原样拷贝，再就地反滤波）
  const pixels = Buffer.alloc(stride * height);
  let prev = Buffer.alloc(stride);
  let pos = 0;

  for (let y = 0; y < height; y++) {
    const filter = inflated[pos++];
    const line = pixels.subarray(y * stride, (y + 1) * stride);
    inflated.copy(line, 0, pos, pos + stride);
    pos += stride;

    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? line[i - channels] : 0; // 左边
      const b = prev[i]; // 上一行同列
      const c = i >= channels ? prev[i - channels] : 0; // 左上的
      let value = line[i];
      switch (filter) {
        case 0:
          break;
        case 1:
          value = (value + a) & 0xff;
          break;
        case 2:
          value = (value + b) & 0xff;
          break;
        case 3:
          value = (value + ((a + b) >> 1)) & 0xff;
          break;
        case 4:
          value = (value + paeth(a, b, c)) & 0xff;
          break;
        default:
          throw new PngError(`未知 PNG filter type ${filter}（第 ${y} 行）`);
      }
      line[i] = value;
    }
    prev = line;
  }

  // 统一成 RGB
  if (channels === 3) {
    return { width, height, data: new Uint8Array(pixels) };
  }
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0, j = 0; i < width * height; i++, j += channels) {
    if (channels === 1) {
      rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = pixels[j];
    } else if (channels === 2) {
      rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = pixels[j];
    } else {
      rgb[i * 3] = pixels[j];
      rgb[i * 3 + 1] = pixels[j + 1];
      rgb[i * 3 + 2] = pixels[j + 2];
    }
  }
  return { width, height, data: rgb };
}

/**
 * 只读 PNG 尺寸（2026-11-25）：拼页前对账用，不解像素——33 格里有 12 格是全尺寸图，
 * 全解码太慢。签名 + 第一个 IHDR 就够。
 */
export function readPngInfo(file: string): { width: number; height: number } {
  const buffer = Buffer.alloc(33);
  const fd = fs.openSync(file, "r");
  try {
    if (fs.readSync(fd, buffer) < buffer.length) throw new PngError(`PNG 太短: ${file}`);
  } finally {
    fs.closeSync(fd);
  }
  if (!buffer.subarray(0, 8).equals(SIGNATURE)) throw new PngError(`不是 PNG: ${file}`);
  const length = buffer.readUInt32BE(8);
  const type = buffer.toString("ascii", 12, 16);
  if (type !== "IHDR" || length < 8) throw new PngError(`PNG 缺 IHDR: ${file}`);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}
