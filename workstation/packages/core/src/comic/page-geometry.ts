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
}

export interface PageLayoutDef {
  id: string;
  label: string;
  cols: number;
  rows: number;
  /** [gridX, gridY, spanW, spanH]，单位是格子 */
  cells: Array<[number, number, number, number]>;
}

export const PAGE_LAYOUTS: Record<string, PageLayoutDef> = {
  '1': { id: '1', label: '满版一格', cols: 1, rows: 1, cells: [[0, 0, 1, 1]] },
  '2-v': { id: '2-v', label: '上下两格', cols: 1, rows: 2, cells: [[0, 0, 1, 1], [0, 1, 1, 1]] },
  '2-h': { id: '2-h', label: '左右两格', cols: 2, rows: 1, cells: [[0, 0, 1, 1], [1, 0, 1, 1]] },
  '3-v': { id: '3-v', label: '竖排三格', cols: 1, rows: 3, cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1]] },
  '3-h': { id: '3-h', label: '横排三格', cols: 3, rows: 1, cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]] },
  '4': { id: '4', label: '田字四格', cols: 2, rows: 2, cells: [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]] },
  'hero-top': { id: 'hero-top', label: '上大一格 + 下两格', cols: 2, rows: 2, cells: [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1]] },
};

/** 某种格数下可用的版式（顺序即默认优先级）。 */
export function layoutsForCount(count: number): string[] {
  const ids = Object.keys(PAGE_LAYOUTS).filter((id) => PAGE_LAYOUTS[id].cells.length === count);
  // 默认优先：2 格上下（竖屏视频里横图更好看），3 格竖排，4 格田字
  const preferred: Record<number, string[]> = { 2: ['2-v', '2-h'], 3: ['3-v', '3-h'], 4: ['4', 'hero-top'] };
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
  const areaW = config.pageW - config.margin * 2;
  const areaH = config.pageH - config.band - config.margin * 2;
  const cellW = (areaW - config.gap * (layout.cols - 1)) / layout.cols;
  const cellH = (areaH - config.gap * (layout.rows - 1)) / layout.rows;
  return layout.cells.map(([gx, gy, gw, gh]) => ({
    x: Math.round(config.margin + gx * (cellW + config.gap)),
    y: Math.round(config.band + config.margin + gy * (cellH + config.gap)),
    w: Math.round(cellW * gw + config.gap * (gw - 1)),
    h: Math.round(cellH * gh + config.gap * (gh - 1)),
  }));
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
