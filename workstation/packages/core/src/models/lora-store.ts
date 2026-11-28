import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { localAiRoot } from '../config.ts';

// Keep the bundled scripts catalog read-only. This overlay also records removals,
// so scanning local files cannot silently resurrect an unregistered entry.
export function loraIndexFile() { return path.join(localAiRoot(), 'work', 'loras-index.json'); }
export interface LoraIndex { items: Record<string, any>; deleted: string[] }
export function readLoraIndex(): LoraIndex {
  try {
    const raw = JSON.parse(fs.readFileSync(loraIndexFile(), 'utf8').replace(/^\uFEFF/, ''));
    // Earlier local collectors wrote a bare name -> metadata map.
    return { items: raw.items ?? raw, deleted: Array.isArray(raw.deleted) ? raw.deleted : [] };
  }
  catch (e: any) { if (e.code === 'ENOENT') return { items: {}, deleted: [] }; throw e; }
}
export function atomicWrite(file: string, bytes: string | Uint8Array) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try { fs.writeFileSync(temporary, bytes, { flag: 'wx' }); fs.renameSync(temporary, file); }
  finally { fs.rmSync(temporary, { force: true }); }
}
// Synchronous critical sections never yield within this host; a lock file also
// prevents concurrent writes from another plugin host/process.
export function changeLoraIndex<T>(change: (index: LoraIndex) => T): T {
  const file = loraIndexFile(); fs.mkdirSync(path.dirname(file), { recursive: true });
  const lock = `${file}.lock`;
  const fd = fs.openSync(lock, 'wx');
  try { const index = readLoraIndex(); const result = change(index); atomicWrite(file, JSON.stringify(index, null, 2)); return result; }
  finally { fs.closeSync(fd); fs.rmSync(lock, { force: true }); }
}
export function validLoraName(name: unknown): name is string {
  return typeof name === 'string' && name.length < 220 && !/[<>:"/\\|?*\x00-\x1f]/.test(name) && !name.includes('..') && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name) && /\.(safetensors|ckpt|pt)$/i.test(name);
}
export function loraDirs() { return [path.join(localAiRoot(), 'work', 'loras'), path.join(localAiRoot(), 'models', 'comfyui', 'loras')]; }
export function localLoraFiles() {
  const files = new Map<string, { file: string; stat: fs.Stats }>();
  for (const dir of loraDirs()) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!validLoraName(name)) continue;
      const file = path.join(dir, name); const stat = fs.lstatSync(file);
      if (stat.isFile()) files.set(name, { file, stat }); // Never follow symlinks.
    }
  }
  return files;
}
export function previewFile(name: string): string | undefined {
  if (!validLoraName(name)) return;
  const extension = readLoraIndex().items[name]?.previewExt;
  if (['jpg','jpeg','png','webp','gif','avif'].includes(extension)) {
    const file = path.join(loraDirs()[0], `${name}.preview.${extension}`);
    try { if (fs.lstatSync(file).isFile()) return file; } catch { /* missing */ }
  }
  for (const dir of loraDirs()) for (const ext of ['jpg','jpeg','png','webp','gif','avif']) {
    const file = path.join(dir, `${name}.preview.${ext}`);
    try { if (fs.lstatSync(file).isFile()) return file; } catch { /* missing */ }
  }
}
