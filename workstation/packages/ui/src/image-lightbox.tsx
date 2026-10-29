"use client";

/**
 * 全屏看图。点击背景或 Esc 关闭；打开时锁住页面滚动，焦点落在关闭按钮上。
 *
 * 图片用 contain 撑满视口，不做缩放控件 —— 这是「看清这一格」而不是图片编辑器。
 */

import { useEffect, useRef } from "react";

export interface LightboxImage {
  src: string;
  alt: string;
  /** 可选副文案（如提示词 / 采样参数），显示在图片下方。 */
  caption?: string;
}

export function ImageLightbox({ image, onClose }: { image: LightboxImage; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-3 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`全屏查看：${image.alt}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="关闭全屏预览"
        title="关闭（Esc）"
        className="absolute right-3 top-3 z-10 inline-flex size-10 items-center justify-center rounded-full border-ws-border bg-ws-surface text-ws-text transition-colors hover:bg-ws-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5"
      >
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
        </svg>
      </button>

      <div
        className="flex max-h-full max-w-full flex-col items-center gap-3"
        onClick={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <img
          src={image.src}
          alt={image.alt}
          className="max-h-[min(78vh,100%)] max-w-full select-none object-contain"
        />
        {image.caption ? (
          <pre className="max-h-[18vh] w-full max-w-[min(720px,92vw)] overflow-auto whitespace-pre-wrap break-words rounded border border-white/15 bg-black/60 px-3 py-2 font-ws-mono text-[11px] leading-relaxed text-white/85">
            {image.caption}
          </pre>
        ) : null}
      </div>
    </div>
  );
}
