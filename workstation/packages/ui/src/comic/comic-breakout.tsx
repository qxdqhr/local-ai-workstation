import { useEffect, useState } from 'react';
import { errorMessage, isCancelled, mutate, request } from '../shared/api/request';

type BreakoutState = { enabled: boolean; ready: boolean };

function BreakoutToggle({ project, run, panel, onChange }: {
  project: string;
  run: string | null;
  panel: string;
  onChange?: () => void;
}) {
  const query = new URLSearchParams({ project, panel, ...(run ? { run } : {}) });
  const [state, setState] = useState<BreakoutState>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (busy) return;
    const controller = new AbortController();
    const refresh = () => request<BreakoutState>('/comic/breakout?' + query, { signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return;
        setState(result);
        setError('');
      })
      .catch(reason => { if (!isCancelled(reason)) setError(errorMessage(reason)); });
    void refresh();
    const timer = state?.enabled ? window.setInterval(refresh, 5000) : undefined;
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [project, run, panel, busy, state?.enabled]);

  async function change(enabled: boolean) {
    const previous = state;
    if (!previous) return;
    setState({ ...previous, enabled });
    setBusy(true);
    setError('');
    try {
      setState(await mutate<BreakoutState>('comic', '/comic/breakout', { project, run, panel, enabled }, 'POST', project));
      onChange?.();
    } catch (reason) {
      setState(previous);
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-1">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        <input type="checkbox" aria-label={panel + ' 角色出格'} checked={state?.enabled ?? false}
          disabled={busy || state === undefined} onChange={event => void change(event.currentTarget.checked)} />
        {panel}
        {state?.enabled ? <span className="text-xs text-ws-dim">{state.ready ? '双层已生成' : '等待生成或重出'}</span> : null}
      </label>
      {error ? <span className="text-xs text-ws-bad" role="alert">{error}</span> : null}
    </div>
  );
}

export function ComicBreakoutEditor({ project, run, panels, onChange }: {
  project: string;
  run: string | null;
  panels: string[];
  onChange?: () => void;
}) {
  if (!panels.length) return null;
  return (
    <section className="grid gap-2 rounded border border-ws-border p-3" aria-label="角色出格">
      <h3 className="m-0 text-sm font-semibold">角色出格</h3>
      <div className="flex flex-wrap gap-3">
        {panels.map(panel => <BreakoutToggle key={JSON.stringify([project, run, panel])}
          project={project} run={run} panel={panel} onChange={onChange} />)}
      </div>
      <p className="m-0 text-xs text-ws-dim">勾选后生成或重出该格，自动准备背景和透明角色。取消后重新拼页即可恢复普通格框。</p>
    </section>
  );
}
