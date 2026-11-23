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
  const counts = input.counts.map((n) => Math.max(1, Math.min(4, Math.round(Number(n) || 1))));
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

/** 给界面用：当前每页的格数/版式，以及该格数可选哪些版式。 */
export function describePages(specPath: string): { pages: Array<{ page: number; panels: string[]; layout: string; options: string[] }>; layoutOptions: string[] } {
  const { spec } = loadSpec(specPath);
  const layout: Layout = loadLayout(specPath);
  return {
    pages: spec.pages.map((page) => ({
      page: page.page,
      panels: page.panels,
      layout: page.layout ?? '',
      options: layoutsForCount(page.panels.length),
    })),
    layoutOptions: Object.keys(PAGE_LAYOUTS),
  };
}
