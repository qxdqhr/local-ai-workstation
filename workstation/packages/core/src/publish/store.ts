import fs from 'node:fs';
import path from 'node:path';
import { workstationRoot } from '../config.ts';
import type { PublishRecord, PublishStatus, PublishVisibility } from './types.ts';

function publishDir() {
  return path.join(workstationRoot(), 'data', 'publish');
}

export function recordsFile() {
  return path.join(publishDir(), 'records.json');
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function normalizeRecord(raw: unknown): PublishRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== 'string' || typeof row.videoPath !== 'string') return null;
  const status = row.status as PublishStatus;
  const visibility = row.visibility as PublishVisibility;
  return {
    id: row.id,
    provider: 'bilibili',
    videoPath: row.videoPath,
    projectName: typeof row.projectName === 'string' ? row.projectName : '',
    title: typeof row.title === 'string' ? row.title : '',
    tags: Array.isArray(row.tags) ? row.tags.filter((t): t is string => typeof t === 'string') : [],
    desc: typeof row.desc === 'string' ? row.desc : '',
    coverPath: typeof row.coverPath === 'string' ? row.coverPath : '',
    visibility: visibility === 'private' ? 'private' : 'public',
    status: status ?? 'draft',
    bvid: typeof row.bvid === 'string' ? row.bvid : '',
    error: typeof row.error === 'string' ? row.error : '',
    attempts: Number.isFinite(row.attempts) ? Number(row.attempts) : 0,
    dryRun: row.dryRun === true,
    createdAt: typeof row.createdAt === 'string' ? row.createdAt : new Date().toISOString(),
    updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : new Date().toISOString(),
  };
}

function readAll(): PublishRecord[] {
  const file = recordsFile();
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { records?: unknown };
    const rows = Array.isArray(parsed.records) ? parsed.records : [];
    return rows.map(normalizeRecord).filter((r): r is PublishRecord => r != null);
  } catch {
    return [];
  }
}

function writeAtomic(records: PublishRecord[]): void {
  const dir = publishDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = recordsFile();
  const backups = path.join(dir, 'backups');
  if (fs.existsSync(file)) {
    fs.mkdirSync(backups, { recursive: true });
    fs.copyFileSync(file, path.join(backups, `${stamp()}-records.json`));
  }
  const payload = { schema: 1 as const, records };
  const temp = `${file}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(payload, null, 2), { flag: 'wx' });
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}

export function listRecords(): PublishRecord[] {
  return readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getRecord(id: string): PublishRecord | undefined {
  return readAll().find((r) => r.id === id);
}

export function addRecord(record: Omit<PublishRecord, 'createdAt' | 'updatedAt'> & Partial<Pick<PublishRecord, 'createdAt' | 'updatedAt'>>): PublishRecord {
  const now = new Date().toISOString();
  const full: PublishRecord = {
    ...record,
    provider: 'bilibili',
    createdAt: record.createdAt ?? now,
    updatedAt: record.updatedAt ?? now,
  };
  const records = readAll();
  records.push(full);
  writeAtomic(records);
  return full;
}

export function updateRecord(id: string, patch: Partial<PublishRecord>): PublishRecord {
  const records = readAll();
  const index = records.findIndex((r) => r.id === id);
  if (index < 0) throw new Error(`投稿记录不存在：${id}`);
  const next = { ...records[index]!, ...patch, id, updatedAt: new Date().toISOString() };
  records[index] = next;
  writeAtomic(records);
  return next;
}

/** 今日已提交/上传中的条数（不含 draft/failed）。 */
export function todayCount(): number {
  const key = todayKey();
  return readAll().filter((r) => {
    if (!r.createdAt.startsWith(key)) return false;
    return r.status !== 'draft' && r.status !== 'failed';
  }).length;
}

export function newRecordId(): string {
  return `pub-${Date.now()}`;
}