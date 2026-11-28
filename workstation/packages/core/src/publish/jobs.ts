import fs from 'node:fs';
import { rejectedTagsFromError, uploadVideo } from './providers/bilibili.ts';
import { loadPublishSettings } from './settings.ts';
import { getRecord, todayCount, updateRecord } from './store.ts';

let queue: Promise<unknown> = Promise.resolve();

/**
 * 把任意错误对象变成一句人话（2026-11-19）。
 *
 * bili CLI 抛的是 `{"ok":false,"error":{code,message,hint}}` 这种普通对象，
 * 以前直接 `String(error)` 会写进 `[object Object]`，界面上完全看不出原因。
 */
export function describeError(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (error instanceof Error) {
    const extra = (error as Error & { payload?: unknown }).payload;
    const base = error.message || String(error);
    if (extra) {
      const detail = describeError(extra);
      return detail && !base.includes(detail) ? `${base} → ${detail}` : base;
    }
    return base;
  }
  if (typeof error === 'object') {
    const row = error as Record<string, unknown>;
    const inner = row.error;
    if (inner && typeof inner === 'object') return describeError(inner);
    const message = row.message ?? row.msg ?? row.hint;
    const code = row.code;
    if (typeof message === 'string' && message) {
      return typeof code === 'string' && code ? `${message}（${code}）` : message;
    }
    try {
      return JSON.stringify(row).slice(0, 400);
    } catch {
      return String(row);
    }
  }
  return String(error);
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task) as Promise<T>;
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function extractBvid(data: unknown): string {
  if (!data || typeof data !== 'object') return '';
  const row = data as Record<string, unknown>;
  if (typeof row.bvid === 'string' && row.bvid) return row.bvid;
  if (typeof row.BVID === 'string' && row.BVID) return row.BVID;
  if (row.result && typeof row.result === 'object') {
    const inner = row.result as Record<string, unknown>;
    if (typeof inner.bvid === 'string') return inner.bvid;
  }
  return '';
}

export interface StartPublishOpts {
  confirm?: boolean;
  dryRun?: boolean;
}

async function runUpload(recordId: string, opts: StartPublishOpts): Promise<unknown> {
  const settings = loadPublishSettings();
  const record = getRecord(recordId);
  if (!record) throw new Error(`投稿记录不存在：${recordId}`);

  let attempts = record.attempts;
  let lastError = '';
  updateRecord(recordId, { status: 'uploading', error: '', attempts });

  const maxAttempts = settings.retries + 1;
  for (let i = 0; i < maxAttempts; i++) {
    attempts += 1;
    updateRecord(recordId, { attempts });
    try {
      let current = getRecord(recordId)!;
      let data: unknown;
      try {
        data = await uploadVideo(current, { dryRun: opts.dryRun });
      } catch (error) {
        const rejected = rejectedTagsFromError(error);
        if (rejected.length) {
          const tags = current.tags.filter((t) => !rejected.includes(t));
          if (tags.length && tags.length < current.tags.length) {
            updateRecord(recordId, { tags });
            current = getRecord(recordId)!;
            data = await uploadVideo(current, { dryRun: opts.dryRun });
          } else {
            throw error;
          }
        } else {
          throw error;
        }
      }
      const bvid = extractBvid(data);
      updateRecord(recordId, {
        status: 'submitted',
        bvid,
        error: '',
        dryRun: opts.dryRun === true,
      });
      return { ok: true, data, record: getRecord(recordId) };
    } catch (error) {
      lastError = describeError(error);
      if (i + 1 >= maxAttempts) break;
    }
  }
  updateRecord(recordId, { status: 'failed', error: lastError });
  throw new Error(lastError || '上传失败');
}

export function startPublish(recordId: string, opts: StartPublishOpts = {}): Promise<unknown> {
  if (opts.confirm !== true) {
    return Promise.reject(new Error('上传须 confirm:true 二次确认'));
  }
  const settings = loadPublishSettings();
  const record = getRecord(recordId);
  if (!record) return Promise.reject(new Error(`投稿记录不存在：${recordId}`));
  if (record.status === 'uploading') return Promise.reject(new Error('该记录正在上传中'));

  if (!fs.existsSync(record.videoPath)) {
    return Promise.reject(new Error(`视频文件不存在：${record.videoPath}`));
  }
  if (todayCount() >= settings.dailyLimit && record.status === 'draft') {
    return Promise.reject(new Error(`今日投稿已达上限 ${settings.dailyLimit} 条`));
  }

  return enqueue(() => runUpload(recordId, opts));
}

export async function retryPublish(recordId: string, opts: StartPublishOpts = {}): Promise<unknown> {
  const record = getRecord(recordId);
  if (!record) throw new Error(`投稿记录不存在：${recordId}`);
  if (record.status !== 'failed') throw new Error('只能重试失败记录');
  updateRecord(recordId, { status: 'draft', error: '' });
  return startPublish(recordId, { confirm: opts.confirm ?? true, dryRun: opts.dryRun });
}