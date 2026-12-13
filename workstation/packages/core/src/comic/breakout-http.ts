import path from 'node:path';
import { previewComicPage } from './render.ts';
import { loadSpec } from './spec.ts';
import { resolveView } from './views.ts';
import { readBreakout, setBreakout } from './breakout-state.ts';

function context(project: string, run: string | null, panel: string) {
  const view = resolveView(project, run || null);
  const { spec } = loadSpec(view.specPath);
  if (!/^[\p{L}\p{N}_-]+$/u.test(panel) || !spec.panels.some(entry => entry.id === panel)) {
    throw new Error('找不到指定分格');
  }
  return { view, spec, panel, source: path.join(view.dir, 'panels', panel + '.png') };
}

function query(request: Request) {
  const args = new URL(request.url).searchParams;
  return context(args.get('project') ?? '', args.get('run'), args.get('panel') ?? '');
}

function failure(error: unknown) {
  return Response.json({ error: error instanceof Error ? error.message : String(error) }, { status: 400 });
}

export function comicBreakoutGet(request: Request): Response {
  try {
    const { view, panel, source } = query(request);
    return Response.json(readBreakout(view.dir, panel, source), { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    return failure(error);
  }
}

export async function comicBreakoutPost(request: Request): Promise<Response> {
  try {
    const body = await request.json() as Record<string, unknown>;
    if (typeof body.enabled !== 'boolean') throw new Error('缺少出格开关');
    const { view, panel, source } = context(String(body.project ?? ''), typeof body.run === 'string' ? body.run : null, String(body.panel ?? ''));
    setBreakout(view.dir, panel, body.enabled);
    return Response.json(readBreakout(view.dir, panel, source));
  } catch (error) {
    return failure(error);
  }
}

export async function comicBreakoutPreviewGet(request: Request): Promise<Response> {
  try {
    const { view, spec, panel } = query(request);
    const page = spec.pages.find(item => item.panels.includes(panel));
    if (!page) throw new Error('请先应用排版，将分格放入已保存的页面');
    const videoPage = new URL(request.url).searchParams.get('video') === '1';
    return new Response(new Uint8Array(await previewComicPage(view.specPath, page.page, videoPage)), {
      headers: { 'content-type': 'image/png', 'cache-control': 'no-store' },
    });
  } catch (error) {
    return failure(error);
  }
}
