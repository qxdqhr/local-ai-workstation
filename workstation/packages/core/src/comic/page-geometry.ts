/**
 * 拼页几何（2026-11-22 修订）。
 *
 * 目标：**每一页都一样大**。页面尺寸固定（`layout.json` 的 `page`），
 * 再按「这一页几格 + 用哪种版式」把页面切成格子；每格的像素尺寸反推成
 * 这一格的出图分辨率（×2 超采样，出图后缩回格子大小）。
 *
 * 这样做的原因（用户实际遇到的问题）：
 * 以前每格都按 9:16 出图，再硬塞进版面孔位 —— 2 格左右排时每个孔位只有
 * 0.36 宽，等于把竖图压成细条，另一张根本放不下。现在由**版面**决定单格分辨率，
 * 格子的比例就是出图的比例，不再有"塞不下"。
 *
 * 版式是可扩展的：`PAGE_LAYOUTS` 里加一条即可（真实漫画那种上大下小、斜分格都行），
 * 只要给出 `cols/rows/cells` 网格坐标。
 */
import type { ComicPage, ComicSpec, Layout } from './types.ts';

export interface PageCell {
  x: number;
  y: number;
  w: number;
  h: number;
  /**
   * 不规则分格（2026-12-01）：格子实际可见区域的多边形，页面绝对像素坐标。
   * 给了它，拼页就按多边形遮罩贴图（而不是整块矩形），斜切/梯形分格都靠这个。
   * 矩形信息仍然保留 —— 气泡坐标、出图分辨率、裁剪判断都还按矩形算。
   */
  poly?: Array<[number, number]>;
}

export interface PageLayoutDef {
  id: string;
  label: string;
  cols: number;
  rows: number;
  /** [gridX, gridY, spanW, spanH]，单位是格子 */
  cells: Array<[number, number, number, number]>;
  /**
   * 列/行权重（2026-11-24）：不给就等分。
   * 真漫画的「大格压场」靠这个 —— 比如上格占 2/3 高度，下面两小格各半。
   */
  colWeights?: number[];
  rowWeights?: number[];
  /** 页边距缩放：0.35 约等于「准出血」，默认 1 */
  marginScale?: number;
  /**
   * 不规则分格（2026-12-01）：与 cells 同序，每格给一组多边形顶点（格子内 0~1）。
   * 允许稍微越界（<0 或 >1），这样相邻斜边能互相盖住、不留白缝。
   */
  polys?: Array<Array<[number, number]> | null>;
}

export const PAGE_LAYOUTS: Record<string, PageLayoutDef> = {
  '1': { id: '1', label: '满版一格', cols: 1, rows: 1, cells: [[0, 0, 1, 1]] },
  splash: { id: 'splash', label: '满版出血（窄边距）', cols: 1, rows: 1, cells: [[0, 0, 1, 1]], marginScale: 0.35 },
  '2-v': { id: '2-v', label: '上下两格', cols: 1, rows: 2, cells: [[0, 0, 1, 1], [0, 1, 1, 1]] },
  '2-h': { id: '2-h', label: '左右两格', cols: 2, rows: 1, cells: [[0, 0, 1, 1], [1, 0, 1, 1]] },
  /** 上大下小：上格占 2/3 高度 */
  '2-hero': {
    id: '2-hero',
    label: '上大下小',
    cols: 1,
    rows: 2,
    rowWeights: [2, 1],
    cells: [[0, 0, 1, 1], [0, 1, 1, 1]],
  },
  /** 上小下大：落点格在下（适合「最后一格金句」） */
  '2-hero-down': {
    id: '2-hero-down',
    label: '上小下大',
    cols: 1,
    rows: 2,
    rowWeights: [1, 2],
    cells: [[0, 0, 1, 1], [0, 1, 1, 1]],
  },
  '3-v': { id: '3-v', label: '竖排三格', cols: 1, rows: 3, cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1]] },
  '3-h': { id: '3-h', label: '横排三格', cols: 3, rows: 1, cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]] },
  '3-hero-top': {
    id: '3-hero-top',
    label: '上大格 + 下两格',
    cols: 2,
    rows: 2,
    cells: [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1]],
  },
  /** 左大竖条 + 右两格：动作页常用 */
  '3-hero-left': {
    id: '3-hero-left',
    label: '左大条 + 右两格',
    cols: 3,
    rows: 1,
    colWeights: [2, 1, 1],
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]],
  },
  '3-hero-right': {
    id: '3-hero-right',
    label: '右大条 + 左两格',
    cols: 3,
    rows: 1,
    colWeights: [1, 1, 2],
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]],
  },
  '3-big-middle': {
    id: '3-big-middle',
    label: '中间大格（上下切）',
    cols: 1,
    rows: 3,
    rowWeights: [1, 2, 1],
    cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1]],
  },
  '4': { id: '4', label: '田字四格', cols: 2, rows: 2, cells: [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]] },
  /** 上排两格扁、下排两格高 */
  '4-top-flat': {
    id: '4-top-flat',
    label: '上扁下高四格',
    cols: 2,
    rows: 2,
    rowWeights: [1, 1.6],
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]],
  },
  '4-hero-top': {
    id: '4-hero-top',
    label: '上宽一格 + 下三格',
    cols: 3,
    rows: 2,
    cells: [[0, 0, 3, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]],
  },
  hero4: {
    id: 'hero4',
    label: '大格 + 三小格（田字变体）',
    cols: 2,
    rows: 2,
    rowWeights: [1.5, 1],
    cells: [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1]],
  },
  '6': {
    id: '6',
    label: '六格（三列两行）',
    cols: 3,
    rows: 2,
    cells: [
      [0, 0, 1, 1],
      [1, 0, 1, 1],
      [2, 0, 1, 1],
      [0, 1, 1, 1],
      [1, 1, 1, 1],
      [2, 1, 1, 1],
    ],
  },
  /**
   * 漫画单页「主格 + 三小格 + 底部空镜条」（2026-12-01）。
   * 参考 苍月草汉化组 / X:@zen45013760 那页《记得锁好门窗》：
   *   右侧一个竖长大格贯穿上半到中下部，左列三格切节奏，最底一条横幅做留白/拟声。
   * 4 行 2 列：右列跨前 3 行 = 主格；左列 1/1/1；底行跨两列 = 空镜条。
   */
  'hero-right-strip': {
    id: 'hero-right-strip',
    label: '右大格 + 左三格 + 底条',
    cols: 2,
    rows: 4,
    colWeights: [1.25, 1],
    rowWeights: [1.35, 0.75, 1.35, 0.5],
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [0, 2, 1, 1],
      [1, 0, 1, 3],
      [0, 3, 2, 1],
    ],
  },
  /**
   * 不规则版：右大格 + 左三格 + 底条（2026-12-01）。
   *
   * 参考页里分格不是矩形 —— 左列与右侧主格之间的分隔线是斜的，底部横条也是斜顶。
   * 这里用 polys 给每格一组多边形顶点（格子内 0~1，允许越界），拼页时按多边形遮罩贴图。
   * 相邻斜边故意互相越界 2%~6%，保证不留白缝。
   */
  'skew-hero-strip': {
    id: 'skew-hero-strip',
    label: '不规则 · 右大格 + 左三格 + 斜底条',
    cols: 2,
    rows: 4,
    colWeights: [1.25, 1],
    rowWeights: [1.35, 0.75, 1.35, 0.5],
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [0, 2, 1, 1],
      [1, 0, 1, 3],
      [0, 3, 2, 1],
    ],
    polys: [
      // 左上一格：右缘大幅向下外斜（与主格左缘互为同一条斜线）
      [[0, 0], [1.18, 0], [1.04, 1], [0, 1]],
      // 左中一条：右缘斜度略缓，避免三条斜线完全平行显得呆板
      [[0, 0], [1.12, 0], [1.00, 1], [0, 1]],
      // 左下一格：右下角再削一刀，做出不规则缺口
      [[0, 0], [1.14, 0], [1.04, 0.86], [0.62, 1], [0, 1]],
      // 右侧主格：左缘顶部外扩、底部内收，形成一条从左上到右下的大斜线
      [[-0.16, 0], [1, 0], [1, 1], [0.02, 1]],
      // 底部空镜条：顶边左高右低（斜顶），底边贴页脚
      [[0, 0.38], [1, 0], [1, 1], [0, 1]],
    ],
  },
  '5': {
    id: '5',
    label: '五格（上三 + 下跨二）',
    cols: 3,
    rows: 2,
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [0, 1, 1, 1], [1, 1, 2, 1]],
  },
};

/** 某种格数下可用的版式（顺序即默认优先级）。 */
export function layoutsForCount(count: number): string[] {
  const ids = Object.keys(PAGE_LAYOUTS).filter((id) => PAGE_LAYOUTS[id].cells.length === count);
  // 默认优先：2 格上下（竖屏视频里横图更好看），3 格竖排，4 格田字
  const preferred: Record<number, string[]> = {
    1: ['1', 'splash'],
    2: ['2-v', '2-h', '2-hero', '2-hero-down'],
    3: ['3-v', '3-h', '3-hero-top', '3-hero-left', '3-hero-right', '3-big-middle'],
    4: ['4', '4-top-flat', '4-hero-top', 'hero4'],
    5: ['5', 'hero-right-strip', 'skew-hero-strip'],
    6: ['6'],
  };
  const order = preferred[count] ?? [];
  return [...order.filter((id) => ids.includes(id)), ...ids.filter((id) => !order.includes(id))];
}

export interface PageGeometryConfig {
  pageW: number;
  pageH: number;
  margin: number;
  gap: number;
  band: number;
  /** 每种格数的默认版式；缺省用 layoutsForCount 的第一项 */
  defaults?: Record<string, string>;
  /** 单格出图超采样倍数（默认 2） */
  scale?: number;
}

export const DEFAULT_PAGE_GEOMETRY: PageGeometryConfig = {
  pageW: 1240,
  pageH: 1754,
  margin: 32,
  gap: 18,
  band: 64,
  scale: 2,
};

function even(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

/** 网格坐标 → 页面像素矩形（页内可用区域 = 页面减去 margin 与顶部标题带）。 */
export function computePageCells(config: PageGeometryConfig, layoutId: string): PageCell[] {
  const layout = PAGE_LAYOUTS[layoutId];
  if (!layout) throw new Error(`未知版式 ${layoutId}`);

  // 2026-11-24：支持列/行权重（大格压场）与「准出血」边距
  const margin = Math.max(0, Math.round(config.margin * (layout.marginScale ?? 1)));
  const areaW = config.pageW - margin * 2;
  const areaH = config.pageH - config.band - margin * 2;

  const sized = (total: number, count: number, weights?: number[]) => {
    const usable = total - config.gap * (count - 1);
    const list = weights && weights.length === count ? weights : Array(count).fill(1);
    const sum = list.reduce((acc, value) => acc + value, 0) || count;
    return list.map((weight) => (usable * weight) / sum);
  };

  const cols = sized(areaW, layout.cols, layout.colWeights);
  const rows = sized(areaH, layout.rows, layout.rowWeights);
  const colOffsets = cols.map((_, index) => cols.slice(0, index).reduce((acc, w) => acc + w, 0) + config.gap * index);
  const rowOffsets = rows.map((_, index) => rows.slice(0, index).reduce((acc, h) => acc + h, 0) + config.gap * index);

  return layout.cells.map(([gx, gy, gw, gh], index) => {
    const w = cols.slice(gx, gx + gw).reduce((acc, value) => acc + value, 0) + config.gap * (gw - 1);
    const h = rows.slice(gy, gy + gh).reduce((acc, value) => acc + value, 0) + config.gap * (gh - 1);
    const x = Math.round(margin + colOffsets[gx]);
    const y = Math.round(config.band + margin + rowOffsets[gy]);
    const cellW = Math.round(w);
    const cellH = Math.round(h);
    // 不规则格子：顶点是「格子内 0~1」，转成页面绝对像素
    const polyRaw = layout.polys?.[index];
    const poly = Array.isArray(polyRaw)
      ? polyRaw.map(([u, v]) => [Math.round(x + u * cellW), Math.round(y + v * cellH)] as [number, number])
      : undefined;
    return { x, y, w: cellW, h: cellH, ...(poly ? { poly } : {}) };
  });
}

/**
 * 这一格该用什么分辨率出图。
 *
 * 规则：格子像素 × scale 超采样，但要**夹住**——否则 1 格满版会算出 2368×3292（7.8MP），
 * 8GB 显存直接 OOM，出图时间也翻倍。约束：
 * - 长边 ≤ 1536（够 1080 宽的成片用，再大是浪费）
 * - 短边 ≥ 640（小格也不能糊）
 * - 偶数（libx264 要求）
 */
export function panelCanvasFor(cell: PageCell, scale = 2): [number, number] {
  const MAX_LONG = 1536;
  const MIN_SHORT = 640;
  let w = even(cell.w * scale);
  let h = even(cell.h * scale);
  const long = Math.max(w, h);
  if (long > MAX_LONG) {
    const k = MAX_LONG / long;
    w = even(w * k);
    h = even(h * k);
  }
  const short = Math.min(w, h);
  if (short < MIN_SHORT) {
    const k = MIN_SHORT / short;
    w = even(w * k);
    h = even(h * k);
  }
  return [w, h];
}

export interface PlannedPage {
  page: number;
  layout: string;
  cells: PageCell[];
  /** 每格出图分辨率（按 cells 顺序对应 pages[].panels） */
  canvases: Array<[number, number]>;
}

/**
 * 为一组页规划版式与单格画布。
 *
 * 规则：
 * - 页上显式写了 `layout` 且格数匹配 → 用它
 * - 否则用 `defaults[格数]`，再否则 `layoutsForCount` 第一项
 * - 格子数必须等于面板数，否则报错（不静默糊）
 */
export function planPages(
  pages: ComicPage[],
  config: PageGeometryConfig = DEFAULT_PAGE_GEOMETRY,
): PlannedPage[] {
  return pages.map((page) => {
    const count = page.panels.length;
    const wanted = (page as { layout?: string }).layout?.trim();
    const candidates = layoutsForCount(count);
    let layoutId = '';
    if (wanted && PAGE_LAYOUTS[wanted] && PAGE_LAYOUTS[wanted].cells.length === count) layoutId = wanted;
    else if (config.defaults?.[String(count)]) layoutId = config.defaults[String(count)];
    else layoutId = candidates[0];
    if (!PAGE_LAYOUTS[layoutId]) {
      throw new Error(`第 ${page.page} 页 ${count} 格没有可用版式（可用：${candidates.join(', ') || '无'}）`);
    }
    const cells = computePageCells(config, layoutId);
    return {
      page: page.page,
      layout: layoutId,
      cells,
      canvases: cells.map((cell) => panelCanvasFor(cell, config.scale ?? 2)),
    };
  });
}

/** 把规划结果写回 spec：pages[].layout / pages[].cells + panels[].canvas。 */
export function applyPagePlan(spec: ComicSpec, plans: PlannedPage[]): ComicSpec {
  const canvasById = new Map<string, [number, number]>();
  const pages = spec.pages.map((page) => {
    const plan = plans.find((item) => item.page === page.page);
    if (!plan) return page;
    page.panels.forEach((id, index) => {
      const canvas = plan.canvases[index];
      if (canvas) canvasById.set(id, canvas);
    });
    return { ...page, layout: plan.layout, cells: plan.cells } as ComicPage;
  });
  const panels = spec.panels.map((panel) => {
    const canvas = canvasById.get(panel.id);
    if (!canvas) return panel;
    return { ...panel, canvas: { width: canvas[0], height: canvas[1] } };
  });
  return { ...spec, pages, panels };
}


/** 从项目的 layout.json 取页面几何配置（缺字段走默认）。 */
export function geometryFromLayout(layout: Layout | null | undefined): PageGeometryConfig {
  const page = layout?.page;
  return {
    pageW: page?.width ?? DEFAULT_PAGE_GEOMETRY.pageW,
    pageH: page?.height ?? DEFAULT_PAGE_GEOMETRY.pageH,
    margin: layout?.margin ?? DEFAULT_PAGE_GEOMETRY.margin,
    gap: layout?.gap ?? DEFAULT_PAGE_GEOMETRY.gap,
    band: layout?.caption_band ?? DEFAULT_PAGE_GEOMETRY.band,
    defaults: layout?.defaults ?? DEFAULT_PAGE_GEOMETRY.defaults,
    scale: DEFAULT_PAGE_GEOMETRY.scale,
  };
}

/** 一步到位：读 spec.pages + layout → 写回 pages[].layout/cells 与 panels[].canvas。 */
export function planProjectPages(spec: ComicSpec, layout: Layout | null | undefined): ComicSpec {
  const config = geometryFromLayout(layout);
  return applyPagePlan(spec, planPages(spec.pages, config));
}
