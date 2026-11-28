/**
 * 有声漫画的 HTTP 面。
 *
 * 与漫画、脚本同一套路：业务住在 core，Next 的 `/api/dub/*` 和插件的
 * `/dsh-local/ws/dub/*` 都调这里。语义照搬原路由：参数错 400、找不到 404、其余 500。
 */

import fs from 'node:fs';
import path from 'node:path';
import { downstreamDefaultRun } from '../comic/views.ts';
import { listProjects } from '../comic/index.ts';
import { normalizeBgm } from '../comic/bgm.ts';
import {
  clearBinding,
  deleteSpeaker,
  dubDir,
  dubHomeSummary,
  getDubJob,
  loadDub,
  loadSpeakers,
  projectView,
  saveDubBgm,
  saveSpeaker,
  scanWeights,
  setBinding,
  startExport,
  startPreview,
  type DubMode,
} from './index.ts';

const ALLOWED_MEDIA = new Set(['video_bubble.mp4', 'video_subtitle.mp4']);

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  return (await request.json()) as Record<string, unknown>;
}

/** GET /dub —— 首页摘要 + 说话人 + 权重 + 可配音的漫画项目。 */
export function dubCollectionGet(): Response {
  try {
    const projects = listProjects().map((project) => ({
      name: project.name,
      title: project.title,
      panelCount: project.panelCount,
      pageCount: project.pageCount,
      generated: project.generated,
    }));
    return json({
      summary: dubHomeSummary(),
      speakers: loadSpeakers(),
      weights: scanWeights(),
      projects,
    });
  } catch (error) {
    return json({ error: messageOf(error) }, 500);
  }
}

/** POST /dub —— 新增/更新说话人。 */
export async function dubCollectionPost(request: Request): Promise<Response> {
  try {
    const body = await bodyOf(request);
    const speakers = saveSpeaker({
      id: String(body.id ?? ''),
      name: String(body.name ?? ''),
      gpt: String(body.gpt ?? ''),
      sovits: String(body.sovits ?? ''),
    });
    return json({ speakers, weights: scanWeights(), summary: dubHomeSummary() });
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** DELETE /dub —— 删除说话人。 */
export async function dubCollectionDelete(request: Request): Promise<Response> {
  try {
    const body = await bodyOf(request);
    const speakers = deleteSpeaker(String(body.id ?? ''));
    return json({ speakers, summary: dubHomeSummary() });
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

function dubRun(request: Request | undefined, name: string): string | null {
  const run = request ? new URL(request.url).searchParams.get("run") : null;
  return run === null ? downstreamDefaultRun(name) : run || null;
}

/** GET /dub/<name> —— 整部项目的配音视图。 */
export function dubProjectGet(name: string, request?: Request): Response {
  try {
    return json(projectView(name, dubRun(request, name)));
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** POST /dub/<name> —— 给某格某条气泡绑定/解绑说话人。 */
export async function dubProjectPost(request: Request, name: string): Promise<Response> {
  try {
    const body = await bodyOf(request);
    const panel = String(body.panel ?? '');
    const index = Number(body.index);
    if (!panel || !Number.isInteger(index)) return json({ error: '缺格子或序号' }, 400);
    const tone = 'tone' in body ? String(body.tone ?? '') : undefined;
    const view = body.speaker
      ? setBinding(name, panel, index, String(body.speaker), tone, dubRun(request, name))
      : clearBinding(name, panel, index, dubRun(request, name));
    return json(view);
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** POST /dub/<name>/preview —— 试听一条气泡。 */
export async function dubPreviewPost(request: Request, name: string): Promise<Response> {
  try {
    const body = await bodyOf(request);
    const panel = String(body.panel ?? '');
    const index = Number(body.index);
    if (!panel || !Number.isInteger(index) || index < 0) return json({ error: '缺格子或序号' }, 400);
    return json({ job: startPreview(name, panel, index, dubRun(request, name)) });
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** POST /dub/<name>/export —— 出整片，mode 只能是 bubble 或 subtitle。 */
export async function dubExportPost(request: Request, name: string): Promise<Response> {
  try {
    const body = await bodyOf(request);
    const mode = String(body.mode ?? '');
    if (mode !== 'bubble' && mode !== 'subtitle') return json({ error: '画面样式只能是气泡或字幕' }, 400);
    return json({ job: startExport(name, mode as DubMode, dubRun(request, name)) });
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** GET /dub/<name>/bgm —— 读背景音乐配置。 */
export function dubBgmGet(name: string): Response {
  try {
    const dub = loadDub(name);
    return json({ ok: true, bgm: dub.bgm ?? null });
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** POST /dub/<name>/bgm —— 写背景音乐配置；body.bgm=null 表示清掉。 */
export async function dubBgmPost(request: Request, name: string): Promise<Response> {
  try {
    const body = await bodyOf(request);
    const raw = body.bgm;
    const next = raw === null || raw === undefined ? null : normalizeBgm(raw as Record<string, unknown>);
    const saved = saveDubBgm(name, next);
    return json({ ok: true, bgm: saved ?? null });
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** GET /dub/<name>/media?file=... —— 只放行两条成品视频与 lines/*.wav。 */
export function dubMediaGet(request: Request, name: string): Response {
  try {
    const root = path.resolve(dubDir(name, dubRun(request, name)));
    const rel = new URL(request.url).searchParams.get('file') ?? '';
    const safe = ALLOWED_MEDIA.has(rel) || /^lines\/[A-Za-z0-9_\u4e00-\u9fa5-]+_\d+\.wav$/.test(rel);
    if (!safe) return new Response('不能读取这个文件', { status: 400 });
    const abs = path.resolve(root, rel);
    if (abs !== root && !abs.startsWith(root + path.sep)) return new Response('路径越界', { status: 400 });
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return new Response('找不到文件', { status: 404 });
    const data = fs.readFileSync(abs);
    const ext = path.extname(abs).toLowerCase();
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': ext === '.mp4' ? 'video/mp4' : 'audio/wav',
        'Content-Length': String(data.length),
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    return new Response(messageOf(error), { status: 400 });
  }
}

/** GET /dub/jobs/<id> —— 试听/导出作业的状态。 */
export function dubJobGet(id: string): Response {
  const job = getDubJob(id);
  if (!job) return json({ error: '找不到这个作业' }, 404);
  return json({ job });
}
