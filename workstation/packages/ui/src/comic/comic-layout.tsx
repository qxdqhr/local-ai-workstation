'use client';

/**
 * 排版 tab（2026-11-23）。
 *
 * 为什么要有这一步：出图分辨率是「按格子像素反推」的，格子怎么切决定了每格出多大，
 * 所以版式必须在出图之前定下来。以前版式全自动（按写稿给的格数套默认模板），
 * 界面上没有入口 —— 想换「上下两格 ↔ 左右两格」只能去跑 CLI。
 *
 * 这里只做 A 档：改每页格数与版式。改完重算格子与每格分辨率，
 * 并把「因为比例变了需要重出」的格列出来，不自动烧 GPU。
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

export function ComicLayout({
  project,
  run,
  onApplied,
}: {
  project: string;
  run: string | null;
  onApplied?: () => void;
}) {
  const [rows, setRows] = useState<PageRow[] | null>(null);
  const [draft, setDraft] = useState<Array<{ count: number; layout: string }>>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [needRegen, setNeedRegen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const data = await comicClient.layout(project, run, signal);
    setRows(data.pages);
    setDraft(data.pages.map((page) => ({ count: page.panels.length, layout: page.layout || page.options[0] || '2-v' })));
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

  const totalCount = draft.reduce((sum, row) => sum + row.count, 0);
  const totalPanels = rows?.reduce((sum, page) => sum + page.panels.length, 0) ?? 0;
  const mismatch = rows != null && totalCount !== totalPanels;

  async function apply() {
    if (!rows) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await comicClient.applyLayout(project, run, draft.map((row) => row.count), draft.map((row) => row.layout));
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

  if (error && !rows) return <p className="text-ws-bad">{error}</p>;
  if (!rows) return <p className="text-ws-dim">正在读排版…</p>;

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h3 className="m-0 text-base font-semibold">排版</h3>
        <p className="m-0 text-sm text-ws-dim">
          先定格数与版式，再按格子像素出图。改完点「应用排版」：会重算每页格子与每格分辨率，
          比例变了的格会被列出来（不自动重出）。
        </p>
      </div>

      <div className="grid gap-2">
        {rows.map((row, index) => {
          const current = draft[index] ?? { count: row.panels.length, layout: row.layout };
          const options = current.count === row.panels.length ? row.options : optionsForCount(current.count);
          return (
            <div key={row.page} className="grid grid-cols-[64px_120px_200px_1fr] items-center gap-3 border-b border-ws-border pb-2 text-sm">
              <span className="tabular-nums text-ws-dim">第 {row.page} 页</span>
              <Field label="">
                <Select
                  aria-label={`第 ${row.page} 页格数`}
                  value={current.count}
                  onChange={(event) => {
                    const count = Number(event.target.value);
                    setDraft((prev) => {
                      const next = [...prev];
                      next[index] = { count, layout: optionsForCount(count)[0] ?? '2-v' };
                      return next;
                    });
                  }}
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} 格
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="">
                <Select
                  aria-label={`第 ${row.page} 页版式`}
                  value={current.layout}
                  onChange={(event) => {
                    const layout = event.target.value;
                    setDraft((prev) => {
                      const next = [...prev];
                      next[index] = { ...next[index], layout };
                      return next;
                    });
                  }}
                >
                  {(options.length ? options : [current.layout]).map((id) => (
                    <option key={id} value={id}>
                      {LAYOUT_LABEL[id] ?? id}
                    </option>
                  ))}
                </Select>
              </Field>
              <span className="truncate text-ws-dim">
                {row.panels.slice(0, current.count).join(' · ')}
                {current.count < row.panels.length ? ` …（本页放 ${current.count} 格，其余顺延）` : ''}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button tone="primary" disabled={busy || mismatch} onClick={() => void apply()}>
          {busy ? '应用中…' : '应用排版'}
        </Button>
        {mismatch ? (
          <span className="text-ws-bad text-sm">
            格数合计 {totalCount} ≠ 现有面板 {totalPanels}，先调成相等（面板总数不能凭空增减）
          </span>
        ) : null}
        {notice ? <span className="text-sm text-ws-dim">{notice}</span> : null}
        {error && rows ? <span className="text-sm text-ws-bad">{error}</span> : null}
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
