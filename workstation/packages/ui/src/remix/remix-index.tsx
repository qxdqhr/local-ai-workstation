"use client";

import { useCallback, useState } from 'react';
import { remixClient, type RemixStatusView } from '../shared/api/remix-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { ListPage } from '../shared/ui/page-layout';
import { PageError, PageEmpty, PageLoading } from '../shared/ui/page-feedback';
import { Button } from '../primitives';

function fmtBytes(n: number | null): string {
  if (n == null) return '—';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function RemixIndex() {
  const { data, error, refresh, loading } = useDomainResource(remixClient.status, 'remix');
  const [openError, setOpenError] = useState('');
  const [opening, setOpening] = useState('');

  const openProject = useCallback(async (relPath: string) => {
    setOpening(relPath);
    setOpenError('');
    try {
      await remixClient.open(relPath);
    } catch (problem) {
      setOpenError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setOpening('');
    }
  }, []);

  const status = data as RemixStatusView | null;

  return (
    <ListPage>
      {error ? <PageError task="读取 Remix 环境" onRetry={refresh}>读不到环境状态：{error}</PageError> : null}
      {loading && !data ? <PageLoading>读取环境…</PageLoading> : null}

      {status ? (
        <div className="mt-4 flex flex-col gap-6">
          <section>
            <h2 className="m-0 mb-3 text-base font-semibold">环境自检</h2>
            <div className="grid gap-2 text-sm">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-semibold">REAPER</span>
                <span className={status.reaper.installed ? 'text-ws-ok' : 'text-ws-bad'}>
                  {status.reaper.installed ? '已安装' : '未找到'}
                </span>
                <code className="font-ws-mono text-xs text-ws-dim">{status.reaper.path}</code>
              </div>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-semibold">Kong 琴引擎</span>
                <span className={status.kongAudio.installed ? 'text-ws-ok' : 'text-ws-bad'}>
                  {status.kongAudio.installed
                    ? `已找到 ${status.kongAudio.executables.length} 个可执行文件`
                    : '未在 KongAudio 目录找到可执行文件'}
                </span>
              </div>
              <ul className="m-0 list-none divide-y divide-ws-border border-y border-ws-border">
                {status.archives.map((file) => (
                  <li key={file.name} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                    <span>{file.name}</span>
                    <span className="text-xs text-ws-dim">
                      {file.present ? fmtBytes(file.sizeBytes) : '未下载'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="border-t border-ws-border pt-6">
            <h2 className="m-0 mb-3 text-base font-semibold">工程入口</h2>
            {openError ? <p className="mt-0 text-sm text-ws-bad">{openError}</p> : null}
            {status.projects.length ? (
              <ul className="m-0 list-none divide-y divide-ws-border border-y border-ws-border">
                {status.projects.map((project) => (
                  <li key={project.relPath} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <strong className="text-sm">{project.name}</strong>
                      <p className="m-0 text-xs text-ws-dim">
                        <code>{project.relPath}</code> · {new Date(project.mtime).toLocaleString()} · {fmtBytes(project.sizeBytes)}
                      </p>
                    </div>
                    <Button
                      tone="primary"
                      busy={opening === project.relPath}
                      disabled={!status.reaper.installed}
                      onClick={() => void openProject(project.relPath)}
                    >
                      用 REAPER 打开
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <PageEmpty title="还没有 .rpp 工程">
                把 REAPER 工程放到 <code className="font-ws-mono text-xs">work/projects</code> 下后会自动列出。
              </PageEmpty>
            )}
          </section>

          <section className="border-t border-ws-border pt-6">
            <h2 className="m-0 mb-2 text-base font-semibold">F 小调五声音阶速查</h2>
            <p className="mt-0 text-sm text-ws-dim">
              {status.guide.key} · BPM {status.guide.bpm} · {status.guide.timeSignature} · 来源 {status.guide.sourceDoc}
            </p>
            <p className="text-sm">
              <span className="text-ws-dim">安全音：</span>
              {status.guide.pentatonicNotes.join('、')}
            </p>
            <h3 className="mb-2 mt-4 text-sm font-semibold">旋律改音</h3>
            <ul className="m-0 list-disc pl-5 text-sm text-ws-text">
              {status.guide.melodyRules.map((rule) => (
                <li key={rule.from}>
                  <strong>{rule.from}</strong>：{rule.action}
                </li>
              ))}
            </ul>
            <h3 className="mb-2 mt-4 text-sm font-semibold">和弦减法</h3>
            <ul className="m-0 list-none divide-y divide-ws-border border-y border-ws-border text-sm">
              {status.guide.chordRules.map((rule) => (
                <li key={rule.title} className="py-2">
                  <strong>{rule.title}</strong>
                  <p className="m-0 mt-1 text-ws-dim">{rule.body}</p>
                </li>
              ))}
            </ul>
            <p className="mb-0 mt-4 text-xs text-ws-dim">验收：{status.guide.acceptance}</p>
          </section>
        </div>
      ) : null}
    </ListPage>
  );
}