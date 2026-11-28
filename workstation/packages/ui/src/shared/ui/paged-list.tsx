"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pin } from 'lucide-react';
import { Button, Input } from '../../primitives';
import { useSectionActive } from '../../app/section-active';

export interface PagedListProps<T> {
  items: T[];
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
  projectId?: (item: T) => string;
  scrollKey?: string;
}

const BATCH_SIZE = 50;
const listPositions = new Map<string, { top: number; keyword: string; limit: number }>();
const cardGrid = { gridTemplateColumns: "repeat(auto-fill, minmax(min(290px, 100%), 1fr))" };
const PROJECT_PINS_KEY = 'ws:project-pins:shared';
const PROJECT_PINS_EVENT = 'ws:project-pins-updated';
const LEGACY_PIN_SECTIONS = ['script', 'comic', 'dub', 'animate'];
let sessionPins: string[] = [];

function parsePins(value: string | null): string[] {
  try {
    const saved: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function readPins(): string[] {
  try {
    const shared = localStorage.getItem(PROJECT_PINS_KEY);
    if (shared !== null) {
      sessionPins = parsePins(shared);
      return sessionPins;
    }
    const migrated = [...new Set(LEGACY_PIN_SECTIONS.flatMap(section =>
      parsePins(localStorage.getItem(`ws:project-pins:${section}`))))];
    sessionPins = migrated.length ? migrated : sessionPins;
    localStorage.setItem(PROJECT_PINS_KEY, JSON.stringify(sessionPins));
  } catch { /* Session state stays available when storage is blocked. */ }
  return sessionPins;
}

export function PagedList<T>({
  items,
  searchText,
  searchPlaceholder = '搜索',
  renderRow,
  empty = '还没有项目。',
  noMatch = '没有匹配的项目。',
  extra,
  projectId,
  scrollKey,
}: PagedListProps<T>) {
  const [position] = useState(() => {
    if (!scrollKey) return { top: 0, keyword: '', limit: BATCH_SIZE };
    const saved = listPositions.get(scrollKey) ?? { top: 0, keyword: '', limit: BATCH_SIZE };
    listPositions.set(scrollKey, saved);
    return saved;
  });
  const [keyword, setKeyword] = useState(position.keyword);
  const [visibleLimit, setVisibleLimit] = useState(position.limit);
  const listRef = useRef<HTMLDivElement>(null);
  const active = useSectionActive();
  const [pinned, setPinned] = useState<string[]>([]);
  const pinsEnabled = Boolean(projectId);

  useEffect(() => {
    if (!pinsEnabled) return;
    const sync = () => setPinned(sessionPins);
    const onStorage = (event: StorageEvent) => {
      if (event.key === PROJECT_PINS_KEY || event.key === null) {
        sessionPins = parsePins(event.newValue);
        setPinned(sessionPins);
      }
    };
    setPinned(readPins());
    window.addEventListener(PROJECT_PINS_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PROJECT_PINS_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, [pinsEnabled]);

  useLayoutEffect(() => {
    const frame = listRef.current?.closest<HTMLElement>('[data-list-scroll-frame]');
    if (!scrollKey || !frame || !active) return;
    const save = () => {
      if (frame.getClientRects().length) position.top = frame.scrollTop;
    };
    const restore = requestAnimationFrame(() => {
      frame.scrollTop = position.top;
      frame.addEventListener('scroll', save, { passive: true });
    });
    return () => {
      cancelAnimationFrame(restore);
      frame.removeEventListener('scroll', save);
    };
  }, [active, position, scrollKey]);

  function togglePin(id: string) {
    const current = sessionPins;
    sessionPins = current.includes(id) ? current.filter(value => value !== id) : [id, ...current];
    try { localStorage.setItem(PROJECT_PINS_KEY, JSON.stringify(sessionPins)); } catch { /* Session state still works. */ }
    window.dispatchEvent(new Event(PROJECT_PINS_EVENT));
  }

  const matching = useMemo(() => {
    const text = keyword.trim().toLowerCase();
    return items.filter(item => !text || !searchText || searchText(item).toLowerCase().includes(text));
  }, [items, keyword, searchText]);

  const pinRank = new Map(pinned.map((id, index) => [id, index]));
  const pinnedItems = projectId ? matching.filter(item => pinRank.has(projectId(item)))
    .sort((a, b) => pinRank.get(projectId(a))! - pinRank.get(projectId(b))!) : [];
  const regularItems = projectId ? matching.filter(item => !pinRank.has(projectId(item))) : matching;
  const visibleItems = regularItems.slice(0, visibleLimit);
  const remaining = regularItems.length - visibleItems.length;

  function projectRow(item: T, index: number, isPinned = false) {
    const id = projectId?.(item);
    return (
      <li key={id ?? index} className="flex min-w-0 items-start gap-2 rounded-lg border border-ws-border bg-ws-surface px-3 py-3">
        {id === undefined ? renderRow(item) : <>
          <button type="button" className={`grid size-8 shrink-0 place-items-center rounded hover:bg-ws-raised ${isPinned ? 'text-ws-text' : 'text-ws-dim'}`}
            aria-pressed={isPinned} aria-label={`${isPinned ? '取消置顶' : '置顶项目'} ${id}`}
            title={isPinned ? '取消置顶' : '置顶项目'} onClick={() => togglePin(id)}>
            <Pin size={16} fill={isPinned ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">{renderRow(item)}</div>
        </>}
      </li>
    );
  }

  return (
    <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-3">
      {searchText ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-[260px]">
            <Input value={keyword} onChange={event => {
              position.keyword = event.target.value;
              position.limit = BATCH_SIZE;
              position.top = 0;
              const frame = listRef.current?.closest<HTMLElement>('[data-list-scroll-frame]');
              if (frame) frame.scrollTop = 0;
              setKeyword(position.keyword);
              setVisibleLimit(position.limit);
            }} placeholder={searchPlaceholder} />
          </div>
          <span className="text-xs text-ws-dim">
            共 {items.length} 个项目{keyword.trim() ? ` · 匹配 ${matching.length} 个` : ""} · 已显示 {visibleItems.length + pinnedItems.length} 个
          </span>
          {extra}
        </div>
      ) : null}

      {pinnedItems.length ? (
        <section aria-label="已置顶" className="shrink-0">
          <h2 className="m-0 pb-1 text-sm font-medium">已置顶 · {pinnedItems.length}</h2>
          <ul style={cardGrid} className="m-0 grid list-none gap-3 p-0">
            {pinnedItems.map((item, index) => projectRow(item, index, true))}
          </ul>
        </section>
      ) : null}

      {!items.length ? <p className="m-0 text-sm text-ws-dim">{empty}</p> : null}
      {items.length > 0 && !matching.length ? <p className="m-0 text-sm text-ws-dim">{noMatch}</p> : null}
      {visibleItems.length ? (
        <ul style={cardGrid} className="m-0 grid list-none gap-3 p-0">
          {visibleItems.map((item, index) => projectRow(item, index))}
        </ul>
      ) : null}
      {remaining > 0 ? (
        <div className="flex justify-center py-2">
          <Button onClick={() => {
            position.limit = visibleLimit + BATCH_SIZE;
            setVisibleLimit(position.limit);
          }}>
            加载更多（{Math.min(BATCH_SIZE, remaining)} 个）
          </Button>
        </div>
      ) : null}
    </div>
  );
}
