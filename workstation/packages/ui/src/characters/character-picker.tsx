"use client";

import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { Button, Dialog, Field, Input, Select } from '../primitives';

export interface CharacterListItem {
  key: string;
  name: string;
  text: string;
  work: string;
  tags: string[];
  source?: string;
  id: string;
  revision?: number;
}

export interface CharacterPickerDialogProps {
  open: boolean;
  multiple?: boolean;
  max?: number;
  selected: string[];
  onConfirm: (keys: string[], items: CharacterListItem[]) => void;
  onClose: () => void;
}

const WORK_OPTIONS = [
  { value: 'all', label: '全部作品' },
  { value: 'idolmaster', label: '学园偶像大师' },
  { value: 'arknights', label: '明日方舟' },
  { value: 'vocaloid', label: 'VOCALOID' },
] as const;

export function CharacterPickerDialog({ open, multiple = true, max, selected, onConfirm, onClose }: CharacterPickerDialogProps) {
  const [rows, setRows] = useState<CharacterListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [work, setWork] = useState<string>('all');
  const [pending, setPending] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setPending([...selected]);
    setKeyword('');
    setWork('all');
    setError('');
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const response = await fetch(api('/characters'), { cache: 'no-store' });
        const body = (await response.json().catch(() => ({}))) as { items?: CharacterListItem[]; characters?: CharacterListItem[]; error?: string };
        if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`);
        const list = Array.isArray(body.items) ? body.items : Array.isArray(body.characters) ? body.characters : [];
        if (alive) setRows(list);
      } catch (problem) {
        if (alive) setError(problem instanceof Error ? problem.message : String(problem));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [open, selected]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return rows.filter((row) => {
      if (work !== 'all' && row.work !== work) return false;
      if (!q) return true;
      const hay = `${row.key}\n${row.name}\n${row.text}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rows, keyword, work]);

  const limit = multiple ? max : 1;
  const atMax = limit != null && pending.length >= limit;

  function toggle(key: string) {
    setPending((prev) => {
      if (prev.includes(key)) return prev.filter((item) => item !== key);
      if (limit != null && prev.length >= limit) return prev;
      return multiple ? [...prev, key] : [key];
    });
  }

  function confirm() {
    const items = pending.map((key) => rows.find((row) => row.key === key)).filter((row): row is CharacterListItem => !!row);
    onConfirm(pending, items);
  }

  return (
    <Dialog
      open={open}
      title="选择角色"
      onClose={onClose}
      footer={(
        <>
          <Button onClick={onClose}>取消</Button>
          <Button tone="primary" disabled={loading || !pending.length} onClick={confirm}>确定</Button>
        </>
      )}
    >
      <div className="grid max-h-[min(68vh,520px)] gap-3 overflow-hidden" data-character-picker>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="搜索">
            <Input type="search" placeholder="按 key 或外观串筛选" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          </Field>
          <Field label="作品">
            <Select value={work} onChange={(e) => setWork(e.target.value)} aria-label="作品筛选">
              {WORK_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </Select>
          </Field>
        </div>
        {limit === 2 ? (
          <p className="m-0 text-xs text-ws-dim" role="status">
            已选 {pending.length}/2{atMax ? ' · 最多 2 人（双人串另算）' : ''}
          </p>
        ) : null}
        {error ? <p className="m-0 text-xs text-ws-bad" role="alert">{error}</p> : null}
        <Main list={filtered} loading={loading} pending={pending} atMax={atMax} toggle={toggle} />
      </div>
    </Dialog>
  );
}

function Main({ list, loading, pending, atMax, toggle }: {
  list: CharacterListItem[];
  loading: boolean;
  pending: string[];
  atMax: boolean;
  toggle: (key: string) => void;
}) {
  if (loading) return <p className="m-0 text-sm text-ws-dim">正在读取角色库…</p>;
  if (!list.length) return <p className="m-0 text-sm text-ws-dim">没有匹配的角色。</p>;
  return (
    <ul className="m-0 grid list-none gap-2 overflow-y-auto p-0">
      {list.map((row) => {
        const checked = pending.includes(row.key);
        const order = pending.indexOf(row.key);
        const disabled = !checked && atMax;
        return (
          <li key={row.id} className="rounded-lg border border-ws-border p-2">
            <label className={`flex items-start gap-2 text-sm ${disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'}`}>
              <input
                type="checkbox"
                className="mt-1"
                checked={checked}
                disabled={disabled}
                onChange={() => toggle(row.key)}
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  {order >= 0 ? <span className="text-xs font-semibold tabular-nums text-ws-brand">{order + 1}</span> : null}
                  <code className="text-xs">{row.key}</code>
                  {row.work ? <span className="rounded bg-ws-raised px-1.5 py-0.5 text-xs text-ws-dim">{row.work}</span> : null}
                </span>
                <span className="mt-1 line-clamp-2 block text-xs text-ws-dim" title={row.text}>{row.text}</span>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}