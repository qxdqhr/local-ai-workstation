"use client";

/**
 * 分页列表（2026-11-19）。
 *
 * 四个项目列表（脚本 / 漫画 / 漫画配音 / 动画）原来是一整条可滚动的长列表，
 * 项目一多就得一直滚。这里统一成：**列表本身不滚动**，按窗口高度算每页行数，
 * 只渲染当前页；底部翻页条 + 顶部搜索框。
 *
 * 用法：
 *   <PagedList
 *     items={rows}
 *     rowHeight={64}
 *     searchText={(row) => `${row.name} ${row.title ?? ''}`}
 *     searchPlaceholder="搜索项目名或标题"
 *     renderRow={(row) => <.../>}
 *   />
 */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Input } from '../../primitives';

export interface PagedListProps<T> {
  items: T[];
  /** 单行高度（px），默认 64 —— 与四个列表页的行高一致 */
  rowHeight?: number;
  /** 搜索用的文本（不区分大小写） */
  searchText?: (item: T) => string;
  searchPlaceholder?: string;
  renderRow: (item: T) => ReactNode;
  /** 空列表文案 */
  empty?: ReactNode;
  /** 搜索无结果文案 */
  noMatch?: ReactNode;
  /** 头部额外内容（放在搜索框右边） */
  extra?: ReactNode;
}

const MIN_ROWS = 4;
const CHROME = 190; // 搜索行 + 翻页条 + 上下留白

export function PagedList<T>({
  items,
  rowHeight = 64,
  searchText,
  searchPlaceholder = '搜索',
  renderRow,
  empty = '还没有项目。',
  noMatch = '没有匹配的项目。',
  extra,
}: PagedListProps<T>) {
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(8);
  const boxRef = useRef<HTMLDivElement>(null);

  // 按窗口高度算每页行数：窗口变了就重算（行数只增不减会影响「不滚动」，所以用容器高度更准）
  useEffect(() => {
    const compute = () => {
      const height = boxRef.current?.clientHeight ?? window.innerHeight;
      const next = Math.max(MIN_ROWS, Math.floor((height - CHROME) / rowHeight));
      setRowsPerPage(next);
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, [rowHeight]);

  const filtered = useMemo(() => {
    const text = keyword.trim().toLowerCase();
    if (!text || !searchText) return items;
    return items.filter((item) => searchText(item).toLowerCase().includes(text));
  }, [items, keyword, searchText]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * rowsPerPage;
  const slice = filtered.slice(start, start + rowsPerPage);

  useEffect(() => {
    setPage(1);
  }, [keyword, rowsPerPage]);

  return (
    <div ref={boxRef} className="flex min-h-0 flex-1 flex-col gap-3">
      {searchText ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-[260px]">
            <Input value={keyword} onChange={(event: { target: { value: string } }) => setKeyword(event.target.value)} placeholder={searchPlaceholder} />
          </div>
          <span className="text-xs text-ws-dim">
            {filtered.length} 个 · 每页 {rowsPerPage} 行
          </span>
          {extra}
        </div>
      ) : null}

      {!items.length ? (
        <p className="m-0 text-sm text-ws-dim">{empty}</p>
      ) : !filtered.length ? (
        <p className="m-0 text-sm text-ws-dim">{noMatch}</p>
      ) : (
        <>
          <ul className="m-0 min-h-0 list-none divide-y divide-ws-border overflow-hidden border-y border-ws-border p-0">
            {slice.map((item, index) => (
              <li key={start + index} style={{ height: rowHeight }} className="flex items-center">
                {renderRow(item)}
              </li>
            ))}
          </ul>
          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-ws-dim">
              <Button disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>
                上一页
              </Button>
              <span className="tabular-nums">
                第 {safePage} / {totalPages} 页
              </span>
              <Button disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>
                下一页
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
