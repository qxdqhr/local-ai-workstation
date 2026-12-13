/**
 * 云端生成的路由。
 *
 * 远端 ComfyUI 的轮询是长活，所以提交后立刻返回 id，
 * UI 自己按 id 拉状态；产物走 `/cloud/job/:id/video` 直出 mp4。
 */

import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { localAiRoot } from '@ws/core';
import { cloudHealth, getJob, listJobs, startJob, type WanRequest } from '@ws/core/cloud';
import { isVideoProviderId, queryVideoTask, submitVideoTask, videoProviderViews } from '@ws/core/cloud/video-providers.ts';

function sendJson(res: ServerResponse, status: number, body: unknown) {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(text);
}

async function readJsonSafe(req: IncomingMessage, limit = Infinity): Promise<unknown> {
  const chunks: Buffer[] = [];
  let bytes = 0;
  const stream = Number.isFinite(limit) ? req.iterator({ destroyOnReturn: false }) : req;
  for await (const chunk of stream) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > limit) {
      req.resume();
      throw new Error('请求超过允许大小');
    }
    chunks.push(buffer);
  }
  const text = Buffer.concat(chunks).toString('utf-8');
  if (!text.trim()) return {};
  return JSON.parse(text);
}

export function cloudView(job: ReturnType<typeof getJob>) {
  if (!job) return null;
  return {
    id: job.id,
    status: job.status,
    phase: job.phase,
    message: job.message,
    error: job.error ?? null,
    createdAt: job.createdAt,
    hasVideo: Boolean(job.videoPath && fs.existsSync(job.videoPath)),
    videoUrl: job.videoPath ? `/cloud/job/${job.id}/video` : null,
    posterUrl: job.posterPath ? `/cloud/job/${job.id}/poster` : null,
  };
}

export async function handleCloud(req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean> {
  if (path === '/cloud/video-providers' && req.method === 'GET') {
    try {
      sendJson(res, 200, { providers: videoProviderViews() });
    } catch (error) {
      sendJson(res, 400, { error: (error as Error).message });
    }
    return true;
  }
  const providerTask = /^\/cloud\/video-providers\/([a-z]+)\/tasks(?:\/([a-z\d_-]+))?$/i.exec(path);
  if (providerTask && isVideoProviderId(providerTask[1])) {
    const [, provider, taskId] = providerTask;
    try {
      if (req.method === 'POST' && !taskId) {
        sendJson(res, 200, { task: await submitVideoTask(provider, await readJsonSafe(req, 6 * 1024 * 1024)) });
        return true;
      }
      if (req.method === 'GET' && taskId) {
        sendJson(res, 200, { task: await queryVideoTask(provider, taskId) });
        return true;
      }
    } catch (error) {
      sendJson(res, 400, { error: (error as Error).message });
      return true;
    }
  }

  if (path === '/cloud/health' && req.method === 'GET') {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1').searchParams.get('url') ?? '';
    if (!url) {
      sendJson(res, 400, { ok: false, error: '缺 url' });
      return true;
    }
    sendJson(res, 200, await cloudHealth(url));
    return true;
  }

  if (path === '/cloud/wan' && req.method === 'POST') {
    let body: WanRequest;
    try {
      body = (await readJsonSafe(req)) as WanRequest;
    } catch {
      sendJson(res, 400, { ok: false, error: '请求体不是 JSON' });
      return true;
    }
    if (!body?.url || !/^https?:\/\//.test(body.url)) {
      sendJson(res, 400, { ok: false, error: '缺远端地址（要以 http:// 开头）' });
      return true;
    }
    if (!body?.imageBase64) {
      sendJson(res, 400, { ok: false, error: '缺首帧图片' });
      return true;
    }
    if (!body?.positive?.trim()) {
      sendJson(res, 400, { ok: false, error: '缺提示词' });
      return true;
    }
    const job = startJob(body, localAiRoot());
    sendJson(res, 200, { ok: true, job: cloudView(job) });
    return true;
  }

  if (path === '/cloud/jobs' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, jobs: listJobs().map((job) => cloudView(job)) });
    return true;
  }

  const one = /^\/cloud\/job\/([A-Za-z0-9]+)$/.exec(path);
  if (one && req.method === 'GET') {
    const job = getJob(one[1]);
    if (!job) {
      sendJson(res, 404, { ok: false, error: '没有这个任务' });
      return true;
    }
    sendJson(res, 200, { ok: true, job: cloudView(job) });
    return true;
  }

  const media = /^\/cloud\/job\/([A-Za-z0-9]+)\/(video|poster)$/.exec(path);
  if (media && req.method === 'GET') {
    const job = getJob(media[1]);
    const file = media[2] === 'video' ? job?.videoPath : job?.posterPath;
    if (!file || !fs.existsSync(file)) {
      sendJson(res, 404, { ok: false, error: '产物还没生成好' });
      return true;
    }
    const type = media[2] === 'video' ? 'video/mp4' : 'image/jpeg';
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
    return true;
  }

  return false;
}
