'use client';

/**
 * 排版（2026-11-25 第二版：按「总页数 + 逐页指定」来）
 *
 * 用户原话：「直接输入一个数字是总页数，然后划分成 10 页左右，选择每一页的时候再选这一页的排版，
 * 现在这样左右挪来挪去不太好控制。每一页都放哪些图片。」
 *
 * 所以界面顺序改成：
 *   ① 总页数：填一个数字（或点「均匀重排」），全片图片按顺序平均分到这些页
 *   ② 选页：上方一排页码，点哪页就编哪页（一次只显示一页，不再长篇滚动）
 *   ③ 这一页：选分格（缩略图）＋ 挑这几张图片（可加可删）
 *   ④ 应用：重算每格分辨率，并列出比例变了要重出的格
 *
 * 不再有「◀ ▶ 把画框挪到邻页」——页面归属靠把图片直接挑进这一页，谁在哪页一目了然。
 * 版式定义仍由 `/comic/layout` 的 `layoutDefs` 下发（视图层只 import core 的类型）。
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Input } from '../primitives';
import { comicClient } from '../shared/api/domain-clients';
import { ComicBreakoutEditor } from './comic-breakout';

interface LayoutDef {
  id: string;
  label: string;
  cols: number;
  rows: number;
  cells: Array<[number, number, number, number]>;
  colWeights?: number[];
  rowWeights?: number[];
  marginScale?: number;
  /** 每格多边形顶点（0~100 相对坐标）；斜切版式才有 */
  poly?: Array<Array<[number, number]>> | null;
}

function layoutsOf(defs: LayoutDef[], count: number): LayoutDef[] {
  return defs.filter((item) => item.cells.length === count);
}

/** 按列/行权重算成 0~100 的矩形（缩略图与预览共用） */
function cellBoxes(def: LayoutDef) {
  const cols = def.colWeights?.length === def.cols ? def.colWeights : Array(def.cols).fill(1);
  const rows = def.rowWeights?.length === def.rows ? def.rowWeights : Array(def.rows).fill(1);
  const colSum = cols.reduce((sum, value) => sum + value, 0);
  const rowSum = rows.reduce((sum, value) => sum + value, 0);
  const span = (list: number[], from: number, count: number) =>
    list.slice(from, from + count).reduce((sum, value) => sum + value, 0);
  return def.cells.map(([gx, gy, gw, gh]) => ({
    left: (span(cols, 0, gx) / colSum) * 100,
    top: (span(rows, 0, gy) / rowSum) * 100,
    width: (span(cols, gx, gw) / colSum) * 100,
    height: (span(rows, gy, gh) / rowSum) * 100,
  }));
}

function LayoutThumb({ def, active, onClick }: { def: LayoutDef; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={def.label}
      aria-label={`分格 ${def.label}`}
      aria-pressed={active}
      onClick={onClick}
      className={`relative h-[76px] w-[54px] shrink-0 rounded border p-[4px] ${
        active ? 'border-ws-brand bg-ws-raised' : 'border-ws-border hover:border-ws-dim'
      }`}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
        {cellBoxes(def).map((box, index) => {
          // 有 poly 的格子按多边形画（斜切一眼能看出来），没有就画矩形
          const poly = def.poly?.[index];
          const points = poly
            ? poly
                .map(([px, py]) => `${box.left + (px / 100) * box.width},${box.top + (py / 100) * box.height}`)
                .join(' ')
            : `${box.left},${box.top} ${box.left + box.width},${box.top} ${box.left + box.width},${
                box.top + box.height
              } ${box.left},${box.top + box.height}`;
          return <polygon key={index} points={points} className="fill-ws-dim/70 stroke-ws-surface" strokeWidth={0.7} />;
        })}
      </svg>
    </button>
  );
}

/** 均匀分配：把所有图片按顺序切成 pages 段 */
function distribute(all: string[], pages: number): string[][] {
  const total = all.length;
  const count = Math.max(1, Math.min(pages, total));
  const base = Math.floor(total / count);
  const extra = total % count;
  const out: string[][] = [];
  let cursor = 0;
  for (let index = 0; index < count; index += 1) {
    const size = base + (index < extra ? 1 : 0);
    out.push(all.slice(cursor, cursor + size));
    cursor += size;
  }
  return out;
}


/** 把 EPERM 这种原始错误翻译成人话（2026-11-25：沙箱低完整性写不了项目文件） */
function humanize(problem: unknown): string {
  const message = problem instanceof Error ? problem.message : String(problem);
  if (/EPERM|Permission denied|Access is denied/i.test(message)) {
    return '写不进磁盘：这是权限问题（沙箱进程是低完整性，项目文件是中等完整性）。请在管理员 PowerShell 里运行 D:\\Local_AI\\work\\scripts\\fix-projects-acl.ps1，然后重启工作站服务。';
  }
  return message;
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
  const [allPanels, setAllPanels] = useState<string[]>([]);
  const [pages, setPages] = useState<string[][]>([]);
  const [layouts, setLayouts] = useState<string[]>([]);
  const [defs, setDefs] = useState<LayoutDef[]>([]);
  const [current, setCurrent] = useState(0);
  const [pageInput, setPageInput] = useState('10');
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [needRegen, setNeedRegen] = useState<string[]>([]);
  const [canvases, setCanvases] = useState<Map<string, { width: number; height: number }>>(new Map());
  const [busy, setBusy] = useState(false);
  const [regenBusy, setRegenBusy] = useState(false);
  const [bubblesBusy, setBubblesBusy] = useState(false);
  /** 正在拖第几张、拖到第几张上面（页内排序用） */
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    const data = await comicClient.layout(project, run, signal);
    setDefs(data.layoutDefs ?? []);
    const loadedPages = data.pages.map((page) => [...page.panels]);
    setAllPanels(loadedPages.flat());
    setPages(loadedPages);
    setLayouts(data.pages.map((page) => page.layout || page.options[0] || '2-v'));
    const map = new Map<string, { width: number; height: number }>();
    data.pages.forEach((page) => {
      page.panels.forEach((id, index) => {
        const size = page.canvases?.[index];
        if (size) map.set(id, size);
      });
    });
    setCanvases(map);
    setPageInput(String(loadedPages.length));
    setCurrent((index) => Math.min(index, Math.max(0, loadedPages.length - 1)));
    setLoaded(true);
    setNeedRegen([]);
  }, [project, run]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).catch((problem) => {
      if (problem instanceof Error && problem.name === 'AbortError') return;
      setError(humanize(problem));
    });
    return () => controller.abort();
  }, [load]);

  const byId = useMemo(() => new Map(defs.map((item) => [item.id, item])), [defs]);

  /** ① 总页数：把全片图片按顺序平均切开，并给每页挑一个能装下的分格 */
  function applyPageCount(value: number) {
    const total = allPanels.length;
    if (!total) return;
    const next = Math.max(1, Math.min(Math.round(value) || 1, total));
    const distributed = distribute(allPanels, next);
    setPages(distributed);
    setLayouts((prev) =>
      distributed.map((items, index) => {
        const options = layoutsOf(defs, items.length);
        const existing = prev[index];
        if (options.some((item) => item.id === existing)) return existing;
        return options[0]?.id ?? '2-v';
      }),
    );
    setPageInput(String(next));
    setCurrent((index) => Math.min(index, next - 1));
    setNotice(`已按 ${next} 页平均分配（共 ${total} 张图）`);
  }

  /** ② 选这一页的分格 */
  function pickLayout(index: number, layout: LayoutDef) {
    setLayouts((prev) => {
      const next = [...prev];
      next[index] = layout.id;
      return next;
    });
  }

  /** ③ 把某张图从别的页挑进当前页 */
  function addPanel(panelId: string) {
    if (!panelId) return;
    const nextCount = (pages[current]?.length ?? 0) + 1;
    setPages((prev) => {
      const next = prev.map((items) => [...items]);
      for (const items of next) {
        const at = items.indexOf(panelId);
        if (at >= 0) items.splice(at, 1);
      }
      next[current].push(panelId);
      return next;
    });
    setLayouts((prev) => {
      const options = layoutsOf(defs, nextCount);
      const next = [...prev];
      if (options.length && !options.some((item) => item.id === next[current])) next[current] = options[0].id;
      return next;
    });
  }

  /**
   * 页内排序（2026-11-25）：这一页的图片顺序 = 格子顺序（第 1 张进第一个格子）。
   * 以前只能删了重加才能调整，现在是拖拽 + 左右箭头两条路（箭头给键盘/触屏兜底）。
   */
  function reorderWithinPage(from: number, to: number) {
    setPages((prev) => {
      const items = [...(prev[current] ?? [])];
      if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return prev;
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      return prev.map((page, index) => (index === current ? items : page));
    });
  }

  /** ③ 把某张图从当前页拿走（会出现在「未放置」里，可再放到别页） */
  function removePanel(panelId: string) {
    setPages((prev) => prev.map((items, index) => (index === current ? items.filter((id) => id !== panelId) : items)));
  }

  const placed = useMemo(() => new Set(pages.flat()), [pages]);
  const missing = useMemo(() => allPanels.filter((id) => !placed.has(id)), [allPanels, placed]);
  const duplicated = useMemo(() => {
    const seen = new Set<string>();
    const dup: string[] = [];
    for (const id of pages.flat()) {
      if (seen.has(id)) dup.push(id);
      seen.add(id);
    }
    return dup;
  }, [pages]);

  async function apply() {
    if (missing.length || duplicated.length) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await comicClient.applyLayout(project, run, { pages, layouts });
      setNotice(result.notes?.length ? result.notes.join('；') : '已应用');
      setNeedRegen(result.needRegen ?? []);
      await load();
      onApplied?.();
    } catch (problem) {
      setError(humanize(problem));
    } finally {
      setBusy(false);
    }
  }

  /**
   * 按新分辨率重出（2026-11-25）：排版改完，比例变了的格必须按「该格在页面上的尺寸 ×2」重画，
   * 否则出图比例和排版对不上，拼页一定被裁。这里直接把 needRegen 那几格丢进出图队列。
   */
  async function regenChanged() {
    if (!needRegen.length) return;
    setRegenBusy(true);
    setError('');
    try {
      await comicClient.generate(project, run, 'generate', { only: needRegen, force: true });
      setNotice(`已按新分辨率重出 ${needRegen.length} 格：${needRegen.join('、')}（在「分格」里看进度）`);
      setNeedRegen([]);
    } catch (problem) {
      setError(humanize(problem));
    } finally {
      setRegenBusy(false);
    }
  }

  if (error && !loaded) return <p className="text-ws-bad">{error}</p>;
  if (!loaded) return <p className="text-ws-dim">正在读排版…</p>;

  const page = pages[current] ?? [];
  const options = layoutsOf(defs, page.length);
  const layout = byId.get(layouts[current]) ?? options[0];
  const boxes = layout ? cellBoxes(layout) : [];

  return (
    <div className="grid gap-4">
      {/* ① 总页数 */}
      <div className="flex flex-wrap items-end gap-3 border-b border-ws-border pb-3">
        <label className="grid gap-1 text-sm">
          <span className="text-ws-dim">总页数</span>
          <Input
            aria-label="总页数"
            type="number"
            min={1}
            max={Math.max(1, allPanels.length)}
            value={pageInput}
            onChange={(event) => setPageInput(event.target.value)}
            onBlur={() => applyPageCount(Number(pageInput))}
            className="w-[96px]"
          />
        </label>
        <Button type="button" onClick={() => applyPageCount(Number(pageInput))}>
          均匀重排
        </Button>
        <span className="pb-2 text-xs text-ws-dim">
          共 {allPanels.length} 张图 · 当前 {pages.length} 页 · 每页约{' '}
          {pages.length ? (allPanels.length / pages.length).toFixed(1) : 0} 张
        </span>
        {/*
          气泡自动排布（2026-11-26）：按画面细节密度找安静的地方，
          避免气泡压住人物主体；只改 at/size，不动文字。
        */}
        <Button
          type="button"
          busy={bubblesBusy}
          disabled={bubblesBusy}
          onClick={async () => {
            setBubblesBusy(true);
            setNotice('');
            try {
              const result = await comicClient.autoBubbles(project, run, {});
              const total = result.changed.reduce((sum, item) => sum + item.count, 0);
              setNotice(
                `已排 ${result.changed.length} 格 ${total} 个气泡` +
                  (result.skipped.length ? `（${result.skipped.length} 格跳过：${result.skipped[0].reason}）` : ''),
              );
              await load();
              onApplied?.();
            } catch (problem) {
              setError(humanize(problem));
            } finally {
              setBubblesBusy(false);
            }
          }}
        >
          {bubblesBusy ? '排布中…' : '自动排布气泡'}
        </Button>
      </div>

      {/* ② 选页：点哪页编哪页（页码 + 本页张数，写得明白） */}
      <div className="flex flex-wrap items-center gap-1">
        {pages.map((items, index) => (
          <button
            key={index}
            type="button"
            aria-label={`第 ${index + 1} 页`}
            title={`第 ${index + 1} 页，共 ${items.length} 张图`}
            aria-pressed={index === current}
            onClick={() => setCurrent(index)}
            className={`rounded border px-2 py-1 text-xs ${
              index === current ? 'border-ws-brand bg-ws-raised' : 'border-ws-border text-ws-dim hover:text-ws-text'
            }`}
          >
            第 {index + 1} 页
            <span className="ml-1 opacity-70">{items.length} 张图</span>
          </button>
        ))}
      </div>

      {/* ②b 未放置的图：从某页 ✕ 拿掉的图会落在这里，点一下放进当前页 */}
      {missing.length ? (
        <div className="flex flex-wrap items-center gap-1 rounded border border-ws-warn/60 bg-ws-raised p-2 text-xs">
          <span className="text-ws-warn">未放置 {missing.length} 张（点一下放进第 {current + 1} 页）：</span>
          {missing.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={`把未放置的 ${id} 放进第 ${current + 1} 页`}
              className="rounded border border-ws-border px-1.5 py-0.5 tabular-nums hover:border-ws-brand"
              onClick={() => addPanel(id)}
            >
              {id}
            </button>
          ))}
        </div>
      ) : null}

      {/* ③ 这一页：分格 + 放哪几张图 */}
      <div className="grid grid-cols-[180px_1fr] items-start gap-4 rounded border border-ws-border p-3">
        <div className="grid gap-1">
          <div className="relative w-[180px] rounded bg-ws-surface ring-1 ring-ws-border" style={{ height: 254 }}>
            {boxes.map((box, cellIndex) => (
              <div
                key={cellIndex}
                className="absolute flex items-center justify-center rounded-[3px] bg-ws-dim/25 text-xs tabular-nums ring-1 ring-ws-surface"
                style={{
                  left: `${box.left}%`,
                  top: `${box.top}%`,
                  width: `${box.width}%`,
                  height: `${box.height}%`,
                }}
              >
                <span className="grid place-items-center leading-tight">
                  <span>{page[cellIndex] ?? '（空）'}</span>
                  {page[cellIndex] && canvases.get(page[cellIndex]) ? (
                    <span className="text-[10px] opacity-60">
                      {canvases.get(page[cellIndex])!.width}×{canvases.get(page[cellIndex])!.height}
                    </span>
                  ) : null}
                </span>
              </div>
            ))}
            {boxes.length === 0 ? (
              <span className="absolute inset-0 grid place-items-center text-xs text-ws-dim">本页没有图</span>
            ) : null}
          </div>
          <span className="text-xs text-ws-dim">
            第 {current + 1} 页 · {page.length} 格 · {layout?.label ?? '—'}
          </span>
        </div>

        <div className="grid gap-3">
          <div className="grid gap-1">
            <span className="text-xs text-ws-dim">这一页的分格（按本页 {page.length} 张图筛）</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {options.length ? (
                options.map((item) => (
                  <LayoutThumb
                    key={item.id}
                    def={item}
                    active={item.id === layout?.id}
                    onClick={() => pickLayout(current, item)}
                  />
                ))
              ) : (
                <span className="text-xs text-ws-warn">本页 {page.length} 张图，没有对应分格</span>
              )}
            </div>
          </div>

          <div className="grid gap-1">
            <span className="text-xs text-ws-dim">这一页放哪几张图（顺序即格子顺序，可拖动调整）</span>
            <div className="flex flex-wrap items-center gap-1 text-xs">
              {page.map((id, panelIndex) => (
                <span
                  key={id}
                  draggable
                  onDragStart={() => setDragIndex(panelIndex)}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOver(null);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragOver(panelIndex);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (dragIndex !== null) reorderWithinPage(dragIndex, panelIndex);
                    setDragIndex(null);
                    setDragOver(null);
                  }}
                  className={`inline-flex cursor-grab items-center gap-1 rounded border px-1.5 py-0.5 ${
                    dragOver === panelIndex && dragIndex !== null
                      ? 'border-ws-brand bg-ws-raised'
                      : 'border-ws-border'
                  } ${dragIndex === panelIndex ? 'opacity-50' : ''}`}
                  title="拖动可调整在这一页里的顺序（第 1 张进第一个格子）"
                >
                  <span className="text-ws-dim">⠿</span>
                  <span className="tabular-nums">{id}</span>
                  <button
                    type="button"
                    aria-label={`把 ${id} 在本页前置一位`}
                    className="text-ws-dim hover:text-ws-text"
                    disabled={panelIndex === 0}
                    onClick={() => reorderWithinPage(panelIndex, panelIndex - 1)}
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    aria-label={`把 ${id} 在本页后置一位`}
                    className="text-ws-dim hover:text-ws-text"
                    disabled={panelIndex === page.length - 1}
                    onClick={() => reorderWithinPage(panelIndex, panelIndex + 1)}
                  >
                    ▶
                  </button>
                  <button
                    type="button"
                    aria-label={`从本页移除 ${id}`}
                    className="text-ws-dim hover:text-ws-bad"
                    onClick={() => removePanel(id)}
                  >
                    ✕
                  </button>
                </span>
              ))}
              <select
                aria-label="往本页加一张图"
                className="rounded border border-ws-border bg-ws-panel px-1 py-0.5"
                value=""
                onChange={(event) => addPanel(event.target.value)}
              >
                <option value="">＋ 加图片…</option>
                {/* 之前只列「别的页里的图」，被移除的图既不在任何页、也不在列表里 →
                    用户从第 3 页拿掉 p06 后，在第 4 页根本找不到它。这里补上「未放置」。 */}
                {missing.length ? (
                  <optgroup label="未放置（被移除的图）">
                    {missing.map((id) => (
                      <option key={id} value={id}>
                        {id}（未放置）
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {pages.some((items, index) => index !== current && items.length > 0) ? (
                  <optgroup label="其它页里">
                    {pages.flatMap((items, index) =>
                      items
                        .filter((id) => index !== current)
                        .map((id) => (
                          <option key={id} value={id}>
                            {id}（第 {index + 1} 页）
                          </option>
                        )),
                    )}
                  </optgroup>
                ) : null}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          tone="primary"
          disabled={busy || missing.length > 0 || duplicated.length > 0}
          onClick={() => void apply()}
        >
          {busy ? '应用中…' : '应用排版'}
        </Button>
        {missing.length ? (
          <span className="text-sm text-ws-warn">
            还有 {missing.length} 张没放进任何页：{missing.join('、')}
          </span>
        ) : null}
        {duplicated.length ? <span className="text-sm text-ws-bad">重复放置：{duplicated.join('、')}</span> : null}
        {notice ? <span className="text-sm text-ws-dim">{notice}</span> : null}
        {error && loaded ? <span className="text-sm text-ws-bad">{error}</span> : null}
      </div>

      <ComicBreakoutEditor project={project} run={run} panels={page} onChange={onApplied} />

      {needRegen.length ? (
        <div className="flex flex-wrap items-center gap-2 rounded border border-ws-warn p-2 text-sm">
          <span>
            比例变了、需要按新尺寸重出：{needRegen.join('、')}（不重出也能拼，但会被裁或留白）
          </span>
          <Button type="button" busy={regenBusy} disabled={regenBusy} onClick={() => void regenChanged()}>
            {regenBusy ? '已提交…' : `按新分辨率重出这 ${needRegen.length} 格`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
