import type { RgbImage } from './png.ts';
import type { BubbleKind } from './types.ts';

/**
 * 气泡自动排布（2026-11-26）。
 *
 * 用户的问题：气泡压住人物主体。标准漫画的做法是——
 * 优先占「画面安静的地方」（天空、墙面、留白），避开脸与手；
 * 同一格多个气泡按阅读顺序从右上/左上往下排，互不重叠。
 *
 * 这里不引入 AI：把画面切成网格算「细节密度」（相邻像素亮度差），
 * 细节高的地方＝人物/线条密集，气泡就往细节低的地方放。
 */

export interface BubbleBox {
  at: [number, number];
  size: [number, number];
  tail?: [number, number];
}

interface InkMap {
  cols: number;
  rows: number;
  /** 0~1，越大越"热闹" */
  density: number[];
}

const GRID = 16;

/** 把画面压成 GRID×GRID 的"细节密度"图 */
export function inkMap(image: RgbImage): InkMap {
  const cols = GRID;
  const rows = GRID;
  const cellW = Math.max(1, Math.floor(image.width / cols));
  const cellH = Math.max(1, Math.floor(image.height / rows));
  const density: number[] = [];
  for (let gy = 0; gy < rows; gy += 1) {
    for (let gx = 0; gx < cols; gx += 1) {
      let sum = 0;
      let count = 0;
      const x0 = gx * cellW;
      const y0 = gy * cellH;
      for (let y = y0; y < Math.min(y0 + cellH, image.height); y += 2) {
        for (let x = x0; x < Math.min(x0 + cellW, image.width); x += 2) {
          const i = (y * image.width + x) * 3;
          const luma = 0.299 * image.data[i] + 0.587 * image.data[i + 1] + 0.114 * image.data[i + 2];
          const ix = (y * image.width + Math.min(x + 2, image.width - 1)) * 3;
          const iy = (Math.min(y + 2, image.height - 1) * image.width + x) * 3;
          const dx = Math.abs(luma - (0.299 * image.data[ix] + 0.587 * image.data[ix + 1] + 0.114 * image.data[ix + 2]));
          const dy = Math.abs(
            luma - (0.299 * image.data[iy] + 0.587 * image.data[iy + 1] + 0.114 * image.data[iy + 2]),
          );
          sum += Math.min(255, dx + dy);
          count += 1;
        }
      }
      density.push(count ? sum / count / 255 : 0);
    }
  }
  return { cols, rows, density };
}

/** 估个气泡尺寸：字多就宽一点、行多就高一点 */
export function estimateBox(text: string, kind: BubbleKind): { w: number; h: number } {
  const chars = [...text.replace(/\s+/g, '')].length;
  // 竖版格子偏窄，宽一点就要包住人；这里按"每行 9~12 个字"折算
  const perLine = chars <= 12 ? 7 : chars <= 26 ? 9 : 11;
  const lines = Math.max(1, Math.ceil(chars / perLine));
  const w = Math.min(0.72, Math.max(0.34, 0.2 + chars * 0.014));
  const h = Math.min(0.46, Math.max(0.12, lines * 0.075 + 0.06));
  const scale = kind === 'narration' ? 0.9 : 1;
  return { w: w * scale, h: h * scale };
}

/** 候选位置：标准漫画的常用落点 + 上下中缝 */
const SLOTS: Array<[number, number]> = [
  [0.06, 0.04], // 左上
  [0.94, 0.04], // 右上（第一顺位通常是它，东亚漫画从右读）
  [0.06, 0.5], // 左中
  [0.94, 0.5], // 右中
  [0.06, 0.94], // 左下
  [0.94, 0.94], // 右下
  [0.5, 0.04], // 上中
  [0.5, 0.94], // 下中
];

function densityIn(map: InkMap, at: [number, number], size: [number, number]): number {
  const x0 = Math.max(0, Math.floor((at[0] - size[0] / 2) * map.cols));
  const x1 = Math.min(map.cols - 1, Math.ceil((at[0] + size[0] / 2) * map.cols));
  const y0 = Math.max(0, Math.floor((at[1] - size[1] / 2) * map.rows));
  const y1 = Math.min(map.rows - 1, Math.ceil((at[1] + size[1] / 2) * map.rows));
  let sum = 0;
  let count = 0;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      sum += map.density[y * map.cols + x] ?? 0;
      count += 1;
    }
  }
  return count ? sum / count : 0;
}

export interface PlaceInput {
  text: string;
  kind: BubbleKind;
}

/**
 * 给一格里的若干气泡排位置。
 * 返回的 at/size 是「格子内 0~1」的左下角坐标+宽高，和 spec 里的语义一致。
 */
export function placeBubbles(
  map: InkMap,
  bubbles: PlaceInput[],
  opts?: { reserved?: Array<{ at: [number, number]; size: [number, number] }> },
): BubbleBox[] {
  const used: Array<{ at: [number, number]; size: [number, number] }> = [...(opts?.reserved ?? [])];
  const out: BubbleBox[] = [];

  for (const bubble of bubbles) {
    const { w, h } = estimateBox(bubble.text, bubble.kind);
    let best: { at: [number, number]; size: [number, number]; score: number } | null = null;

    for (const [cx, cy] of SLOTS) {
      // 槽位是"中心"，换成左上角；贴边留 2% 余量
      const left = Math.min(1 - w - 0.02, Math.max(0.02, cx - w / 2));
      const top = Math.min(1 - h - 0.02, Math.max(0.02, cy - h / 2));
      const at: [number, number] = [left, top];
      const size: [number, number] = [w, h];

      // ① 越安静越好（细节密度低）
      const quiet = 1 - densityIn(map, [left + w / 2, top + h / 2], size);
      // ② 不许和已有气泡重叠
      let overlap = 0;
      for (const box of used) {
        const ix = Math.max(0, Math.min(left + w, box.at[0] + box.size[0]) - Math.max(left, box.at[0]));
        const iy = Math.max(0, Math.min(top + h, box.at[1] + box.size[1]) - Math.max(top, box.at[1]));
        overlap += ix * iy;
      }
      // ③ 旁白/内心偏下、对白偏上（对白优先贴近说话的人所在的上半部）
      const preferTop = bubble.kind === 'narration' ? 0.35 : 1;
      const vertical = top < 0.5 ? 1 : preferTop === 1 ? 0.85 : 0.55;
      const score = quiet * 1.0 + vertical * 0.25 - overlap * 12;

      if (!best || score > best.score) best = { at, size, score };
    }

    const chosen = best ?? { at: [0.06, 0.06] as [number, number], size: [w, h] };
    used.push({ at: chosen.at, size: chosen.size });
    out.push({ at: chosen.at, size: chosen.size });
  }
  return out;
}
