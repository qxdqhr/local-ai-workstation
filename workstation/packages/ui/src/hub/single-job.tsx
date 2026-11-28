/**
 * 单次作业页：不经过主题路线的文生图 / 念稿入口，外加最近作业。
 *
 * 三个子功能（最近作业 / 快速提交 / ComfyUI 直出）原来是竖着叠在一页里的，
 * 一屏塞不下、还得一直往下滚。现在收成三个页签，页面本身不再滚 ——
 * 滚的是每个页签自己的内容区（最近作业那张卡片内部滚动）。
 *
 * runtime 由 WorkstationRoot 持有，所以三个页签看到的是同一份服务 / 作业状态。
 */

import { useState } from 'react';
import { Button, Tabs } from '../primitives';
import { ComfyExternalPanel, JobsPanel, SubmitJobCard } from './jobs';
import { RuntimeNotice } from './runtime-notice';
import type { WorkstationRuntime } from './runtime';

type SingleTab = 'jobs' | 'image' | 'tts' | 'comfy';

export default function SingleJobPage({
  runtime,
  buildStamp = '',
  buildId = '',
}: {
  runtime: WorkstationRuntime;
  buildStamp?: string;
  buildId?: string;
}) {
  const total = runtime.services?.length ?? 0;
  const servicePill =
    runtime.services == null
      ? '读取服务…'
      : runtime.running > 0
        ? `${runtime.running}/${total} 个服务在听`
        : '全部服务停止';
  const [tab, setTab] = useState<SingleTab>('jobs');

  return (
    <div
      className="flex h-full min-h-0 flex-col overflow-hidden bg-ws-canvas px-4 pt-5 pb-4 sm:px-7 font-ws-sans text-ws-text"
      data-ws-build={buildId}
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-y-3">
        <div className="flex flex-none items-center gap-2">
          <span className={runtime.running > 0 ? 'text-xs text-ws-ok' : 'text-xs text-ws-dim'}>{servicePill}</span>
          <Button onClick={() => void runtime.load()} busy={runtime.busy}>
            {runtime.busy ? '读取中…' : '刷新'}
          </Button>
        </div>
      </header>

      <RuntimeNotice runtime={runtime} />

      <div className="mb-3 mt-1">
        <Tabs
          label="单次作业分区"
          value={tab}
          onChange={(key) => setTab(key as SingleTab)}
          items={[
            { key: 'jobs', label: '最近作业' },
            { key: 'image', label: '文生图' },
            { key: 'tts', label: '念稿' },
            { key: 'comfy', label: 'ComfyUI 直出' },
          ]}
        />
      </div>

      <div className="min-h-0 flex-1">
        {tab === 'jobs' ? (
          <div className="flex h-full min-h-0 flex-col">
            <JobsPanel jobs={runtime.jobs} busy={runtime.busy} log={runtime.log} onOpenLog={(id) => void runtime.openLog(id)} />
          </div>
        ) : null}
        {(tab === 'image' || tab === 'tts') ? (
          <div className="h-full overflow-auto pb-2">
            <div className="max-w-[620px]">
              <SubmitJobCard key={tab} kind={tab === 'tts' ? 'tts' : 'image'} onCreated={runtime.load} />
            </div>
          </div>
        ) : null}
        {tab === 'comfy' ? (
          <div className="h-full overflow-auto pb-2">
            <ComfyExternalPanel />
          </div>
        ) : null}
      </div>

      <footer className="mt-3 flex flex-wrap items-baseline justify-between gap-y-1 border-t border-ws-border pt-2 text-xs text-ws-dim">
        <span className="min-w-0 truncate">
          引擎根目录 <code className="font-ws-mono">{runtime.root ?? '—'}</code>
        </span>
        {buildStamp ? <span className="font-ws-mono">{buildStamp}</span> : null}
      </footer>
    </div>
  );
}