/**
 * 排版（2026-11-23）：把「每页几格、用哪种版式」变成可以先定的一步。
 *
 * 背景：流程顺序一直是「先版式 → 再按格子分辨率出图 → 再拼页」，
 * 但版式以前完全由代码自动推（按写稿给的格数套默认模板），界面上没有入口。
 * 这个模块提供"改每页格数/版式 → 重算 cells 与每格分辨率"的能力，
 * 并明确告诉调用方：哪些格因为比例变了需要重出图。
 */
import fs from 'node:fs';
import { loadSpec } from './spec.ts';
import { loadLayout } from './spec.ts';
import { planProjectPages, computePageCells, panelCanvasFor, geometryFromLayout, PAGE_LAYOUTS, layoutsForCount } from './page-geometry.ts';
import type { ComicSpec, Layout } from './types.ts';

export interface PagePlanInput {
  /** 逐页格数（顺序即页面顺序）；合计必须等于面板总数 */
  counts: number[];
  /** 逐页版式（可选，省略则按格数取默认） */
  layouts?: Array<string | null>;
}

export interface PagePlanResult {
  ok: boolean;
  /** 重排后每页的格数与版式 */
  pages: Array<{ page: number; count: number; layout: string; panels: string[] }>;
  /** 因为格子比例变化，建议重出的面板 */
  needRegen: string[];
  /** 说明（给人看） */
  notes: string[];
}

function aspect(width?: number, height?: number): number | null {
  if (!width || !height) return null;
  return width / height;
}

/**
 * 按给定的逐页格数重排所有面板，并重算版式与每格出图分辨率。
 * 只写 comic.json，不动任何图片 —— 需要重出图的格由调用方决定怎么跑。
 */
export function applyPagePlanCounts(specPath: string, input: PagePlanInput): PagePlanResult {
  const { spec } = loadSpec(specPath);
  const layout = loadLayout(specPath);
  const flat: string[] = spec.pages.flatMap((page) => page.panels);
  const counts = input.counts.map((n) => Math.max(1, Math.min(5, Math.round(Number(n) || 1))));
  const total = counts.reduce((sum, n) => sum + n, 0);
  const notes: string[] = [];

  if (flat.length !== total) {
    return {
      ok: false,
      pages: [],
      needRegen: [],
      notes: [`格数合计 ${total} 与现有面板数 ${flat.length} 不一致，先改到相等再应用`],
    };
  }

  // 旧比例（判断哪些格需要重出）
  const oldAspect = new Map<string, number | null>();
  for (const panel of spec.panels) {
    oldAspect.set(panel.id, aspect(panel.canvas?.width, panel.canvas?.height) ?? aspect(layout.page?.width, layout.page?.height));
  }

  // 重排页面
  let cursor = 0;
  const pages = counts.map((count, index) => {
    const panels = flat.slice(cursor, cursor + count);
    cursor += count;
    const wanted = (input.layouts?.[index] ?? '').trim();
    const candidates = layoutsForCount(count);
    const chosen =
      wanted && PAGE_LAYOUTS[wanted] && PAGE_LAYOUTS[wanted].cells.length === count
        ? wanted
        : (layout.defaults?.[String(count)] ?? candidates[0]);
    if (wanted && chosen !== wanted) notes.push(`第 ${index + 1} 页：版式 ${wanted} 不适用于 ${count} 格，改用 ${chosen}`);
    const old = spec.pages[index];
    return {
      page: index + 1,
      panels,
      layout: chosen,
      ...(old?.caption ? { caption: old.caption } : {}),
      ...(old?.dialogue ? { dialogue: old.dialogue } : {}),
      ...(old?.reference ? { reference: old.reference } : {}),
    };
  });

  const rebuilt = { ...spec, pages } as ComicSpec;
  const planned = planProjectPages(rebuilt, layout);

  // 新比例 → 需要重出的格
  const needRegen: string[] = [];
  const byId = new Map(planned.panels.map((panel) => [panel.id, panel]));
  for (const [id, before] of oldAspect) {
    const after = aspect(byId.get(id)?.canvas?.width, byId.get(id)?.canvas?.height);
    if (before && after && Math.abs(before - after) / before > 0.02) needRegen.push(id);
  }

  fs.writeFileSync(specPath, `${JSON.stringify(planned, null, 1)}
`, 'utf8');

  return {
    ok: true,
    pages: planned.pages.map((page) => ({
      page: page.page,
      count: page.panels.length,
      layout: page.layout ?? '',
      panels: page.panels,
    })),
    needRegen,
    notes,
  };
}

/**
 * 给界面用：当前每页的格数/版式、每页可选版式，以及**整份版式定义**。
 *
 * 版式定义直接下发（2026-11-24）：界面要画缩略图，但视图层只允许 import core 的类型、
 * 不能 import 实现 —— 与其在 UI 里再抄一份表，不如让接口把数据带过去。
 */
export function describePages(specPath: string): {
  pages: Array<{
    page: number;
    panels: string[];
    layout: string;
    options: string[];
    canvases: Array<{ width: number; height: number } | null>;
  }>;
  layoutOptions: string[];
  layoutDefs: Array<{
    id: string;
    label: string;
    cols: number;
    rows: number;
    cells: Array<[number, number, number, number]>;
    colWeights?: number[];
    rowWeights?: number[];
    marginScale?: number;
  }>;
} {
  const { spec } = loadSpec(specPath);
  const layout: Layout = loadLayout(specPath);
  /*
   * 每格的出图尺寸（2026-11-25）：界面要让人看见「这一格会按 1536×1058 出」，
   * 否则用户永远不知道排版到底有没有作用到出图上。
   */
  const canvasById = new Map<string, { width: number; height: number }>();
  for (const panel of spec.panels) {
    if (panel.canvas?.width && panel.canvas?.height) {
      canvasById.set(panel.id, { width: panel.canvas.width, height: panel.canvas.height });
    }
  }
  return {
    pages: spec.pages.map((page) => ({
      page: page.page,
      panels: page.panels,
      layout: page.layout ?? '',
      options: layoutsForCount(page.panels.length),
      canvases: page.panels.map((id) => canvasById.get(id) ?? null),
    })),
    layoutOptions: Object.keys(PAGE_LAYOUTS),
    layoutDefs: Object.values(PAGE_LAYOUTS).map((item) => {
      /*
       * 斜切版式要给界面一份「每格的多边形」，否则排版画廊里只能画出矩形，
       * 一眼看不出哪套是斜的（用户 2026-12-01 追问过这件事）。
       * 这里按默认页面几何算一遍，再把顶点换算成「格子内 0~100」的相对坐标。
       */
      let polys: Array<Array<[number, number]>> | null = null;
      try {
        const cells = computePageCells(geometryFromLayout(null), item.id);
        if (cells.some((cell) => cell.poly)) {
          polys = cells.map((cell) => {
            if (!cell.poly) return [[0, 0], [100, 0], [100, 100], [0, 100]] as Array<[number, number]>;
            return cell.poly.map(
              ([px, py]) => [
                Math.round(((px - cell.x) / cell.w) * 100),
                Math.round(((py - cell.y) / cell.h) * 100),
              ] as [number, number],
            );
          });
        }
      } catch {
        polys = null;
      }
      return {
        id: item.id,
        label: item.label,
        cols: item.cols,
        rows: item.rows,
        cells: item.cells,
        ...(item.colWeights ? { colWeights: item.colWeights } : {}),
        ...(item.rowWeights ? { rowWeights: item.rowWeights } : {}),
        ...(item.marginScale != null ? { marginScale: item.marginScale } : {}),
        ...(polys ? { poly: polys } : {}),
      };
    }),
  };
}

export interface PageStructureInput {
  /** 逐页的格 id 顺序（决定面板归属与顺序） */
  pages: string[][];
  /** 逐页版式（可选） */
  layouts?: Array<string | null>;
}

/**
 * 直接改页面结构（2026-11-23 B 档）：增删页、跨页移动面板都走这里。
 *
 * 与 applyPagePlanCounts 的区别：那个只按格数重新切片，这个是**显式给出每页装哪些格**，
 * 所以能实现「把某格挪到上一页」「合并两页」这类操作。
 * 校验很严：每个格必须出现且只出现一次，每页 1~4 格。
 */
export function applyPageStructure(specPath: string, input: PageStructureInput): PagePlanResult {
  const { spec } = loadSpec(specPath);
  const layout = loadLayout(specPath);
  const allIds = spec.panels.map((panel) => panel.id);
  const notes: string[] = [];

  const seen = new Map<string, number>();
  for (const page of input.pages) for (const id of page) seen.set(id, (seen.get(id) ?? 0) + 1);
  const missing = allIds.filter((id) => !seen.has(id));
  const duplicated = [...seen.entries()].filter(([, count]) => count > 1).map(([id]) => id);
  const unknown = [...seen.keys()].filter((id) => !allIds.includes(id));
  if (missing.length || duplicated.length || unknown.length) {
    return {
      ok: false,
      pages: [],
      needRegen: [],
      notes: [
        ...(missing.length ? [`少了这些格：${missing.join('、')}`] : []),
        ...(duplicated.length ? [`重复出现的格：${duplicated.join('、')}`] : []),
        ...(unknown.length ? [`不存在的格：${unknown.join('、')}`] : []),
      ],
    };
  }
  const badShape = input.pages.findIndex((page) => page.length < 1 || page.length > 4);
  if (badShape >= 0) {
    return {
      ok: false,
      pages: [],
      needRegen: [],
      notes: [`第 ${badShape + 1} 页有 ${input.pages[badShape].length} 格，要求 1~4 格`],
    };
  }

  const oldAspect = new Map<string, number | null>();
  for (const panel of spec.panels) oldAspect.set(panel.id, aspect(panel.canvas?.width, panel.canvas?.height));

  const pages = input.pages.map((panels, index) => {
    const count = panels.length;
    const wanted = (input.layouts?.[index] ?? '').trim();
    const candidates = layoutsForCount(count);
    const chosen =
      wanted && PAGE_LAYOUTS[wanted] && PAGE_LAYOUTS[wanted].cells.length === count
        ? wanted
        : (layout.defaults?.[String(count)] ?? candidates[0]);
    if (wanted && chosen !== wanted) notes.push(`第 ${index + 1} 页：版式 ${wanted} 不适用 ${count} 格，改用 ${chosen}`);
    const old = spec.pages[index];
    return {
      page: index + 1,
      panels,
      layout: chosen,
      ...(old?.caption ? { caption: old.caption } : {}),
      ...(old?.dialogue ? { dialogue: old.dialogue } : {}),
      ...(old?.reference ? { reference: old.reference } : {}),
    };
  });

  const rebuilt = { ...spec, pages } as ComicSpec;
  const planned = planProjectPages(rebuilt, layout);
  const byId = new Map(planned.panels.map((panel) => [panel.id, panel]));
  const needRegen: string[] = [];
  for (const [id, before] of oldAspect) {
    const after = aspect(byId.get(id)?.canvas?.width, byId.get(id)?.canvas?.height);
    if (before && after && Math.abs(before - after) / before > 0.02) needRegen.push(id);
  }

  fs.writeFileSync(specPath, `${JSON.stringify(planned, null, 1)}\n`, 'utf8');

  return {
    ok: true,
    pages: planned.pages.map((page) => ({
      page: page.page,
      count: page.panels.length,
      layout: page.layout ?? '',
      panels: page.panels,
    })),
    needRegen,
    notes,
  };
}
