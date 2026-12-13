import fs from 'node:fs';
import path from 'node:path';
import { workstationRoot } from '../config.ts';

export interface ScheduleRunRecord {
  id: string;
  planId: string;
  kind: 'image' | 'lora-pull' | 'comic-research' | 'hot-comic' | 'hot-video' | 'character-lib';
  startedAt: string;
  finishedAt: string;
  ok: boolean;
  summary: Record<string, unknown>;
  error?: string;
}

const MAX_RUNS_PER_PLAN = 20;

export function runsFile() {
  return path.join(workstationRoot(), 'data', 'schedule', 'runs.json');
}

function runId(when = new Date()): string {
  const stamp = when.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${stamp}-${suffix}`;
}

function normalizeRecord(raw: unknown): ScheduleRunRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== 'string' || typeof row.planId !== 'string') return null;
  if (row.kind !== 'image' && row.kind !== 'lora-pull' && row.kind !== 'comic-research' && row.kind !== 'hot-comic' && row.kind !== 'hot-video' && row.kind !== 'character-lib') return null;
  if (typeof row.startedAt !== 'string' || typeof row.finishedAt !== 'string') return null;
  if (typeof row.ok !== 'boolean') return null;
  const summary = row.summary && typeof row.summary === 'object' && !Array.isArray(row.summary)
    ? row.summary as Record<string, unknown>
  : {};
  const record: ScheduleRunRecord = {
    id: row.id,
    planId: row.planId,
    kind: row.kind,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    ok: row.ok,
    summary,
  };
  if (typeof row.error === 'string' && row.error.trim()) record.error = row.error;
  return record;
}

function loadAllRuns(): ScheduleRunRecord[] {
  const file = runsFile();
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { runs?: unknown };
    const rows = Array.isArray(parsed.runs) ? parsed.runs : [];
    return rows.map((row) => normalizeRecord(row)).filter((row): row is ScheduleRunRecord => row != null);
  } catch {
    return [];
  }
}

/** 每计划只留最近 20 条（按 finishedAt 降序）。 */
export function trimRunsPerPlan(runs: ScheduleRunRecord[]): ScheduleRunRecord[] {
  const grouped = new Map<string, ScheduleRunRecord[]>();
  for (const run of runs) {
    const list = grouped.get(run.planId) ?? [];
    list.push(run);
    grouped.set(run.planId, list);
  }
  const kept: ScheduleRunRecord[] = [];
  for (const list of grouped.values()) {
    list.sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
    kept.push(...list.slice(0, MAX_RUNS_PER_PLAN));
  }
  kept.sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
  return kept;
}

function writeRunsAtomic(runs: ScheduleRunRecord[]): void {
  const file = runsFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  const payload = { schema: 1 as const, runs };
  try {
    fs.writeFileSync(temp, JSON.stringify(payload, null, 2), { flag: 'wx' });
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}

export function appendRun(
  record: Omit<ScheduleRunRecord, 'id'> & { id?: string },
): ScheduleRunRecord {
  const entry: ScheduleRunRecord = {
    ...record,
    id: record.id ?? runId(new Date(record.finishedAt)),
    summary: record.summary ?? {},
  };
  const next = trimRunsPerPlan([...loadAllRuns(), entry]);
  writeRunsAtomic(next);
  return entry;
}

export function listRuns(planId?: string, limit = MAX_RUNS_PER_PLAN): ScheduleRunRecord[] {
  let runs = loadAllRuns();
  if (planId) runs = runs.filter((run) => run.planId === planId);
  runs.sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt));
  return runs.slice(0, Math.max(1, limit));
}