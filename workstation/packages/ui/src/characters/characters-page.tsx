"use client";

/**
 * 角色模块（2026-11-19 新增）。
 *
 * 这里**只读**：角色的真源是提示词库里 `usage: 'character'` 的条目，
 * 新增/修改都去「提示词库」做；本页只负责查、筛、复制外观串，
 * 好让「脚本构建 / 漫画构建」选角色时有个统一入口。
 */

import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { Field, Input, Select } from '../primitives';

interface CharacterRow {
  key: string;
  name: string;
  text: string;
  work: string;
  tags: string[];
  id: string;
  revision?: number;
}

const WORK_LABEL: Record<string, string> = {
  all: '全部作品',
  idolmaster: '学园偶像大师',
  arknights: '明日方舟',
  vocaloid: 'VOCALOID',
};

export function CharactersPage() {
  const [rows, setRows] = useState<CharacterRow[] | null>(null);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [work, setWork] = useState('all');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const response = await fetch(api('/characters'), { cache: 'no-store' });
        const body = (await response.json().catch(() => ({}))) as { items?: CharacterRow[]; error?: string };
        if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`);
        if (alive) setRows(Array.isArray(body.items) ? body.items : []);
      } catch (problem) {
        if (alive) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const works = useMemo(() => {
    const set = new Set((rows ?? []).map((row) => row.work).filter(Boolean));
    return ['all', ...[...set].sort()];
  }, [rows]);

  const filtered = useMemo(() => {
    const text = keyword.trim().toLowerCase();
    return (rows ?? []).filter((row) => {
      if (work !== 'all' && row.work !== work) return false;
      if (!text) return true;
      return (
        row.key.toLowerCase().includes(text) ||
        row.name.toLowerCase().includes(text) ||
        row.text.toLowerCase().includes(text)
      );
    });
  }, [rows, keyword, work]);

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 pt-5 pb-10 sm:px-7">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-[240px]">
          <Field label="搜索">
            <Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="角色 key / 中文名 / 外观" />
          </Field>
        </div>
        <div className="w-[160px]">
          <Field label="作品">
            <Select value={work} onChange={(event) => setWork(event.target.value)}>
              {works.map((item) => (
                <option key={item} value={item}>
                  {WORK_LABEL[item] ?? item}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <p className="m-0 pb-2 text-xs text-ws-dim">
          共 {filtered.length} / {rows?.length ?? 0} 个角色
        </p>
      </div>

      {error ? <PageError task="无法读取角色" onRetry={() => window.location.reload()}>{error}</PageError> : null}
      {!error && rows == null ? <PageLoading>读取角色…</PageLoading> : null}

      {filtered.length ? (
        <div className="divide-y divide-ws-border border-y border-ws-border">
          {filtered.map((row) => (
            <div key={row.id || row.key} className="flex flex-col gap-1 py-2.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <code className="font-ws-mono text-xs text-ws-text">{row.key}</code>
                <span className="text-sm">{row.name !== row.key ? row.name : ''}</span>
                {row.work ? <span className="text-xs text-ws-dim">{WORK_LABEL[row.work] ?? row.work}</span> : null}
                <button
                  type="button"
                  className="ml-auto text-xs text-ws-brand hover:underline"
                  onClick={() => void navigator.clipboard?.writeText(row.text)}
                >
                  复制外观串
                </button>
              </div>
              <p className="m-0 break-words font-ws-mono text-xs text-ws-dim">{row.text}</p>
            </div>
          ))}
        </div>
      ) : rows != null ? (
        <p className="m-0 text-sm text-ws-dim">没有匹配的角色。</p>
      ) : null}

      <p className="m-0 text-xs text-ws-dim">
        角色由「提示词库」里的 <code className="font-ws-mono">用途 = 角色</code> 条目提供；新增或修改请去
        提示词库，定时任务抓到的新角色也直接写在那里。
      </p>
    </div>
  );
}
