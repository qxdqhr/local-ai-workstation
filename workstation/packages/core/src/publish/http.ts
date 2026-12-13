import fs from 'node:fs';
import path from 'node:path';
import { comicProjectDir } from '../comic/paths.ts';
import { buildMeta } from './meta.ts';
import { describeError, retryPublish, startPublish } from './jobs.ts';
import { listUploads } from './providers/bilibili.ts';
import { loadPublishSettings, savePublishSettings } from './settings.ts';
import { addRecord, getRecord, listRecords, newRecordId, todayCount, updateRecord } from './store.ts';
import type { PublishVisibility } from './types.ts';
import { pollOnce } from './status-poll.ts';

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

// Historical drafts outlive their source projects. Keep records intact and only
// request a thumbnail for a file that the comic assets route can still serve.
export function hasProjectCover(project: string, cover: string) {
  if (!project || !cover) return false;
  try {
    const dir = comicProjectDir(project);
    const normalized = cover.replaceAll('\\', '/');
    const file = path.posix.basename(normalized);
    if (!/\.(png|jpe?g|webp)$/i.test(file)) return false;
    const pages = /(^|\/)pages\//.test(normalized) || /^page_\d+\./i.test(file);
    return fs.existsSync(path.join(dir, 'comic.json')) &&
      fs.existsSync(path.join(dir, pages ? 'pages' : '', file));
  } catch { return false; }
}

function recordViews() {
  return listRecords().map(record => ({
    ...record, coverAvailable: hasProjectCover(record.projectName, record.coverPath),
  }));
}

export async function publishGet() {
  let biliList: unknown = null;
  let biliError = '';
  try {
    biliList = await listUploads();
  } catch (error) {
    biliError = describeError(error);
  }
  const settings = loadPublishSettings();
  const records = recordViews();
  const listCount = Array.isArray(biliList)
    ? biliList.length
    : biliList && typeof biliList === 'object' && Array.isArray((biliList as { items?: unknown }).items)
      ? (biliList as { items: unknown[] }).items.length
      : null;
  return {
    ok: true,
    records,
    biliList,
    biliListCount: listCount,
    biliError: biliError || undefined,
    settings,
    todayCount: todayCount(),
    dailyLimit: settings.dailyLimit,
  };
}

export function publishDraft(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('请求体须为对象');
  const row = body as Record<string, unknown>;
  const videoPath = asString(row.videoPath) || asString(row.path);
  if (!videoPath) throw new Error('缺 videoPath');
  if (!fs.existsSync(videoPath)) throw new Error(`视频不存在：${videoPath}`);

  const settings = loadPublishSettings();
  const meta = buildMeta(videoPath);
  const visibility = (row.visibility === 'private' || row.visibility === 'public'
    ? row.visibility
    : settings.defaultVisibility) as PublishVisibility;

  const record = addRecord({
    id: newRecordId(),
    provider: 'bilibili',
    videoPath,
    projectName: meta.projectName,
    title: meta.title,
    tags: meta.tags,
    desc: meta.desc,
    coverPath: meta.coverPath,
    visibility,
    status: 'draft',
    bvid: '',
    error: '',
    attempts: 0,
  });

  return {
    ok: true,
    record,
    meta: {
      title: meta.title,
      tags: meta.tags,
      desc: meta.desc,
      coverPath: meta.coverPath,
      projectName: meta.projectName,
    },
  };
}

export async function publishUpload(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('请求体须为对象');
  const row = body as Record<string, unknown>;
  const id = asString(row.id);
  if (!id) throw new Error('缺 id');
  // 2026-11-19 修：以前忽略 body.visibility，导致「先私密」传了也没用（真发出去了才发现）。
  const visibility = asString(row.visibility);
  if (visibility === 'private' || visibility === 'public') updateRecord(id, { visibility });
  const confirm = row.confirm === true;
  const dryRun = row.dryRun === true;
  const result = await startPublish(id, { confirm, dryRun });
  return { ok: true, ...(typeof result === 'object' && result ? (result as Record<string, unknown>) : { result }), record: getRecord(id) };
}

export async function publishRetry(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('请求体须为对象');
  const row = body as Record<string, unknown>;
  const id = asString(row.id);
  if (!id) throw new Error('缺 id');
  const confirm = row.confirm !== false;
  const dryRun = row.dryRun === true;
  const result = await retryPublish(id, { confirm, dryRun });
  return { ok: true, ...(typeof result === 'object' && result ? (result as Record<string, unknown>) : { result }), record: getRecord(id) };
}

export function publishSettingsGet() {
  return { ok: true, settings: loadPublishSettings(), todayCount: todayCount() };
}

export function publishSettingsPut(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('请求体须为对象');
  const settings = savePublishSettings(body as Partial<ReturnType<typeof loadPublishSettings>>);
  return { ok: true, settings };
}

export async function publishPoll() {
  const result = await pollOnce();
  return { ok: true, ...result, records: recordViews() };
}

export function publishPatchRecord(id: string, body: unknown) {
  const record = getRecord(id);
  if (!record) throw new Error(`投稿记录不存在：${id}`);
  if (record.status !== 'draft') throw new Error('只能编辑草稿');
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('请求体须为对象');
  const row = body as Record<string, unknown>;
  const patch: Parameters<typeof updateRecord>[1] = {};
  if (typeof row.title === 'string') patch.title = row.title;
  if (typeof row.desc === 'string') patch.desc = row.desc;
  if (Array.isArray(row.tags)) patch.tags = row.tags.filter((t): t is string => typeof t === 'string');
  if (typeof row.coverPath === 'string') patch.coverPath = row.coverPath;
  if (row.visibility === 'public' || row.visibility === 'private') patch.visibility = row.visibility;
  const updated = updateRecord(id, patch);
  return { ok: true, record: updated };
}