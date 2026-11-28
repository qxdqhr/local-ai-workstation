import fs from 'node:fs';
import path from 'node:path';
import { listLoras } from '../comic/loras.ts';
import { pickRandomLoras } from '../comic/random-lora-pick.ts';
import { atomicWrite, changeLoraIndex, loraDirs, localLoraFiles, validLoraName } from './lora-store.ts';

function validate(body: any, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error('Expected an object');
  const allowed = ['name','label','kind','kindPending','trigger','baseModels','strengthHint','note','downloadUrl','downloads'];
  if (Object.keys(body).some(key => !allowed.includes(key))) throw Error('Unknown field');
  if (!partial && !validLoraName(body.name)) throw Error('Invalid LoRA name');
  for (const key of ['label','trigger','note','downloadUrl']) if (body[key] !== undefined && (typeof body[key] !== 'string' || body[key].length > 20000)) throw Error(`Invalid ${key}`);
  if (body.kind !== undefined && !['style','character','action','scene','clothing','quality','slider','other'].includes(body.kind)) throw Error('Invalid kind');
  if (body.baseModels !== undefined && (!Array.isArray(body.baseModels) || body.baseModels.some((v: any) => typeof v !== 'string' || !v || v.length > 200))) throw Error('Invalid baseModels');
  if (body.strengthHint !== undefined && (!body.strengthHint || !Number.isFinite(body.strengthHint.model) || !Number.isFinite(body.strengthHint.clip))) throw Error('Invalid strengthHint');
  if (body.downloads !== undefined && (!Number.isSafeInteger(body.downloads) || body.downloads < 0)) throw Error('Invalid downloads');
  if (body.downloadUrl) { const url = new URL(body.downloadUrl); if (!['http:','https:'].includes(url.protocol)) throw Error('Invalid downloadUrl'); }
}
function view(name: string) { const entry = listLoras().find(item => item.name === name); if (!entry) throw Error('LoRA not found'); const { compatibleWith, ...data } = entry; return data; }
export async function loraManage(request: Request, pathname: string): Promise<Response | null> {
  if (pathname !== '/loras' && !pathname.startsWith('/loras/')) return null;
  if (pathname === '/loras' && request.method === 'GET') return null;
  const match = /^\/loras\/([^/]+)(\/preview)?$/.exec(pathname);
  try {
    if (pathname === '/loras/import-local' && request.method === 'POST') {
      const body = await request.json();
      const candidates = [...localLoraFiles().keys()].filter(name => /\.safetensors$/i.test(name) && !listLoras().some(item => item.name === name && item.catalogued));
      if (body.scan === true) return Response.json({ ok: true, data: candidates });
      if (!Array.isArray(body.names) || body.names.some((name: any) => !validLoraName(name) || !candidates.includes(name))) throw Error('Invalid local selection');
      changeLoraIndex(index => { for (const name of body.names) { index.items[name] = { name, label: name, baseModels: ['*'], source: 'local', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }; index.deleted = index.deleted.filter(n => n !== name); } });
      return Response.json({ ok: true, data: body.names.map(view) });
    }
    if (pathname === '/loras/random-pick' && (request.method === 'GET' || request.method === 'POST')) {
      const body = request.method === 'POST' ? await request.json() : {};
      const modelVersion = typeof body.modelVersion === 'string' ? body.modelVersion.trim() : '';
      if (!modelVersion) throw Error('请选择底模');
      const count = body.count === 3 ? 3 : 2;
      const catalog = listLoras();
      const rawExclude = Array.isArray(body.excludeKinds) ? body.excludeKinds.map(String) : [];
      const excludeKinds = rawExclude.filter((k: string) =>
        (['style', 'character', 'action', 'scene', 'clothing', 'quality', 'slider'] as string[]).includes(k),
      );
      const result = pickRandomLoras(catalog, {
        count,
        modelVersion,
        locks: body.locks,
        current: body.current,
        ...(excludeKinds.length ? { excludeKinds } : {}),
      });
      return Response.json({ ok: true, ...result });
    }
    if (pathname === '/loras' && request.method === 'POST') {
      const body = await request.json(); validate(body);
      if (listLoras().some(item => item.name === body.name && item.catalogued)) throw Error('LoRA already registered');
      if (!localLoraFiles().has(body.name) && !body.downloadUrl) throw Error('A local file or downloadUrl is required');
      changeLoraIndex(index => { index.items[body.name] = { ...body, baseModels: body.baseModels ?? ['*'], source: body.downloadUrl ? 'remote' : 'local', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }; index.deleted = index.deleted.filter(n => n !== body.name); });
      return Response.json({ ok: true, data: view(body.name) });
    }
    if (!match) return null;
    const name = decodeURIComponent(match[1]); if (!validLoraName(name)) throw Error('Invalid LoRA name');
    if (match[2] && request.method === 'POST') {
      view(name);
      const form = await request.formData(); const file = form.get('file');
      if (form.get('remove') === 'true') {
        changeLoraIndex(index => { index.items[name] = { ...view(name), previewRemoved: true, updatedAt: new Date().toISOString() }; });
      } else {
        if (!(file instanceof File) || file.size > 10 * 1024 * 1024 || !file.size) throw Error('Invalid preview (max 10 MB)');
        const ext = ({ 'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/avif':'avif' } as Record<string,string>)[file.type];
        if (!ext) throw Error('Unsupported image type');
        const bytes = new Uint8Array(await file.arrayBuffer());
        const target = path.join(loraDirs()[0], `${name}.preview.${ext}`);
        const previous = fs.existsSync(target) ? fs.readFileSync(target) : null;
        let written = false;
        try {
          changeLoraIndex(index => { atomicWrite(target, bytes); written = true; index.items[name] = { ...view(name), ...index.items[name], previewExt: ext, previewRemoved: false, updatedAt: new Date().toISOString() }; });
        } catch (error) {
          if (written) { if (previous) atomicWrite(target, previous); else fs.rmSync(target, { force: true }); }
          throw error;
        }
      }
      return Response.json({ ok: true, data: view(name) });
    }
    if (request.method === 'PATCH' && !match[2]) {
      const body = await request.json(); validate(body, true);
      if (body.name !== undefined && body.name !== name) throw Error('Name is immutable');
      changeLoraIndex(index => {
        const patch = { ...body, updatedAt: new Date().toISOString() } as Record<string, unknown>;
        if (body.kind !== undefined) delete patch.kindPending;
        index.items[name] = { ...view(name), ...index.items[name], ...patch };
      });
      return Response.json({ ok: true, data: view(name) });
    }
    if (request.method === 'DELETE' && !match[2]) {
      view(name); const purge = new URL(request.url).searchParams.get('purge');
      if (purge !== null && !['true','false'].includes(purge)) throw Error('Invalid purge');
      const moved: { from: string; to: string }[] = [];
      try {
        changeLoraIndex(index => {
          if (purge === 'true') for (const dir of loraDirs()) {
            const from = path.join(dir, name); if (!fs.existsSync(from)) continue;
            if (!fs.lstatSync(from).isFile()) throw Error('Unsafe file');
            const to = path.join(loraDirs()[0], '_trash', `${Date.now()}-${moved.length}`, name);
            fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(from, to); moved.push({ from, to });
          }
          delete index.items[name]; index.deleted = [...new Set([...index.deleted, name])];
        });
      } catch (e) { for (const item of moved.reverse()) fs.renameSync(item.to, item.from); throw e; }
      return Response.json({ ok: true, data: { name, trash: moved.map(item => item.to) } });
    }
    return null;
  } catch (e) { return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 400 }); }
}
