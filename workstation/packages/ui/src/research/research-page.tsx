"use client";

/**
 * 选题库（2026-11-19 从脚本构建里独立出来）。
 *
 * 数据来自 `GET /api/comic/research-pool`（外部素材：官方 news / B站搜索 / GitHub）。
 * 这里只有一个子页签「外部选题」，后续再加「热点选题」「已用选题」也只是往 items 里加。
 */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { Tabs } from '../primitives';

interface ResearchCard {
  id: string;
  source: string;
  category: string;
  title: string;
  url: string;
}

interface ResearchPool {
  updatedAt?: string;
  pending: number;
  total: number;
  recent: ResearchCard[];
}

const SOURCE_LABEL: Record<string, string> = {
  official: '官方',
  bilibili: 'B站',
  github: 'GitHub',
};

const CATEGORY_LABEL: Record<string, string> = {
  'new-character': '新角色',
  'new-song': '新曲',
  event: '活动',
  goods: '周边',
  media: '媒体',
  other: '其它',
};

type ResearchTab = 'external';

function formatWhen(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d.toLocaleString('zh-CN', { hour12: false }) : iso;
}

export function ResearchPage() {
  const [tab, setTab] = useState<ResearchTab>('external');
  const [pool, setPool] = useState<ResearchPool | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await fetch(api('/comic/research-pool'), { cache: 'no-store' });
      const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) throw new Error(String(body.error ?? `HTTP ${response.status}`));
      setPool({
        updatedAt: typeof body.updatedAt === 'string' ? body.updatedAt : undefined,
        pending: Number(body.pending) || 0,
        total: Number(body.total) || 0,
        recent: Array.isArray(body.recent) ? (body.recent as ResearchCard[]) : [],
      });
      setError('');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-4 px-4 pt-5 pb-10 sm:px-7">
      <Tabs
        label="选题库子页"
        value={tab}
        onChange={(key) => setTab(key as ResearchTab)}
        items={[{ key: 'external', label: '外部选题' }]}
      />

      {error ? <PageError task="无法读取选题库" onRetry={() => void load()}>{error}</PageError> : null}
      {!error && pool == null ? <PageLoading>读取选题库…</PageLoading> : null}

      {pool ? (
        <>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
            <span>
              {pool.pending} 张待用
              <span className="text-ws-dim"> · 共 {pool.total} 张</span>
            </span>
            <span className="text-xs text-ws-dim">最近同步：{formatWhen(pool.updatedAt)}</span>
          </div>

          {pool.recent.length ? (
            <ul className="m-0 grid list-none gap-0 divide-y divide-ws-border border-y border-ws-border p-0">
              {pool.recent.map((card) => (
                <li key={card.id} className="grid gap-0.5 py-2">
                  <div className="flex flex-wrap gap-x-3 text-xs text-ws-dim">
                    <span>{SOURCE_LABEL[card.source] ?? card.source}</span>
                    <span>{CATEGORY_LABEL[card.category] ?? card.category}</span>
                  </div>
                  <a
                    href={card.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-ws-text hover:underline"
                  >
                    {card.title}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-sm text-ws-dim">暂无外部选题，等下次同步。</p>
          )}

          <p className="m-0 text-xs text-ws-dim">
            同步由「定时任务 → 素材搜集」驱动（默认每 6 小时），写入后这里的待用数会跟着变。
          </p>
        </>
      ) : null}
    </div>
  );
}
