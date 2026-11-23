'use client';

/**
 * 排版 tab（2026-11-23，A+B 档）。
 *
 * 为什么要有这一步：出图分辨率是「按格子像素反推」的，格子怎么切决定了每格出多大，
 * 所以版式必须在出图之前定下来。以前版式全自动（按写稿给的格数套默认模板），
 * 界面上没有入口 —— 想换「上下两格 ↔ 左右两格」只能去跑 CLI。
 *
 * 现在能做的：改每页格数、换版式、把某一格在页间前后移动、拆分/合并页面。
 * 改完重算格子与每格分辨率，并把「因为比例变了需要重出」的格列出来，不自动烧 GPU。
 */

import { useCallback, useEffect, useState } from 'react';
import { Button, Field, Select } from '../primitives';
import { comicClient } from '../shared/api/domain-clients';

interface PageRow {
  page: number;
  panels: string[];
  layout: string;
  options: string[];
}

const LAYOUT_LABEL: Record<string, string> = {
  '1': '满版一格',
  '2-v': '上下两格',
  '2-h': '左右两格',
  '3-v': '竖排三格',
  '3-h': '横排三格',
  '4': '田字四格',
  'hero-top': '上大一格 + 下两格',
};

const MAX_PANELS = 4;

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
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [needRegen, setNeedRegen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const data = await comicClient.layout(project, run, signal);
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

  function setPageLayout(index: number, layout: string) {
    setLayouts((prev) => {
      const next = [...prev];
      next[index] = layout;
      return next;
    });
  }

  /** 改格数：从全片顺序里重新切片（等价于"重排页面分段"）。 */
  function setPageCount(index: number, count: number) {
    setPages((prev) => {
      const flat = prev.flat();
      const counts = prev.map((page, i) => (i === index ? count : page.length));
      const total = counts.reduce((sum, n) => sum + n, 0);
      if (total !== flat.length) {
        // 格数变了就得从别处借/还：先按顺序整体重切，保证总数守恒
        const resegmented: string[][] = [];
        let cursor = 0;
        for (const n of counts) {
          resegmented.push(flat.slice(cursor, cursor + n));
          cursor += n;
        }
        if (resegmented.some((page) => page.length === 0)) return prev;
        setLayouts((old) => old.map((value, i) => (resegmented[i].length === prev[i].length ? value : optionsForCount(resegmented[i].length)[0] ?? '2-v')));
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
      setLayouts((old) => [...old.slice(0, index), optionsForCount(half)[0] ?? '2-v', optionsForCount(page.length - half)[0] ?? '2-v', ...old.slice(index + 1)]);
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
      setLayouts((old) => [...old.slice(0, index), optionsForCount(merged.length)[0] ?? '2-v', ...old.slice(index + 2)]);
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
          先定格数与版式，再按格子像素出图。格可以跨页挪、页可以拆合；改完点「应用排版」，
          比例变了的格会被列出来（不自动重出）。
        </p>
      </div>

      <div className="grid gap-2">
        {pages.map((panels, index) => {
          const options = optionsForCount(panels.length);
          const layout = options.includes(layouts[index]) ? layouts[index] : options[0];
          return (
            <div key={index} className="grid grid-cols-[64px_96px_190px_1fr_auto] items-center gap-3 border-b border-ws-border pb-2 text-sm">
              <span className="tabular-nums text-ws-dim">第 {index + 1} 页</span>
              <Select
                aria-label={`第 ${index + 1} 页格数`}
                value={panels.length}
                onChange={(event) => setPageCount(index, Number(event.target.value))}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} 格
                  </option>
                ))}
              </Select>
              <Select aria-label={`第 ${index + 1} 页版式`} value={layout} onChange={(event) => setPageLayout(index, event.target.value)}>
                {(options.length ? options : [layout]).map((id) => (
                  <option key={id} value={id}>
                    {LAYOUT_LABEL[id] ?? id}
                  </option>
                ))}
              </Select>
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
              <div className="flex gap-1">
                <button type="button" className="text-xs text-ws-dim hover:text-ws-text" onClick={() => splitPage(index)}>
                  拆分
                </button>
                <button type="button" className="text-xs text-ws-dim hover:text-ws-text" onClick={() => mergeWithNext(index)}>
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

/** 与 core 的 layoutsForCount 保持一致的本地映射（只用于下拉候选）。 */
function optionsForCount(count: number): string[] {
  if (count === 1) return ['1'];
  if (count === 2) return ['2-v', '2-h'];
  if (count === 3) return ['3-v', '3-h'];
  if (count === 4) return ['4', 'hero-top'];
  return [];
}
