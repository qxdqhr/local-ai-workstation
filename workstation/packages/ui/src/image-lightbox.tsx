"use client";
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * 全屏看图（2026-11-19 重做）。
 *
 * 老版只有 contain 铺满视口：竖版 1080×1920 的图在宽屏上一个放大就上下被切掉，
 * 用户根本看不全整张。现在：
 * - 打开时「整张装进视口」（contain），先保证看全
 * - 滚轮缩放（0.2×~6×），双击在「适应窗口 / 200%」之间切换
 * - 放大后可按住拖动平移；Esc 或点背景关闭
 * - 底部有缩放比例、缩小/放大/适应窗口三个按钮
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export interface LightboxImage {
  video?: boolean;
  src: string;
  alt: string;
  /** 可选副文案（如提示词 / 采样参数），显示在图片下方。 */
  caption?: string;
}

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 6;
const GALLERY_ARROW = "absolute top-1/2 z-30 flex min-h-20 w-14 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-lg border border-white/30 bg-neutral-900/95 px-1 text-xs font-semibold text-white shadow-lg enabled:hover:bg-white enabled:hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:border-white/20 disabled:text-neutral-400 sm:w-[76px]";

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

export function ImageLightbox({ image, onClose, previous, next, position, footer }: {
  image: LightboxImage;
  onClose: () => void;
  previous?: () => void;
  next?: () => void;
  position?: string;
  footer?: ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragging = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "0") {
        setZoom(1);
        setOffset({ x: 0, y: 0 });
      }
      if (event.key === "+" || event.key === "=") setZoom((z) => clampZoom(z * 1.2));
      if (event.key === "-") setZoom((z) => clampZoom(z / 1.2));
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

  /**
   * 滚轮缩放必须用原生监听：React 的 onWheel 是 passive 的，
   * 里面调 preventDefault 只会得到一条控制台警告，页面照样一起滚（2026-11-20 实测到这条报错）。
   */
  const stageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = stageRef.current;
    if (!node || image.video) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
      setZoom((z) => clampZoom(z * factor));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [image.video]);

  const reset = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col bg-black/90"
      role="dialog"
      aria-modal="true"
      aria-label={`全屏查看：${image.alt}`}
      onKeyDown={(event) => {
        if (!position || event.target instanceof HTMLVideoElement) return;
        const navigate = event.key === 'ArrowLeft' ? previous : event.key === 'ArrowRight' ? next : undefined;
        if (!navigate) return;
        event.preventDefault();
        navigate();
      }}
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
        className="absolute right-3 top-3 z-20 inline-flex size-10 items-center justify-center rounded-full bg-ws-surface text-ws-text transition-colors hover:bg-ws-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5"
      >
        <X size={18} strokeWidth={1.5} aria-hidden="true" />
      </button>

      {position ? (
        <>
          <button type="button" aria-label="上一张" title={previous ? "上一张（左方向键）" : "已是第一张"} disabled={!previous} onClick={previous}
            style={{ top: '50%', left: 16, transform: 'translateY(-50%)', background: '#171717', color: previous ? '#fff' : '#aaa' }}
            className={`${GALLERY_ARROW} left-2 sm:left-4`}>
            <ChevronLeft size={36} strokeWidth={2.5} aria-hidden="true" />
            <span>上一张</span>
          </button>
          <button type="button" aria-label="下一张" title={next ? "下一张（右方向键）" : "已是最后一张"} disabled={!next} onClick={next}
            style={{ top: '50%', right: 16, transform: 'translateY(-50%)', background: '#171717', color: next ? '#fff' : '#aaa' }}
            className={`${GALLERY_ARROW} right-2 sm:right-4`}>
            <ChevronRight size={36} strokeWidth={2.5} aria-hidden="true" />
            <span>下一张</span>
          </button>
        </>
      ) : null}

      <div
        ref={stageRef}
        className="relative min-h-0 flex-1 overflow-hidden"
        onMouseDown={(event) => {
          if (event.button !== 0) return;
          dragging.current = { startX: event.clientX, startY: event.clientY, baseX: offset.x, baseY: offset.y };
        }}
        onMouseMove={(event) => {
          const drag = dragging.current;
          if (!drag) return;
          setOffset({ x: drag.baseX + (event.clientX - drag.startX), y: drag.baseY + (event.clientY - drag.startY) });
        }}
        onMouseUp={() => {
          dragging.current = null;
        }}
        onMouseLeave={() => {
          dragging.current = null;
        }}
        onDoubleClick={() => !image.video && (zoom === 1 ? setZoom(2) : reset())}
      >
        <div className="flex h-full w-full items-center justify-center">
          {image.video ? <video src={image.src} controls playsInline aria-label={image.alt} className="max-h-full max-w-full" /> : <img
            src={image.src}
            alt={image.alt}
            draggable={false}
            className="max-h-full max-w-full select-none object-contain"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              transformOrigin: "center center",
              cursor: zoom > 1 ? "grab" : "zoom-in",
              transition: dragging.current ? "none" : "transform 120ms ease-out",
            }}
          />}
        </div>
      </div>

      <div className="flex flex-none flex-col gap-2 px-3 pb-3 sm:px-5 sm:pb-4">
        {image.caption ? (
          <pre className="m-0 max-h-[16vh] w-full overflow-auto whitespace-pre-wrap break-words rounded border border-white/15 bg-black/60 px-3 py-2 font-ws-mono text-xs leading-relaxed text-white/85">
            {image.caption}
          </pre>
        ) : null}
        {position ? <p className="m-0 text-center text-sm text-white">{position}</p> : null}
        {footer}
        {!image.video ? <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-white/75">
          <button type="button" className="text-white/85 hover:text-white" onClick={() => setZoom((z) => clampZoom(z / 1.2))}>
            缩小
          </button>
          <span className="font-ws-mono">{Math.round(zoom * 100)}%</span>
          <button type="button" className="text-white/85 hover:text-white" onClick={() => setZoom((z) => clampZoom(z * 1.2))}>
            放大
          </button>
          <button type="button" className="text-white/85 hover:text-white" onClick={reset}>
            适应窗口
          </button>
          <span className="text-white/45">滚轮缩放 · 拖动平移 · Esc 关闭</span>
        </div> : null}
      </div>
    </div>
  );
}
