import { statusOf } from './providers/bilibili.ts';
import { createLogger } from '../log.ts';
import { loadPublishSettings } from './settings.ts';
import { listRecords, updateRecord } from './store.ts';
import type { PublishStatus } from './types.ts';
const log = createLogger('publish-poll');

let pollTimer: NodeJS.Timeout | null = null;

function mapRemoteStatus(data: unknown): PublishStatus | null {
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, unknown>;
  const raw =
    (typeof row.status === 'string' && row.status) ||
    (typeof row.state === 'string' && row.state) ||
    (row.result && typeof row.result === 'object' && typeof (row.result as Record<string, unknown>).status === 'string'
      ? String((row.result as Record<string, unknown>).status)
      : '');
  const text = raw.toLowerCase();
  if (!text) return null;
  if (text.includes('publish') && !text.includes('unpublish')) return 'published';
  if (text.includes('公开') || text === 'open') return 'published';
  if (text.includes('reject') || text.includes('拒') || text.includes('fail')) return 'rejected';
  if (text.includes('review') || text.includes('audit') || text.includes('审核') || text.includes('待审')) return 'reviewing';
  if (text.includes('submit') || text.includes('已提交')) return 'submitted';
  return null;
}

export async function pollOnce(): Promise<{ updated: number; checked: number }> {
  const settings = loadPublishSettings();
  if (!settings.statusPoll) return { updated: 0, checked: 0 };

  const pending = listRecords().filter((r) => (r.status === 'submitted' || r.status === 'reviewing') && r.bvid);
  let updated = 0;
  for (const record of pending) {
    try {
      const data = await statusOf(record.bvid);
      const mapped = mapRemoteStatus(data);
      if (mapped && mapped !== record.status) {
        updateRecord(record.id, { status: mapped });
        updated += 1;
      } else if (record.status === 'submitted') {
        updateRecord(record.id, { status: 'reviewing' });
        updated += 1;
      }
    } catch {
      /* 单条失败不阻断 */
    }
  }
  return { updated, checked: pending.length };
}

export function bootPublishPoll(): void {
  const settings = loadPublishSettings();
  if (!settings.statusPoll) return;
  if (pollTimer) return;
  const ms = settings.pollMinutes * 60 * 1000;
  pollTimer = setInterval(() => {
    void pollOnce().catch((err) => log.error('[publish-poll]', err));
  }, ms);
  pollTimer.unref?.();
}

export function disposePublishPoll(): void {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}