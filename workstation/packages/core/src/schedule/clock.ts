import type { CharacterLibPlan, ComicResearchPlan, HotComicPlan, HotVideoPlan, ImageSchedulePlan, LoraPullSchedulePlan, SchedulePlan } from './types.ts';
import { isCharacterLibPlan, isComicResearchPlan, isHotComicPlan, isHotVideoPlan, isImagePlan, isLoraPullPlan } from './types.ts';

interface HourIntervalPlan {
  enabled: boolean;
  intervalHours: number;
  lastRunAt?: string;
}

export function parseHm(hm: string): { hours: number; minutes: number } {
  const match = /^(\d{2}):(\d{2})$/.exec(hm.trim());
  if (!match) throw new Error(`时间格式无效：${hm}`);
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) throw new Error(`时间超出范围：${hm}`);
  return { hours, minutes };
}

export function minutesSinceMidnight(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

/** 窗口起含止不含；支持跨零点（如 22:00–06:00）。 */
export function isWithinWindow(now: Date, start: string, end: string): boolean {
  const startMin = parseHm(start).hours * 60 + parseHm(start).minutes;
  const endMin = parseHm(end).hours * 60 + parseHm(end).minutes;
  const cur = minutesSinceMidnight(now);
  if (startMin < endMin) return cur >= startMin && cur < endMin;
  return cur >= startMin || cur < endMin;
}

/** 以当天 00:00 为基准，向下对齐到间隔网格。 */
export function alignToInterval(now: Date, intervalMinutes: number): Date {
  const aligned = new Date(now);
  aligned.setSeconds(0, 0);
  const total = minutesSinceMidnight(aligned);
  const slot = Math.floor(total / intervalMinutes) * intervalMinutes;
  aligned.setHours(Math.floor(slot / 60), slot % 60, 0, 0);
  return aligned;
}

export function addMinutes(d: Date, minutes: number): Date {
  const out = new Date(d);
  out.setMinutes(out.getMinutes() + minutes);
  return out;
}

function windowStartOnDay(day: Date, windowStart: string): Date {
  const { hours, minutes } = parseHm(windowStart);
  const out = new Date(day);
  out.setHours(hours, minutes, 0, 0);
  return out;
}

function advancePastWindow(candidate: Date, plan: ImageSchedulePlan, intervalMinutes: number): Date {
  if (isWithinWindow(candidate, plan.windowStart, plan.windowEnd)) return candidate;
  const { hours: endH, minutes: endM } = parseHm(plan.windowEnd);
  const endToday = new Date(candidate);
  endToday.setHours(endH, endM, 0, 0);

  const startToday = windowStartOnDay(candidate, plan.windowStart);
  if (candidate < startToday) {
    let slot = alignToInterval(startToday, intervalMinutes);
    if (slot < startToday) slot = addMinutes(slot, intervalMinutes);
    return slot;
  }

  const nextDay = new Date(candidate);
  nextDay.setDate(nextDay.getDate() + 1);
  let slot = alignToInterval(windowStartOnDay(nextDay, plan.windowStart), intervalMinutes);
  const startNext = windowStartOnDay(nextDay, plan.windowStart);
  if (slot < startNext) slot = addMinutes(slot, intervalMinutes);
  if (candidate >= endToday && !isWithinWindow(candidate, plan.windowStart, plan.windowEnd)) return slot;
  return slot;
}

/**
 * 生图：下一次应跑时间。停机不补：due 早于 now 时跳到下一个未来网格点。
 * lastRunAt 存在时从上次实际运行推进。
 */
export function nextDueImage(plan: ImageSchedulePlan, now: Date): Date | null {
  if (!plan.enabled) return null;
  const interval = plan.intervalMinutes;
  let candidate: Date;

  if (plan.lastRunAt && Number.isFinite(Date.parse(plan.lastRunAt))) {
    candidate = addMinutes(new Date(plan.lastRunAt), interval);
    candidate = alignToInterval(candidate, interval);
    if (candidate <= new Date(plan.lastRunAt)) candidate = addMinutes(alignToInterval(new Date(plan.lastRunAt), interval), interval);
  } else {
    candidate = alignToInterval(now, interval);
    if (candidate <= now) candidate = addMinutes(candidate, interval);
  }

  while (candidate <= now) candidate = addMinutes(candidate, interval);

  let guard = 0;
  while (!isWithinWindow(candidate, plan.windowStart, plan.windowEnd) && guard++ < 500) {
    candidate = advancePastWindow(candidate, plan, interval);
    while (candidate <= now) candidate = addMinutes(candidate, interval);
  }

  return candidate;
}

/** 以当天 00:00 为基准，向下对齐到小时间隔网格。 */
export function alignToHourInterval(now: Date, intervalHours: number): Date {
  const aligned = new Date(now);
  aligned.setMinutes(0, 0, 0);
  const slot = Math.floor(aligned.getHours() / intervalHours) * intervalHours;
  aligned.setHours(slot, 0, 0, 0);
  return aligned;
}

export function addHours(d: Date, hours: number): Date {
  const out = new Date(d);
  out.setHours(out.getHours() + hours);
  return out;
}

/**
 * 小时间隔计划：按 intervalHours 对齐（00:00 起算）；当前点已过则排到下一个网格，停机不补。
 */
export function nextDueHourInterval(plan: HourIntervalPlan, now: Date): Date | null {
  if (!plan.enabled) return null;
  const interval = plan.intervalHours;
  let candidate: Date;

  if (plan.lastRunAt && Number.isFinite(Date.parse(plan.lastRunAt))) {
    candidate = addHours(new Date(plan.lastRunAt), interval);
    candidate = alignToHourInterval(candidate, interval);
    if (candidate <= new Date(plan.lastRunAt)) {
      candidate = addHours(alignToHourInterval(new Date(plan.lastRunAt), interval), interval);
    }
  } else {
    candidate = alignToHourInterval(now, interval);
    if (candidate <= now) candidate = addHours(candidate, interval);
  }

  while (candidate <= now) candidate = addHours(candidate, interval);
  return candidate;
}

/** 素材搜集：按 intervalHours 对齐。 */
export function nextDueComicResearch(plan: ComicResearchPlan, now: Date): Date | null {
  return nextDueHourInterval(plan, now);
}

/** 热点出漫画：与素材搜集同一套小时间隔网格。 */
export function nextDueHotComic(plan: HotComicPlan, now: Date): Date | null {
  return nextDueHourInterval(plan, now);
}

/** 热点有声成片：与热点出漫画同一套 12 小时网格。 */
export function nextDueHotVideo(plan: HotVideoPlan, now: Date): Date | null {
  return nextDueHourInterval(plan, now);
}

/** 拉取模型：每日 dailyAt 一次；当天已过则排到明天，不补跑。 */
export function nextDueLoraPull(plan: Pick<LoraPullSchedulePlan, "dailyAt" | "enabled" | "lastRunAt">, now: Date): Date | null {
  if (!plan.enabled) return null;
  const { hours, minutes } = parseHm(plan.dailyAt);

  if (plan.lastRunAt && Number.isFinite(Date.parse(plan.lastRunAt))) {
    const lastRun = new Date(plan.lastRunAt);
    const sameDay =
      lastRun.getFullYear() === now.getFullYear()
      && lastRun.getMonth() === now.getMonth()
      && lastRun.getDate() === now.getDate();
    if (sameDay) {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(hours, minutes, 0, 0);
      return tomorrow;
    }
  }

  const due = new Date(now);
  due.setHours(hours, minutes, 0, 0);
  if (due <= now) {
    due.setDate(due.getDate() + 1);
  }
  return due;
}

export function nextDueCharacterLib(plan: CharacterLibPlan, now: Date): Date | null {
  return nextDueLoraPull(plan, now);
}

/**
 * 下一次应跑时间（按 kind 分发）。
 * 停机不补；lora-pull 当天时刻已过则排到明天。
 */
export function nextDue(plan: SchedulePlan, now: Date): Date | null {
  if (isImagePlan(plan)) return nextDueImage(plan, now);
  if (isLoraPullPlan(plan)) return nextDueLoraPull(plan, now);
  if (isComicResearchPlan(plan)) return nextDueComicResearch(plan, now);
  if (isHotComicPlan(plan)) return nextDueHotComic(plan, now);
  if (isHotVideoPlan(plan)) return nextDueHotVideo(plan, now);
  if (isCharacterLibPlan(plan)) return nextDueCharacterLib(plan, now);
  return null;
}

export function planNextDueIso(plan: SchedulePlan, now = new Date()): string | undefined {
  const due = nextDue(plan, now);
  return due ? due.toISOString() : undefined;
}

/** 列出本地一天内每个配置触发点。 */
export function dailySchedule(plans: SchedulePlan[], now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const slots = new Map<number, string[]>();
  for (const plan of plans) {
    if (!plan.enabled) continue;
    const nominal = { ...plan, lastRunAt: undefined };
    let cursor = new Date(start.getTime() - 1);
    for (;;) {
      const due = nextDue(nominal, cursor);
      if (!due || due <= cursor || due >= end) break;
      const ids = slots.get(due.getTime()) ?? [];
      ids.push(plan.id);
      slots.set(due.getTime(), ids);
      cursor = due;
    }
  }
  return [...slots.entries()]
    .sort(([left], [right]) => left - right)
    .map(([timestamp, planIds]) => {
      const due = new Date(timestamp);
      const time = [due.getHours(), due.getMinutes()].map(value => String(value).padStart(2, '0')).join(':');
      return { time, minute: minutesSinceMidnight(due), planIds };
    });
}

export function scheduleCollisions(plans: SchedulePlan[], now = new Date()) {
  return dailySchedule(plans, now).filter(slot => slot.planIds.length > 1);
}
