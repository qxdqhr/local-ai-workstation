/**
 * imas 粉丝名片：角色表、选题库封面、spawn 本地 Pillow 渲染、历史读写。
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { localAiRoot } from '../config.ts';
import { killPid } from '../proc.ts';
import { loadPromptLib } from './spec.ts';

export const MEISHI_PYTHON = 'C:\\Users\\95166\\scoop\\apps\\python\\current\\python.exe';
const MEISHI_TIMEOUT_MS = 120_000;

export type MeishiSize = 'h91x55' | 'v54x86';
export type MeishiTemplate = 'simple' | 'gradient';
export type MeishiSides = 'single' | 'duplex';

export interface MeishiCast {
  key: string;
  name: string;
  roman: string;
  color: string;
}

export interface MeishiResearchChoice {
  id: string;
  title: string;
  source: string;
  url: string;
  coverUrl: string | null;
}

export interface MeishiCustomCast {
  name: string;
  roman: string;
  color: string;
}

export interface MeishiRenderInput {
  castKey?: string;
  customCast?: MeishiCustomCast;
  ownerName?: string;
  ownerRoman?: string;
  song?: string;
  message?: string;
  sns?: string;
  qr?: boolean;
  size: MeishiSize;
  sides: MeishiSides;
  template: MeishiTemplate;
  coverMode?: 'research' | 'upload' | 'none';
  researchId?: string;
  coverPath?: string;
}

export interface MeishiRenderResult {
  id: string;
  outDir: string;
  files: Array<'front' | 'back' | 'card' | 'preview'>;
  preview: string;
}

export interface MeishiHistoryItem {
  id: string;
  createdAt: string;
  castName: string;
  sides: MeishiSides;
  card: MeishiRenderInput;
}

export class MeishiError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = 'MeishiError';
  }
}

const CAST_META: Record<string, Omit<MeishiCast, 'key'>> = {
  hanami_saki: { name: '花海咲季', roman: 'Hanami Saki', color: '#d94f4f' },
  fujita_kotone: { name: '藤田琴音', roman: 'Fujita Kotone', color: '#6eb5e8' },
  hanami_ume: { name: '花海佑芽', roman: 'Hanami Ume', color: '#e8b84a' },
  hatsune_miku: { name: '初音未来', roman: 'Hatsune Miku', color: '#39c5bb' },
  megurine_luka: { name: '巡音流歌', roman: 'Megurine Luka', color: '#ffb7c5' },
  miku_and_luka: { name: '初音未来 & 巡音流歌', roman: 'Miku & Luka', color: '#6ec4b8' },
  saki_and_kotone: { name: '花海咲季 & 藤田琴音', roman: 'Saki & Kotone', color: '#c47a6b' },
  ume_and_kotone: { name: '花海佑芽 & 藤田琴音', roman: 'Ume & Kotone', color: '#c9a85c' },
  saki_and_ume: { name: '花海咲季 & 花海佑芽', roman: 'Saki & Ume', color: '#d97a3a' },
};

const SOURCE_LABEL: Record<string, string> = {
  official: '公式',
  bilibili: 'B站',
  github: 'GitHub',
};

function meishiRoot(): string {
  return path.join(localAiRoot(), 'data', 'meishi');
}

function renderScript(): string {
  return path.join(localAiRoot(), 'work', 'scripts', 'meishi-render.py');
}

function researchFile(): string {
  return path.join(localAiRoot(), 'work', 'comic-daily', 'research-topics.json');
}

function titleCaseWords(input: string): string {
  return input
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function castFromKey(key: string): MeishiCast {
  const meta = CAST_META[key];
  if (meta) return { key, ...meta };
  const label = titleCaseWords(key.replace(/_/g, ' '));
  return { key, name: label, roman: label, color: '#888888' };
}

function slugPart(input: string): string {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'custom';
}

function stampId(when = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${when.getFullYear()}${pad(when.getMonth() + 1)}${pad(when.getDate())}-${pad(when.getHours())}${pad(when.getMinutes())}`;
}

function limit(text: string | undefined, max: number, label: string): string {
  const value = String(text ?? '').trim();
  if (value.length > max) throw new MeishiError(`${label} 不能超过 ${max} 字`);
  return value;
}

function readResearchCards(): Array<{ id: string; source: string; url: string; title: string; state: string }> {
  const file = researchFile();
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { cards?: unknown[] };
    const cards = Array.isArray(parsed.cards) ? parsed.cards : [];
    const out: Array<{ id: string; source: string; url: string; title: string; state: string }> = [];
    for (const raw of cards) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const row = raw as Record<string, unknown>;
      if (typeof row.id !== 'string' || typeof row.source !== 'string' || typeof row.url !== 'string' || typeof row.title !== 'string') continue;
      out.push({ id: row.id, source: row.source, url: row.url, title: row.title, state: String(row.state ?? '') });
    }
    return out;
  } catch {
    return [];
  }
}

/** 从提示词库 character 段列出可选推し。 */
export function meishiCasts(): MeishiCast[] {
  const lib = loadPromptLib();
  return Object.keys(lib.character ?? {})
    .filter((key) => !key.startsWith('_'))
    .sort((a, b) => castFromKey(a).name.localeCompare(castFromKey(b).name, 'zh'))
    .map((key) => castFromKey(key));
}

async function fetchText(url: string, timeoutMs = 20_000): Promise<string> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120',
      Accept: 'text/html,application/json',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

/** 按来源解析封面 URL；失败返回 null。 */
export async function resolveCoverUrl(url: string, source?: string): Promise<string | null> {
  const raw = String(url ?? '').trim();
  if (!raw) return null;
  const kind = String(source ?? '').toLowerCase();
  try {
    if (kind === 'bilibili' || /bilibili\.com/i.test(raw)) {
      const bvid = /BV[\w]+/i.exec(raw)?.[0];
      if (!bvid) return null;
      const json = JSON.parse(await fetchText(`https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`)) as {
        data?: { pic?: string };
      };
      return typeof json.data?.pic === 'string' ? json.data.pic : null;
    }
    if (kind === 'github' || /github\.com/i.test(raw)) {
      const owner = /github\.com\/([^/]+)/i.exec(raw)?.[1];
      return owner ? `https://github.com/${owner}.png` : null;
    }
    const html = await fetchText(raw);
    const og = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html)
      ?? /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i.exec(html);
    return og?.[1] ?? null;
  } catch {
    return null;
  }
}

/** 读取选题池里 state=pending 的卡，附带封面 URL（可能为空）。 */
export async function researchChoices(): Promise<MeishiResearchChoice[]> {
  const pending = readResearchCards().filter((card) => card.state === 'pending');
  const covers = await Promise.all(pending.map((card) => resolveCoverUrl(card.url, card.source)));
  return pending.map((card, index) => ({
    id: card.id,
    title: card.title,
    source: card.source,
    url: card.url,
    coverUrl: covers[index] ?? null,
  }));
}

function resolveCast(input: MeishiRenderInput): MeishiCast {
  if (input.customCast) {
    const name = limit(input.customCast.name, 20, '推し名');
    if (!name) throw new MeishiError('手填推し需要名字');
    const roman = limit(input.customCast.roman, 40, '推し罗马音') || name;
    const color = /^#[0-9a-fA-F]{3,8}$/.test(String(input.customCast.color ?? '')) ? input.customCast.color : '#888888';
    return { key: 'custom', name, roman, color };
  }
  const key = String(input.castKey ?? '').trim();
  if (!key) throw new MeishiError('请选择推し或开启手填');
  return castFromKey(key);
}

function findResearchCard(id: string) {
  return readResearchCards().find((card) => card.id === id) ?? null;
}

function meishiEnv(root: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    LOCAL_AI_HOME: root,
    PYTHONIOENCODING: 'utf-8',
    PYTHONUNBUFFERED: '1',
  };
}

function spawnRender(python: string, scriptPath: string, specPath: string, cwd: string): Promise<{ code: number; output: string; timedOut: boolean }> {
  return new Promise((resolve, reject) => {
    const child = spawn(python, [scriptPath, specPath], {
      cwd,
      env: meishiEnv(cwd),
      windowsHide: true,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    const append = (chunk: Buffer) => { output += chunk.toString('utf8'); };
    child.stdout?.on('data', append);
    child.stderr?.on('data', append);
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (child.pid) void killPid(child.pid);
    }, MEISHI_TIMEOUT_MS);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, output, timedOut });
    });
  });
}

function existingFiles(outDir: string, sides: MeishiSides): MeishiRenderResult['files'] {
  const names = sides === 'duplex' ? ['front', 'back', 'preview'] : ['card', 'preview'];
  return names.filter((name) => fs.existsSync(path.join(outDir, `${name}.png`))) as MeishiRenderResult['files'];
}

function parseCreatedAt(id: string, file: string): string {
  const match = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})-/.exec(id);
  if (match) {
    const [, y, mo, d, h, mi] = match;
    return new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi)).toISOString();
  }
  try {
    return fs.statSync(file).mtime.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

/** 保存本地上传的封面图，返回绝对路径。 */
export function saveMeishiUpload(dataUrl: string): string {
  const raw = String(dataUrl ?? '').trim();
  const matched = /^data:image\/(?:png|jpeg|jpg|webp);base64,(.+)$/i.exec(raw);
  if (!matched) throw new MeishiError('上传需要 PNG/JPEG data URL');
  const buf = Buffer.from(matched[1], 'base64');
  if (!buf.length) throw new MeishiError('上传图片是空的');
  if (buf.length > 12 * 1024 * 1024) throw new MeishiError('上传图片不能超过 12 MB');
  const dir = path.join(meishiRoot(), '_uploads');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${randomUUID()}.png`);
  fs.writeFileSync(file, buf);
  return file;
}

export function assertMeishiId(id: string): string {
  const value = String(id ?? '').trim();
  if (!/^[0-9A-Za-z._-]+$/.test(value)) throw new MeishiError('ID 非法', 400);
  return value;
}

/** 校验输入、写 spec、spawn 渲染器、落 card.json。 */
export async function renderMeishi(input: MeishiRenderInput): Promise<MeishiRenderResult> {
  const size = input.size;
  const template = input.template;
  const sides = input.sides;
  if (size !== 'h91x55' && size !== 'v54x86') throw new MeishiError('尺寸无效');
  if (template !== 'simple' && template !== 'gradient') throw new MeishiError('模板无效');
  if (sides !== 'single' && sides !== 'duplex') throw new MeishiError('面数无效');

  const cast = resolveCast(input);
  const owner = {
    name: limit(input.ownerName, 20, '名字'),
    roman: limit(input.ownerRoman, 40, '罗马音'),
  };
  const song = limit(input.song, 40, '喜欢的曲');
  const message = limit(input.message, 60, '一句话');
  const sns = limit(input.sns, 200, 'SNS');
  const qr = Boolean(input.qr) && Boolean(sns);

  const slug = input.customCast ? slugPart(cast.name) : slugPart(cast.key);
  const id = `${stampId()}-${slug}`;
  const outDir = path.join(meishiRoot(), id);
  fs.mkdirSync(outDir, { recursive: true });

  let cover: { path?: string; url?: string } | undefined;
  let topic: { title?: string; source?: string; url?: string } | undefined;
  const coverMode = input.coverMode ?? 'none';

  if (coverMode === 'upload' && input.coverPath) {
    const coverPath = path.resolve(String(input.coverPath));
    const root = path.resolve(localAiRoot());
    if (coverPath !== root && !coverPath.startsWith(root + path.sep)) throw new MeishiError('封面路径越界');
    if (!fs.existsSync(coverPath)) throw new MeishiError('上传封面不存在');
    cover = { path: coverPath };
  } else if (coverMode === 'research' && input.researchId) {
    const card = findResearchCard(String(input.researchId));
    if (!card) throw new MeishiError('选题不存在');
    topic = { title: card.title, source: SOURCE_LABEL[card.source] ?? card.source, url: card.url };
    const url = await resolveCoverUrl(card.url, card.source);
    if (url) cover = { url };
  }

  const spec = {
    id,
    size,
    template,
    sides,
    bleedMm: 3,
    cast: { key: cast.key, name: cast.name, roman: cast.roman, color: cast.color },
    owner,
    song,
    message,
    sns,
    qr,
    ...(cover ? { cover } : {}),
    ...(topic ? { topic } : {}),
    outDir,
  };

  const specPath = path.join(outDir, 'spec.json');
  fs.writeFileSync(specPath, `${JSON.stringify(spec, null, 2)}\n`, 'utf8');

  const script = renderScript();
  if (!fs.existsSync(script)) throw new MeishiError(`找不到渲染脚本：${script}`, 500);
  if (!fs.existsSync(MEISHI_PYTHON)) throw new MeishiError(`找不到 Python：${MEISHI_PYTHON}`, 500);

  const result = await spawnRender(MEISHI_PYTHON, script, specPath, localAiRoot());
  if (result.timedOut) throw new MeishiError('渲染超时（120s）', 504);
  if (result.code !== 0) {
    throw new MeishiError(`渲染失败（退出码 ${result.code}）：${result.output.trim().slice(-400)}`, 500);
  }

  const cardInput: MeishiRenderInput = {
    castKey: input.customCast ? undefined : cast.key,
    customCast: input.customCast,
    ownerName: owner.name,
    ownerRoman: owner.roman,
    song,
    message,
    sns,
    qr,
    size,
    sides,
    template,
    coverMode,
    researchId: input.researchId,
    coverPath: cover?.path,
  };
  fs.writeFileSync(path.join(outDir, 'card.json'), `${JSON.stringify(cardInput, null, 2)}\n`, 'utf8');

  const files = existingFiles(outDir, sides);
  if (!files.includes('preview')) throw new MeishiError('渲染完成但缺少 preview.png', 500);

  return { id, outDir, files, preview: path.join(outDir, 'preview.png') };
}

export function listMeishi(limit = 20): MeishiHistoryItem[] {
  const root = meishiRoot();
  if (!fs.existsSync(root)) return [];
  const items: MeishiHistoryItem[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    const cardFile = path.join(root, entry.name, 'card.json');
    if (!fs.existsSync(cardFile)) continue;
    try {
      const card = JSON.parse(fs.readFileSync(cardFile, 'utf8')) as MeishiRenderInput;
      const cast = card.customCast
        ? { name: card.customCast.name }
        : castFromKey(String(card.castKey ?? 'custom'));
      items.push({
        id: entry.name,
        createdAt: parseCreatedAt(entry.name, cardFile),
        castName: cast.name,
        sides: card.sides ?? 'duplex',
        card,
      });
    } catch {
      /* 跳过损坏记录 */
    }
  }
  return items.sort((a, b) => b.id.localeCompare(a.id)).slice(0, limit);
}

export function deleteMeishi(id: string): void {
  const safe = assertMeishiId(id);
  const dir = path.join(meishiRoot(), safe);
  const root = path.resolve(meishiRoot());
  const resolved = path.resolve(dir);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) throw new MeishiError('路径越界', 400);
  if (!fs.existsSync(resolved)) throw new MeishiError('记录不存在', 404);
  fs.rmSync(resolved, { recursive: true, force: true });
}

export function meishiFilePath(id: string, name: string): string {
  const safeId = assertMeishiId(id);
  const allowed = new Set(['front', 'back', 'card', 'preview']);
  if (!allowed.has(name)) throw new MeishiError('文件名不在白名单', 400);
  const file = path.join(meishiRoot(), safeId, `${name}.png`);
  const root = path.resolve(meishiRoot());
  const resolved = path.resolve(file);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) throw new MeishiError('路径越界', 400);
  if (!fs.existsSync(resolved)) throw new MeishiError('文件不存在', 404);
  return resolved;
}