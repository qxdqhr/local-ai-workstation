import fs from 'node:fs';
import path from 'node:path';
import { workstationRoot } from '../config.ts';
import { DEFAULT_PUBLISH_SETTINGS, type PublishSettings, type PublishVisibility } from './types.ts';

function publishDir() {
  return path.join(workstationRoot(), 'data', 'publish');
}

export function settingsFile() {
  return path.join(publishDir(), 'settings.json');
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function normalize(raw: unknown): PublishSettings {
  const base = structuredClone(DEFAULT_PUBLISH_SETTINGS);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const row = raw as Record<string, unknown>;
  if (Number.isFinite(row.dailyLimit)) base.dailyLimit = Math.max(1, Math.round(Number(row.dailyLimit)));
  if (Number.isFinite(row.retries)) base.retries = Math.max(0, Math.round(Number(row.retries)));
  if (row.defaultVisibility === 'public' || row.defaultVisibility === 'private') {
    base.defaultVisibility = row.defaultVisibility as PublishVisibility;
  }
  if (Array.isArray(row.tags)) {
    const tags = row.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0);
    if (tags.length) base.tags = tags;
  }
  if (typeof row.aiDeclare === 'boolean') base.aiDeclare = row.aiDeclare;
  if (typeof row.statusPoll === 'boolean') base.statusPoll = row.statusPoll;
  if (Number.isFinite(row.pollMinutes)) base.pollMinutes = Math.max(1, Math.round(Number(row.pollMinutes)));
  return base;
}

function writeAtomic(settings: PublishSettings): void {
  const dir = publishDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = settingsFile();
  const backups = path.join(dir, 'backups');
  if (fs.existsSync(file)) {
    fs.mkdirSync(backups, { recursive: true });
    fs.copyFileSync(file, path.join(backups, `${stamp()}.json`));
  }
  const temp = `${file}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(settings, null, 2), { flag: 'wx' });
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}

export function loadPublishSettings(): PublishSettings {
  const file = settingsFile();
  if (!fs.existsSync(file)) {
    writeAtomic(DEFAULT_PUBLISH_SETTINGS);
    return structuredClone(DEFAULT_PUBLISH_SETTINGS);
  }
  try {
    return normalize(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    writeAtomic(DEFAULT_PUBLISH_SETTINGS);
    return structuredClone(DEFAULT_PUBLISH_SETTINGS);
  }
}

export function savePublishSettings(patch: Partial<PublishSettings>): PublishSettings {
  const current = loadPublishSettings();
  const next = normalize({ ...current, ...patch });
  writeAtomic(next);
  return next;
}