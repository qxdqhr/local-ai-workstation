/**
 * 服务 / 作业错误的共用提示条。概览和单次作业页看到的是同一条错误。
 */

import { Button } from '../primitives';
import type { WorkstationRuntime } from './runtime';

export function RuntimeNotice({ runtime }: { runtime: WorkstationRuntime }) {
  if (!runtime.error) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-y-2 rounded-lg border border-ws-bad px-3 py-2.5 text-ws-bad">
      <span className="min-w-0">{runtime.error}</span>
      {runtime.blocker?.kind === 'pinned' ? (
        <Button className="flex-none" onClick={() => void runtime.act(runtime.blocker!.serviceId, 'stop')}>
          停掉 {runtime.blocker.label}
        </Button>
      ) : null}
    </div>
  );
}
