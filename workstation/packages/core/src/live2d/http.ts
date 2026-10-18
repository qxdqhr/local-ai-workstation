/**
 * Live2D 的 HTTP 面。
 *
 * 与漫画、脚本、有声漫画同一套路：业务住在 core，Next 的 `/api/live2d/*`
 * 和插件的 `/dsh-local/ws/live2d/*` 都调这里。语义照搬原路由。
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BusyError, cancelJob, getJob, runningJob, startJob } from './jobs.ts';
import { loadPresets } from './preset.ts';
import {
  createProject,
  layerPath,
  listProjects,
  projectView,
  readProject,
  referencePath,
  resolveMedia,
  updateProject,
  writeProject,
} from './project.ts';
import { matteFile } from './python.ts';

const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.json': 'application/json',
};

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function jsonError(error: unknown, status = 400): Response {
  return json({ error: messageOf(error) }, error instanceof BusyError ? 409 : status);
}

async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  return (await request.json()) as Record<string, unknown>;
}

function pngSize(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** GET /live2d —— 项目列表 + 预设摘要。 */
export function live2dCollectionGet(): Response {
  try {
    return json({
      projects: listProjects(),
      presets: loadPresets().map((preset) => ({
        id: preset.id,
        label: preset.label,
        available: preset.available,
        note: preset.note ?? '',
      })),
    });
  } catch (error) {
    return json({ error: messageOf(error) }, 500);
  }
}

/** POST /live2d —— 只接受 action=create。 */
export async function live2dCollectionPost(request: Request): Promise<Response> {
  try {
    const body = await bodyOf(request);
    if (body.action !== 'create') return json({ error: '未知操作' }, 400);
    const project = createProject({
      name: String(body.name ?? ''),
      title: body.title == null ? undefined : String(body.title),
      prompt: String(body.prompt ?? ''),
      preset: body.preset == null ? undefined : String(body.preset),
      seed: body.seed == null || body.seed === '' ? undefined : Number(body.seed),
    });
    return json({ project, projects: listProjects() });
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** GET /live2d/<name> —— 项目视图，附上正在跑的作业 id。 */
export function live2dProjectGet(name: string): Response {
  try {
    return json(projectView(name, runningJob(name)?.id ?? null));
  } catch (error) {
    return jsonError(error);
  }
}

/** POST /live2d/<name> —— update / generate / export / cancel。BusyError 为 409。 */
export async function live2dProjectPost(request: Request, name: string): Promise<Response> {
  try {
    const body = await bodyOf(request);
    const action = String(body.action ?? '');
    if (action === 'update') {
      const denoise =
        body.denoise && typeof body.denoise === 'object' ? (body.denoise as Record<string, number>) : undefined;
      const view = projectView(
        updateProject(name, {
          title: body.title == null ? undefined : String(body.title),
          prompt: body.prompt == null ? undefined : String(body.prompt),
          negative: body.negative == null ? undefined : String(body.negative),
          seed: body.seed == null || body.seed === '' ? undefined : Number(body.seed),
          confirmed: body.confirmed == null ? undefined : Boolean(body.confirmed),
          denoise,
        }).name,
        runningJob(name)?.id ?? null,
      );
      return json(view);
    }
    if (action === 'generate' || action === 'export') {
      const only = Array.isArray(body.only) ? body.only.map((item) => String(item)) : [];
      const job = startJob({
        project: name,
        action,
        only,
        force: Boolean(body.force),
      });
      return json({ job, view: projectView(name, job.id) });
    }
    if (action === 'cancel') {
      const id = String(body.jobId ?? '');
      if (!cancelJob(id)) return json({ error: '没有可取消的作业' }, 400);
      return json({ view: projectView(name, null) });
    }
    return json({ error: '未知操作' }, 400);
  } catch (error) {
    return jsonError(error);
  }
}

/** GET /live2d/<name>/media —— 按扩展名回二进制。 */
export function live2dMediaGet(request: Request, name: string): Response {
  try {
    const file = new URL(request.url).searchParams.get('file') ?? '';
    const full = resolveMedia(name, file);
    const ext = path.extname(full).toLowerCase();
    const type = TYPES[ext] ?? 'application/octet-stream';
    const download = new URL(request.url).searchParams.get('download') === '1';
    const body = fs.readFileSync(full);
    const headers: Record<string, string> = {
      'Content-Type': type,
      'Cache-Control': 'no-store',
    };
    if (download || type === 'application/octet-stream') {
      headers['Content-Disposition'] = `attachment; filename="${path.basename(full)}"`;
    }
    return new Response(body, { headers });
  } catch (error) {
    return json({ error: messageOf(error) }, 404);
  }
}

/** POST /live2d/<name>/reference —— 上传参考图 PNG。 */
export async function live2dReferencePost(request: Request, name: string): Promise<Response> {
  try {
    projectView(name);
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return json({ error: '没有上传文件' }, 400);
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length < 24 || bytes.toString('ascii', 1, 4) !== 'PNG') {
      return json({ error: '参考图请上传 PNG' }, 400);
    }
    const dest = referencePath(name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes);
    writeProject(readProject(name));
    return json(projectView(name));
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** POST /live2d/<name>/layer —— 上传图层 PNG，按画布尺寸校验后抠图。 */
export async function live2dLayerPost(request: Request, name: string): Promise<Response> {
  try {
    const form = await request.formData();
    const layerId = String(form.get('layer') ?? '');
    const file = form.get('file');
    if (!(file instanceof File)) return json({ error: '没有上传文件' }, 400);
    const view = projectView(name);
    const layer = view.layers.find((item) => item.id === layerId);
    if (!layer) return json({ error: '没有这个图层' }, 400);
    const bytes = Buffer.from(await file.arrayBuffer());
    const size = pngSize(bytes);
    if (!size) return json({ error: '请上传 PNG' }, 400);
    const anchored = Boolean(view.referenceUrl) || view.layers.some((item) => item.ready && item.id !== layerId);
    if (anchored && (size.width !== view.canvas.width || size.height !== view.canvas.height)) {
      return json(
        { error: `这张图是 ${size.width}×${size.height}，要和现有画布 ${view.canvas.width}×${view.canvas.height} 一样大` },
        400,
      );
    }
    const dest = layerPath(name, layerId);
    const temp = path.join(os.tmpdir(), `live2d-${name}-${layerId}.png`);
    fs.writeFileSync(temp, bytes);
    await matteFile(temp, dest);
    fs.rmSync(temp, { force: true });
    writeProject(readProject(name));
    return json(projectView(name));
  } catch (error) {
    return json({ error: messageOf(error) }, 400);
  }
}

/** GET /live2d/jobs/<id> —— 找不到 404。 */
export function live2dJobGet(id: string): Response {
  const job = getJob(id);
  if (!job) return json({ error: '没有这个作业' }, 404);
  return json({ job });
}

/** POST /live2d/jobs/<id>/cancel —— 取消失败 400。 */
export function live2dJobCancelPost(id: string): Response {
  if (!cancelJob(id)) return json({ error: '没有正在跑的作业' }, 400);
  return json({ job: getJob(id) });
}
