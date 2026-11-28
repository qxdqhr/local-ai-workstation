"use client";

import { Plus } from 'lucide-react';
import type { Ref } from 'react';

/**
 * 列表页的「新建」浮动按钮。
 *
 * 为什么钉在视口右下角：新建是**列表级**动作，不属于某一行；项目列表长了以后，
 * 顶部的加号要滚回去才够得着。固定定位之后，滚到哪都在手边。
 *
 * z-index 999 是明确要求：要压过分区内容、漫画工作台那个 fixed 操作区（z-60）
 * 和进度条；真正的弹层（Dialog）只在表单里出现，不会和它同屏抢位置。
 *
 * 位置用 `fixed` 而不是绝对定位：`.ws-app` 自己不创建堆叠上下文（无 transform），
 * 所以固定在视口右下；列表滚动不会把它带走。
 */
export function CreateFab({
  label,
  onClick,
  ref,
}: {
  label: string;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      style={{ zIndex: 999 }}
      className="fixed bottom-6 right-6 box-border inline-flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-ws-brand bg-ws-brand text-ws-bg shadow-[0_8px_28px_rgba(0,0,0,0.35)] transition-transform duration-150 hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ws-brand"
    >
      <Plus size={26} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
