/**
 * `/meishi` —— imas 粉丝名片：角色表、选题库、渲染、历史、取图、上传。
 */

import fs from 'node:fs';
import {
  deleteMeishi,
  listMeishi,
  meishiCasts,
  meishiFilePath,
  MeishiError,
  renderMeishi,
  researchChoices,
  saveMeishiUpload,
  type MeishiRenderInput,
} from '@ws/core/comic/meishi';
import { nodeRequest } from './body';

function sendJson(res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string | Buffer) => void }, status: number, body: unknown): true {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(text);
  return true;
}

function sendPng(res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: Buffer) => void }, file: string): true {
  const body = fs.readFileSync(file);
  res.statusCode = 200;
  res.setHeader('content-type', 'image/png');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('content-length', String(body.length));
  res.end(body);
  return true;
}

export async function handleMeishi(
  req: { method?: string; url?: string },
  res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string | Buffer) => void },
  pathname: string,
): Promise<boolean> {
  if (pathname !== '/meishi' && !pathname.startsWith('/meishi/')) return false;
  const method = String(req.method ?? 'GET');
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');

  try {
    if (pathname === '/meishi/casts' && method === 'GET') {
      return sendJson(res, 200, { items: meishiCasts() });
    }

    if (pathname === '/meishi/research' && method === 'GET') {
      return sendJson(res, 200, { items: await researchChoices() });
    }

    if (pathname === '/meishi/upload' && method === 'POST') {
      const body = (await (await nodeRequest(req)).json()) as { dataUrl?: string };
      const filePath = saveMeishiUpload(String(body.dataUrl ?? ''));
      return sendJson(res, 200, { ok: true, path: filePath });
    }

    if (pathname === '/meishi/render' && method === 'POST') {
      const body = (await (await nodeRequest(req)).json()) as MeishiRenderInput;
      const result = await renderMeishi(body);
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (pathname === '/meishi/file' && method === 'GET') {
      const id = url.searchParams.get('id') ?? '';
      const name = url.searchParams.get('name') ?? '';
      return sendPng(res, meishiFilePath(id, name));
    }

    if (pathname === '/meishi' && method === 'GET') {
      return sendJson(res, 200, { items: listMeishi(20) });
    }

    if (pathname === '/meishi' && method === 'DELETE') {
      const id = url.searchParams.get('id') ?? '';
      deleteMeishi(id);
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 405, { error: 'method not allowed', path: pathname });
  } catch (error) {
    const status = error instanceof MeishiError ? error.status : 500;
    return sendJson(res, status, { ok: false, error: error instanceof Error ? error.message : String(error) });
  }
}