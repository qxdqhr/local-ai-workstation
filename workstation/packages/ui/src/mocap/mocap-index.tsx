"use client";

import { useCallback, useState } from 'react';
import { mocapClient, type MocapStatusView } from '../shared/api/mocap-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { ListPage } from '../shared/ui/page-layout';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { Button } from '../primitives';

export default function MocapIndex() {
  const { data, error, refresh, loading } = useDomainResource(mocapClient.status, 'mocap', undefined, 8000);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (kind: 'start' | 'stop' | 'check') => {
    setBusy(true);
    setActionError('');
    try {
      const fn = kind === 'start' ? mocapClient.start : kind === 'stop' ? mocapClient.stop : mocapClient.recheck;
      await fn();
      await refresh();
    } catch (problem) {
      setActionError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }, [refresh]);

  const status = data as MocapStatusView | null;

  return (
    <ListPage>
      {error ? <PageError task="读取动捕状态" onRetry={refresh}>读不到 FlowHMR 状态：{error}</PageError> : null}
      {loading && !data ? <PageLoading>读取状态…</PageLoading> : null}

      {status ? (
        <div className="mt-4 flex flex-col gap-6">
          <section>
            <h2 className="m-0 mb-2 text-base font-semibold">硬件与适用范围</h2>
            <p className="m-0 text-sm text-ws-dim">{status.limits.message}</p>
          </section>

          <section className="border-t border-ws-border pt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-base font-semibold">服务状态</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Button busy={busy} disabled={status.busy} onClick={() => void run('check')}>
                  重新检查安装
                </Button>
                <Button busy={busy} disabled={status.busy || !status.appPresent} onClick={() => void run('start')}>
                  启动
                </Button>
                <Button tone="danger" busy={busy} disabled={status.busy || !status.listening} onClick={() => void run('stop')}>
                  停止
                </Button>
                {status.url && status.healthOk ? (
                  <Button
                    tone="primary"
                    onClick={() => {
                      window.open(status.url!, '_blank', 'noopener,noreferrer');
                    }}
                  >
                    在浏览器打开
                  </Button>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <span className={status.appPresent ? 'text-ws-ok' : 'text-ws-bad'}>{status.appPresent ? '程序目录就绪' : '未找到 FlowHMR'}</span>
              <span className={status.listening ? 'text-ws-ok' : 'text-ws-dim'}>{status.listening ? `端口 ${status.port} 监听中` : '端口未监听'}</span>
              <span className={status.healthOk ? 'text-ws-ok' : 'text-ws-bad'}>{status.healthOk ? '/api/info 正常' : '健康检查未通过'}</span>
              <span className={status.install.ready ? 'text-ws-ok' : 'text-ws-warn'}>{status.install.ready ? '安装检查就绪' : '安装检查未就绪'}</span>
            </div>
            {!status.appPresent ? (
              <p className="mb-0 mt-3 text-sm text-ws-dim">
                预期路径：<code className="font-ws-mono text-xs">{status.appRoot}</code>
              </p>
            ) : null}
            {actionError ? <p className="mb-0 mt-3 text-sm text-ws-bad">{actionError}</p> : null}
          </section>

          <section className="border-t border-ws-border pt-6">
            <h2 className="m-0 mb-2 text-base font-semibold">安装检查摘要</h2>
            {status.install.error ? <p className="m-0 text-sm text-ws-warn">{status.install.error}</p> : null}
            {status.install.ranAt ? (
              <p className="mb-2 mt-0 text-xs text-ws-dim">上次检查：{new Date(status.install.ranAt).toLocaleString()}</p>
            ) : (
              <p className="mb-2 mt-0 text-xs text-ws-dim">尚未缓存检查结果</p>
            )}
            {status.install.items.length ? (
              <ul className="m-0 list-none divide-y divide-ws-border border-y border-ws-border text-sm">
                {status.install.items.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                    <span>{item.label}</span>
                    <span className="text-xs text-ws-dim">
                      {item.ready ? '就绪' : '缺失'}
                      {item.detail ? ` · ${item.detail}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-sm text-ws-dim">点「重新检查安装」运行 check_install.py</p>
            )}
          </section>
        </div>
      ) : null}
    </ListPage>
  );
}