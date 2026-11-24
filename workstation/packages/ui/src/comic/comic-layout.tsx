'use client';

/**
 * 排版 tab（2026-11-24：A+B 档 + 版式画廊）。
 *
 * 为什么要有这一步：出图分辨率是「按格子像素反推」的，格子怎么切决定了每格出多大，
 * 所以版式必须在出图之前定下来。以前版式全自动（按写稿给的格数套默认模板），
 * 界面上没有入口 —— 想换「上下两格 ↔ 左右两格」只能去跑 CLI。
 *
 * 现在能做的：改每页格数、从**版式画廊**里挑分格（含大格压场、准出血、跨格），
 * 把某一格在页间前后移动、拆分/合并页面。
 * 改完重算格子与每格分辨率，并把「因为比例变了需要重出」的格列出来，不自动烧 GPU。
 *
 * 版式定义由接口下发（`/comic/layout` 的 `layoutDefs`）—— 视图层只允许 import core 的**类型**，
 * 不能 import 实现，所以缩略图的数据也走接口，界面里不再抄第二份版式表。
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Select } from '../primitives';
import { comicClient } from '../shared/api/domain-clients';

const MAX_PANELS = 4;

interface LayoutDef {
  id: string;
  label: string;
  cols: number;
  rows: number;
  cells: Array<[number, number, number, number]>;
  colWeights?: number[];
  rowWeights?: number[];
  marginScale?: number;
}

/** 按格数与 core 的规则给候选（顺序与 core 的 layoutsForCount 一致：默认在下发顺序里排前） */
function optionsForCount(defs: LayoutDef[], count: number): string[] {
  return defs.filter((item) => item.cells.length === count).map((item) => item.id);
}

function LayoutThumb({
  def,
  active,
  onClick,
}: {
  def: LayoutDef;
  active: boolean;
  onClick: () => void;
}) {
  const cols = def.colWeights?.length === def.cols ? def.colWeights : Array(def.cols).fill(1);
  const rows = def.rowWeights?.length === def.rows ? def.rowWeights : Array(def.rows).fill(1);
  const colSum = cols.reduce((sum, value) => sum + value, 0);
  const rowSum = rows.reduce((sum, value) => sum + value, 0);
  const span = (list: number[], from: number, count: number) =>
    list.slice(from, from + count).reduce((sum, value) => sum + value, 0);

  return (
    <button
      type="button"
      title={def.label}
      aria-label={`版式 ${def.label}`}
      aria-pressed={active}
      onClick={onClick}
      className={`relative h-[74px] w-[54px] rounded border p-[4px] ${
        active ? 'border-ws-brand bg-ws-raised' : 'border-ws-border hover:border-ws-dim'
      }`}
    >
      <div className="relative h-full w-full">
        {def.cells.map(([gx, gy, gw, gh], index) => (
          <div
            key={index}
            className="absolute rounded-[2px] bg-ws-dim/70 ring-1 ring-ws-surface"
            style={{
              left: `${(span(cols, 0, gx) / colSum) * 100}%`,
              top: `${(span(rows, 0, gy) / rowSum) * 100}%`,
              width: `${(span(cols, gx, gw) / colSum) * 100}%`,
              height: `${(span(rows, gy, gh) / rowSum) * 100}%`,
            }}
          />
        ))}
      </div>
    </button>
  );
}

export function ComicLayout({
  project,
  run,
  onApplied,
}: {
  project: string;
  run: string | null;
  onApplied?: () => void;
}) {
  const [pages, setPages] = useState<string[][]>([]);
  const [layouts, setLayouts] = useState<string[]>([]);
  const [defs, setDefs] = useState<LayoutDef[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [needRegen, setNeedRegen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const data = await comicClient.layout(project, run, signal);
    setDefs(data.layoutDefs ?? []);
    setPages(data.pages.map((page) => [...page.panels]));
    setLayouts(data.pages.map((page) => page.layout || page.options[0] || '2-v'));
    setLoaded(true);
    setNeedRegen([]);
  }, [project, run]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).catch((problem) => {
      if (problem instanceof Error && problem.name === 'AbortError') return;
      setError(problem instanceof Error ? problem.message : String(problem));
    });
    return () => controller.abort();
  }, [load]);

  const byId = useMemo(() => new Map(defs.map((item) => [item.id, item])), [defs]);

  function setPageLayout(index: number, layout: string) {
    setLayouts((prev) => {
      const next = [...prev];
      next[index] = layout;
      return next;
    });
  }

  /** 改格数：从全片顺序里重新切片（等价于“重排页面分段”）。 */
  function setPageCount(index: number, count: number) {
    setPages((prev) => {
      const flat = prev.flat();
      const counts = prev.map((page, i) => (i === index ? count : page.length));
      const total = counts.reduce((sum, value) => sum + value, 0);
      if (total !== flat.length) {
        const resegmented: string[][] = [];
        let cursor = 0;
        for (const size of counts) {
          resegmented.push(flat.slice(cursor, cursor + size));
          cursor += size;
        }
        if (resegmented.some((page) => page.length === 0)) return prev;
        setLayouts((old) =>
          old.map((value, i) =>
            resegmented[i].length === prev[i].length
              ? value
              : optionsForCount(defs, resegmented[i].length)[0] ?? '2-v',
          ),
        );
        return resegmented;
      }
      return prev;
    });
  }

  /** 把某格往前/往后挪一页；目标页满 4 格就提示。 */
  function movePanel(pageIndex: number, panelIndex: number, direction: -1 | 1) {
    const target = pageIndex + direction;
    setPages((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      if (prev[target].length >= MAX_PANELS) {
        setNotice(`第 ${target + 1} 页已经 ${MAX_PANELS} 格，先给它换个更大的版式或挪走一格`);
        return prev;
      }
      if (prev[pageIndex].length <= 1) {
        setNotice(`第 ${pageIndex + 1} 页只剩这一格，挪走会空页；先把别处的一格挪进来`);
        return prev;
      }
      const next = prev.map((page) => [...page]);
      const [moved] = next[pageIndex].splice(panelIndex, 1);
      next[target].push(moved);
      return next;
    });
  }

  /** 拆分：把该页后半格分到新的一页（只有 ≥2 格才允许）。 */
  function splitPage(index: number) {
    setPages((prev) => {
      const page = prev[index];
      if (page.length < 2) {
        setNotice('这页只有 1 格，没法拆');
        return prev;
      }
      const half = Math.ceil(page.length / 2);
      const next = [...prev];
      next.splice(index, 1, page.slice(0, half), page.slice(half));
      setLayouts((old) => [
        ...old.slice(0, index),
        optionsForCount(defs, half)[0] ?? '2-v',
        optionsForCount(defs, page.length - half)[0] ?? '2-v',
        ...old.slice(index + 1),
      ]);
      return next;
    });
  }

  /** 合并：把该页并入下一页（合计 ≤4 格才允许）。 */
  function mergeWithNext(index: number) {
    setPages((prev) => {
      if (index >= prev.length - 1) {
        setNotice('已经是最后一页');
        return prev;
      }
      const merged = [...prev[index], ...prev[index + 1]];
      if (merged.length > MAX_PANELS) {
        setNotice(`合并后 ${merged.length} 格，超过上限 ${MAX_PANELS}`);
        return prev;
      }
      const next = [...prev];
      next.splice(index, 2, merged);
      setLayouts((old) => [
        ...old.slice(0, index),
        optionsForCount(defs, merged.length)[0] ?? '2-v',
        ...old.slice(index + 2),
      ]);
      return next;
    });
  }

  async function apply() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await comicClient.applyLayout(project, run, { pages, layouts });
      setNotice(result.notes?.length ? result.notes.join('；') : '排版已应用');
      setNeedRegen(result.needRegen ?? []);
      await load();
      onApplied?.();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }

  if (error && !loaded) return <p className="text-ws-bad">{error}</p>;
  if (!loaded) return <p className="text-ws-dim">正在读排版…</p>;

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h3 className="m-0 text-base font-semibold">排版</h3>
        <p className="m-0 text-sm text-ws-dim">
          先定格数与版式，再按格子像素出图。缩略图就是真实分格（大格压场、准出血、跨格都在里面）；
          格可以跨页挪、页可以拆合。改完点「应用排版」，比例变了的格会被列出来（不自动重出）。
        </p>
      </div>

      <div className="grid gap-2">
        {pages.map((panels, index) => {
          const options = optionsForCount(defs, panels.length);
          const layout = options.includes(layouts[index]) ? layouts[index] : options[0];
          return (
            <div
              key={index}
              className="grid grid-cols-[64px_90px_1fr_auto] items-start gap-3 border-b border-ws-border pb-3 text-sm"
            >
              <span className="pt-1 tabular-nums text-ws-dim">第 {index + 1} 页</span>
              <Select
                aria-label={`第 ${index + 1} 页格数`}
                value={panels.length}
                onChange={(event) => setPageCount(index, Number(event.target.value))}
              >
                {[1, 2, 3, 4].map((size) => (
                  <option key={size} value={size}>
                    {size} 格
                  </option>
                ))}
              </Select>
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(options.length ? options : [layout]).map((id) => {
                    const def = byId.get(id);
                    return def ? (
                      <LayoutThumb
                        key={id}
                        def={def}
                        active={id === layout}
                        onClick={() => setPageLayout(index, id)}
                      />
                    ) : null;
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {panels.map((id, panelIndex) => (
                    <span key={id} className="inline-flex items-center gap-1 rounded border border-ws-border px-1.5 py-0.5">
                      <span className="tabular-nums">{id}</span>
                      <button
                        type="button"
                        className="px-1 text-ws-dim hover:text-ws-text"
                        aria-label={`把 ${id} 挪到上一页`}
                        disabled={index === 0}
                        onClick={() => movePanel(index, panelIndex, -1)}
                      >
                        ◀
                      </button>
                      <button
                        type="button"
                        className="px-1 text-ws-dim hover:text-ws-text"
                        aria-label={`把 ${id} 挪到下一页`}
                        disabled={index === pages.length - 1}
                        onClick={() => movePanel(index, panelIndex, 1)}
                      >
                        ▶
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-xs text-ws-dim">{byId.get(layout)?.label ?? layout}</span>
                <button
                  type="button"
                  className="text-xs text-ws-dim hover:text-ws-text"
                  onClick={() => splitPage(index)}
                >
                  拆分
                </button>
                <button
                  type="button"
                  className="text-xs text-ws-dim hover:text-ws-text"
                  onClick={() => mergeWithNext(index)}
                >
                  并入下页
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button tone="primary" disabled={busy} onClick={() => void apply()}>
          {busy ? '应用中…' : '应用排版'}
        </Button>
        {notice ? <span className="text-sm text-ws-dim">{notice}</span> : null}
        {error && loaded ? <span className="text-sm text-ws-bad">{error}</span> : null}
      </div>

      {needRegen.length ? (
        <div className="rounded border border-ws-warn p-3 text-sm">
          <strong>这些格的比例变了，建议重出：</strong> {needRegen.join('、')}
          <p className="m-0 mt-1 text-ws-dim">
            重出会按新的格子分辨率跑（约占 {Math.round(needRegen.length * 1.2)} 分钟）。不重出也能拼页，只是会被裁或留白。
          </p>
        </div>
      ) : null}
    </div>
  );
}
