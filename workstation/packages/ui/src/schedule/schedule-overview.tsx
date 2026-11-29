"use client";

import { useState } from 'react';
import { Button } from '../primitives';

export interface DailyScheduleOverview {
  timezone: string;
  windowStart: string;
  windowEnd: string;
  slots: { time: string; minute: number; planIds: string[] }[];
  plans: {
    id: string;
    enabled: boolean;
    reservedMinutes: number;
    groupId: string;
    groupLabel: string;
    label: string;
  }[];
}

const trackColors = ['#4269b0', '#8750a1', '#417964', '#bc6c2f', '#687634', '#ad4863'];

export function ScheduleOverview({ overview, busy, onReload }: {
  overview: DailyScheduleOverview;
  busy: boolean;
  onReload: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const byId = new Map(overview.plans.filter(plan => plan.enabled).map(plan => [plan.id, plan]));
  const groups = new Map<string, { label: string; planIds: Set<string> }>();
  for (const plan of byId.values()) {
    const group = groups.get(plan.groupId) ?? { label: plan.groupLabel, planIds: new Set<string>() };
    group.planIds.add(plan.id);
    groups.set(plan.groupId, group);
  }
  const tracks = Array.from(groups, ([id, group], index) => ({
    id,
    ...group,
    color: trackColors[index % trackColors.length],
    slots: overview.slots.filter(slot => slot.planIds.some(planId => group.planIds.has(planId))),
  }));
  const active = tracks.find(track => track.id === selected);
  const rows = active ? active.slots : overview.slots;
  const collisions = overview.slots.filter(slot => slot.planIds.length > 1).length;

  return (
    <section className="grid gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="m-0 text-base font-semibold">每日排程</h2>
          <p className="m-0 text-xs text-ws-dim">{overview.timezone} · {overview.slots.length} 个触发时刻 · {collisions} 个同时触发时刻</p>
        </div>
        <Button busy={busy} disabled={busy} onClick={onReload}>重算下次执行时间</Button>
      </header>
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))' }}>
        <div className="grid content-start gap-3 rounded-lg border border-ws-border p-3">
          <div className="relative mx-auto w-full" style={{ maxWidth: 420, aspectRatio: '1', padding: 24 }}
            role="img" aria-label="24 小时排程圆盘，00 点起顺时针，各色标记代表对应任务的触发时刻">
            <div className="relative rounded-full" style={{ width: '100%', height: '100%', background: 'repeating-conic-gradient(transparent 0deg 14.6deg, rgba(127,127,127,.35) 14.6deg 15deg)' }}>
              {tracks.map((track, index) => (
                <div key={track.id} className="absolute rounded-full" style={{
                  inset: `${index * 6.5}%`, color: track.color,
                  opacity: active && active.id !== track.id ? 0.18 : 1,
                  border: '1px solid color-mix(in srgb, currentColor 35%, transparent)',
                }}>
                  {track.slots.map(slot => (
                    <span key={slot.minute} className="absolute inset-0" style={{ transform: `rotate(${slot.minute / 4}deg)` }}>
                      <span className="absolute" style={{ top: 0, left: '50%', width: 4, height: 10,
                        transform: 'translateX(-50%)', borderRadius: 3, background: 'currentColor' }} />
                    </span>
                  ))}
                </div>
              ))}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center" style={{ pointerEvents: 'none' }}>
                <strong>{active?.label ?? '24 小时'}</strong>
                <span className="text-xs text-ws-dim">{active ? `${active.slots.length} 次触发` : '顺时针读图'}</span>
              </div>
            </div>
            <span className="absolute text-xs" style={{ top: 3, left: '50%', transform: 'translateX(-50%)' }}>00</span>
            <span className="absolute text-xs" style={{ top: '50%', right: 4 }}>06</span>
            <span className="absolute text-xs" style={{ bottom: 3, left: '50%', transform: 'translateX(-50%)' }}>12</span>
            <span className="absolute text-xs" style={{ top: '50%', left: 4 }}>18</span>
          </div>
          <div role="group" aria-label="按任务查看排程" className="flex flex-wrap gap-2">
            <Button aria-pressed={!active} tone={!active ? 'primary' : undefined} onClick={() => setSelected(null)}>全部</Button>
            {tracks.map(track => (
              <Button key={track.id} aria-pressed={active?.id === track.id} onClick={() => setSelected(track.id)}>
                <span aria-hidden="true" style={{ color: track.color }}>●</span> {track.label} · {track.slots.length} 次
              </Button>
            ))}
          </div>
        </div>
        <div className="min-w-0 rounded-lg border border-ws-border p-3">
          <h3 className="mt-0 text-sm font-semibold">每日触发明细</h3>
          {rows.length ? (
            <ol className="m-0 grid list-none gap-1 overflow-y-auto p-0" style={{ maxHeight: 430 }}>
              {rows.map(slot => (
                <li key={slot.minute} className="flex flex-wrap items-baseline gap-2 border-b border-ws-border py-1.5 text-xs">
                  <time className="font-ws-mono">{slot.time}</time>
                  <span>{slot.planIds.filter(id => !active || active.planIds.has(id)).map(id => {
                    const plan = byId.get(id);
                    if (!plan) return id;
                    const label = plan.groupLabel === plan.label ? plan.label : `${plan.groupLabel} · ${plan.label}`;
                    return `${label}（预留 ${plan.reservedMinutes} 分钟）`;
                  }).join('、')}</span>
                  {slot.planIds.length > 1 ? <span className="text-ws-warn">同时触发</span> : null}
                </li>
              ))}
            </ol>
          ) : <p className="text-ws-dim">当天没有启用的触发点。</p>}
        </div>
      </div>
      <p className="m-0 text-xs text-ws-dim">圆盘和明细显示预约开始时间。队列或 GPU 正忙时，已到期的定时任务会等资源空闲后依次执行。</p>
    </section>
  );
}
