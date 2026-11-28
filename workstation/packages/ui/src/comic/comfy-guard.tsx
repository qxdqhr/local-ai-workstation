import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useSharedWorkstationRuntime } from '../hub/runtime';
import { RuntimeNotice } from '../hub/runtime-notice';
import { Button } from '../primitives';

/**
 * 「ComfyUI 未启动」浮窗（2026-11-19 改成可收起）。
 *
 * 原来固定占右下角 340px，出图检查分格时正好压住画布右下角。
 * 现在可以收成一条窄条（只显示状态 + 展开箭头），状态存在 localStorage，
 * 下次进漫画构建还是你上次的样子。
 */
const STORE_KEY = 'ws.comfyGuard.collapsed';

export default function ComfyGuard() {
  const runtime = useSharedWorkstationRuntime();
  const comfy = runtime.services?.find((service) => service.id === 'comfyui');
  const starting = runtime.pending?.id === 'comfyui' && runtime.pending.action === 'start';
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(STORE_KEY) === '1');
    } catch {
      /* 隐私模式读不到就默认展开 */
    }
  }, []);

  const toggle = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORE_KEY, next ? '1' : '0');
      } catch {
        /* 存不了就只影响这一次 */
      }
      return next;
    });
  };

  if (comfy?.listening && !starting && !runtime.error) return null;
  if (!comfy && !runtime.error) return null;

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-expanded={false}
        aria-label="展开 ComfyUI 服务提示"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded border border-ws-border bg-ws-surface px-2.5 py-1.5 text-xs text-ws-text shadow-sm hover:border-ws-border-strong"
        title="展开 ComfyUI 服务提示"
      >
        <ChevronRight size={14} aria-hidden="true" />
        <span className={starting ? 'text-ws-warn' : 'text-ws-dim'}>
          {starting ? 'ComfyUI 启动中…' : 'ComfyUI 未启动'}
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 grid w-[340px] gap-2 rounded border border-ws-border bg-ws-surface p-3 text-ws-text" aria-label="ComfyUI 服务提示">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold">ComfyUI 服务</span>
        <button
          type="button"
          onClick={toggle}
          aria-expanded
          className="inline-flex items-center gap-0.5 text-xs text-ws-dim hover:text-ws-brand"
          title="收起"
        >
          <ChevronDown size={14} aria-hidden="true" />
          收起
        </button>
      </div>
      <RuntimeNotice runtime={runtime} />
      {!comfy?.listening || starting ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ws-dim" role="status" aria-live="polite">
          <span>{starting ? 'ComfyUI 正在启动…' : 'ComfyUI 未启动'}</span>
          <Button busy={starting} disabled={runtime.pending !== null} onClick={() => void runtime.act('comfyui', 'start')}>
            {starting ? '启动中…' : '启动 ComfyUI'}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
