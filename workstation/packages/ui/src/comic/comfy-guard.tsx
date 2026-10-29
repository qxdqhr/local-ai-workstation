import { useSharedWorkstationRuntime } from '../hub/runtime';
import { RuntimeNotice } from '../hub/runtime-notice';
import { Button } from '../primitives';

/** 与概览共用服务状态、启动操作和显卡占用提示。 */
export default function ComfyGuard() {
  const runtime = useSharedWorkstationRuntime();
  const comfy = runtime.services?.find(service => service.id === 'comfyui');
  const starting = runtime.pending?.id === 'comfyui' && runtime.pending.action === 'start';
  if (comfy?.listening && !starting && !runtime.error) return null;
  if (!comfy && !runtime.error) return null;
  return <div className="grid gap-2">
    <RuntimeNotice runtime={runtime} />
    {!comfy?.listening || starting ? <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-ws-warn bg-ws-surface px-3 py-2 text-[12px]" role="status" aria-live="polite">
      <span>{starting ? 'ComfyUI 正在启动，请稍候…' : 'ComfyUI 没在运行，出图会失败。'}</span>
      <Button busy={starting} disabled={runtime.pending !== null} onClick={() => void runtime.act('comfyui', 'start')}>
        {starting ? '启动中…' : '启动 ComfyUI'}
      </Button>
    </div> : null}
  </div>;
}
