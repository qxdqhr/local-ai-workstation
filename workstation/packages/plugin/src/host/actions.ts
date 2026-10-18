/**
 * 服务与通用作业的写操作。HTTP 路由和 Agent 工具走同一份，避免两套互斥语义。
 *
 * 这里不主动 boot 队列：`createJob` / `cancelJob` 自己会 boot。
 * 冒烟测试只打「未知 id / 未知类型」，不能误启动本机上排队的作业。
 */

import { createJob } from '@ws/core/create-job';
import { queueReady, cancelJob } from '@ws/core/queue';
import { continueCharacter, type ReviewBody } from '@ws/core/review';
import { failureOf, openService, SERVICES, serviceViews, startService, stopService } from '@ws/core/services';
import { readJob, readLogTail } from '@ws/core/store';
import type { ServiceId } from '@ws/core/types';

export type ServiceAction = 'start' | 'stop' | 'open';

export interface ActionResult {
  status: number;
  body: Record<string, unknown>;
}

function isServiceId(id: string): id is ServiceId {
  return SERVICES.some((item) => item.id === id);
}

export async function runServiceAction(id: string, action: ServiceAction): Promise<ActionResult> {
  if (!isServiceId(id)) {
    return { status: 404, body: { ok: false, error: `未知服务 ${id}` } };
  }
  try {
    if (action === 'stop') {
      await stopService(id);
      return { status: 200, body: { ok: true, services: await serviceViews() } };
    }
    if (action === 'open') {
      const url = await openService(id);
      return { status: 200, body: { ok: true, url, services: await serviceViews() } };
    }
    await startService(id);
    return { status: 200, body: { ok: true, services: await serviceViews() } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}

const JSON_JOB_TYPES = new Set(['image', 'tts', 'character']);

export async function submitJob(body: Record<string, unknown>): Promise<ActionResult> {
  const kind = String(body.type ?? '');
  if (kind === 'model') {
    return { status: 400, body: { ok: false, error: '建模作业需要上传图片，这一版路由只接受 JSON' } };
  }
  if (!JSON_JOB_TYPES.has(kind)) {
    return { status: 400, body: { ok: false, error: '未知作业类型' } };
  }
  try {
    const job = await createJob(
      new Request('http://127.0.0.1/jobs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    );
    return { status: 200, body: { ok: true, job } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}

export async function cancelJobAction(id: string): Promise<ActionResult> {
  if (!readJob(id)) return { status: 404, body: { ok: false, error: '作业不存在', id } };
  try {
    await cancelJob(id);
    return { status: 200, body: { ok: true } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}

export async function continueJobAction(id: string, body: ReviewBody): Promise<ActionResult> {
  if (!readJob(id)) return { status: 404, body: { ok: false, error: '作业不存在', id } };
  try {
    queueReady();
    const result = await continueCharacter(id, body);
    return { status: 200, body: { ok: true, ...result } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}

export function jobStatus(id: string): ActionResult {
  const job = readJob(id);
  if (!job) return { status: 404, body: { ok: false, error: '作业不存在', id } };
  return { status: 200, body: { ok: true, job, log: readLogTail(id, 40) } };
}
