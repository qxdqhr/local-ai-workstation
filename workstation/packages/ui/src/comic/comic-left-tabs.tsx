"use client";

/**
 * 漫画构建 · 左栏分区 tab 条（AUDIT-004）。
 *
 * 从 `comic-workspace.tsx`（1500+ 行）里拆出来的第一块视图：
 * 这一条只管「切左栏分区」，含左右方向键漫游（ARIA tabs 模式），
 * 不碰项目数据、草稿、作业状态。拆出来之后工作台里少一段重复的键盘逻辑。
 */

import { useRef } from 'react';

export type ComicLeftTab = 'group' | 'settings' | 'lora' | 'persona' | 'actions';

/** 键与显示名分开：键是给 aria-controls 用的，显示名可以更短（「分组」「设定」） */
export const COMIC_LEFT_TABS: { key: ComicLeftTab; label: string; short: string }[] = [
  { key: 'group', label: '风格分组', short: '分组' },
  { key: 'settings', label: '项目设定', short: '设定' },
  { key: 'lora', label: 'LoRA', short: 'LoRA' },
  { key: 'persona', label: '角色管理', short: '角色' },
  { key: 'actions', label: '操作', short: '操作' },
];

const TAB_CLASS =
  'rounded-none! active:translate-y-0! group relative inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-0 border-b-2 border-transparent bg-transparent px-2 text-sm text-ws-dim hover:bg-ws-raised hover:text-ws-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ws-brand aria-selected:border-ws-text aria-selected:bg-ws-raised aria-selected:font-semibold aria-selected:text-ws-text';
const COUNT_CLASS = 'text-xs font-normal tabular-nums text-ws-dim';

export function ComicLeftTabs({
  current,
  onChange,
  loraCount = 0,
}: {
  current: ComicLeftTab;
  onChange: (next: ComicLeftTab) => void;
  /** LoRA 面板上那个小数字：有配置时才显示 */
  loraCount?: number;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(event: React.KeyboardEvent) {
    const keys = COMIC_LEFT_TABS.map((tab) => tab.key);
    const index = keys.indexOf(current);
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % keys.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + keys.length) % keys.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = keys.length - 1;
    else return;
    event.preventDefault();
    const key = keys[next];
    onChange(key);
    refs.current[key]?.focus();
  }

  return (
    <div className="comic-pane-tabs flex-none border-b border-ws-border bg-ws-surface px-2">
      <div
        className="flex min-h-11 min-w-0 flex-nowrap overflow-x-auto [scrollbar-width:none]"
        role="tablist"
        aria-label="左栏分区"
        onKeyDown={onKeyDown}
      >
        {COMIC_LEFT_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`lefttab-${tab.key}`}
            aria-selected={current === tab.key}
            aria-controls={`leftpanel-${tab.key}`}
            aria-label={tab.label}
            title={tab.label}
            tabIndex={current === tab.key ? 0 : -1}
            className={TAB_CLASS}
            onClick={() => onChange(tab.key)}
            ref={(element) => {
              refs.current[tab.key] = element;
            }}
          >
            {tab.short}
            {tab.key === 'lora' && loraCount > 0 ? (
              <span className={COUNT_CLASS} aria-hidden="true">
                {loraCount}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}
