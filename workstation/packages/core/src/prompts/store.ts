import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { localAiRoot, workstationRoot } from '../config.ts';
import { resolveCategories } from './types.ts';
import type { LibraryView, PromptCommand, PromptContent, PromptEntry, PromptFilter, PromptLibrary, PromptVersion } from './types.ts';

export class PromptError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}
const fail = (message: string): never => { throw new PromptError(message); };
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(s => typeof s === 'string' && !!s.trim());
const integer = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0;
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const empty = (): PromptLibrary => ({ schemaVersion: 1, revision: 0, entries: [], copies: [] });
export function validateContent(v: unknown): asserts v is PromptContent {
  if (!object(v)) fail('词条必须是 JSON 对象');
  const c = v as Record<string, unknown>;
  for (const k of ['name', 'text', 'note', 'source']) if (typeof c[k] !== 'string') fail(`${k} 必须是文本`);
  if (!(c.name as string).trim()) fail('名称不能为空');
  if (!(c.text as string).trim()) fail('正文不能为空');
  if (!['positive', 'negative'].includes(String(c.polarity))) fail('极性必须为 positive 或 negative');
  if (c.usage !== undefined && !['visual', 'outline', 'character'].includes(String(c.usage))) fail('usage 必须为 visual、outline 或 character');
  if (!object(c.categories) || !['work', 'character', 'plot'].every(k => strings((c.categories as Record<string, unknown>)[k]))) fail('分类 work / character / plot 必须是文本数组');
  const rawStyle = (c.categories as Record<string, unknown>).style;
  if (rawStyle !== undefined && !strings(rawStyle)) fail('分类 style 必须是文本数组');
  if (!strings(c.tags)) fail('标签必须是文本数组');
  if (!object(c.constraints)) fail('适用约束必须是对象');
  for (const [k, value] of Object.entries(c.constraints as object)) {
    if (!['baseModel', 'lora', 'trigger', 'triggerSource', 'fingerprint'].includes(k) || typeof value !== 'string') fail(`约束 ${k} 必须是已知文本字段`);
  }
}
function validateVersion(v: unknown): asserts v is PromptVersion {
  validateContent(v);
  const row = v as PromptVersion;
  if (!integer(row.revision) || row.revision < 1 || !date(row.updatedAt)) fail('词条修订号或修改时间无效');
}
export function validateLibrary(v: unknown): asserts v is PromptLibrary {
  if (!object(v) || v.schemaVersion !== 1 || !integer(v.revision) || !Array.isArray(v.entries) || !Array.isArray(v.copies)) fail('库结构无效：需要 schemaVersion=1、revision、entries、copies');
  const lib = v as unknown as PromptLibrary;
  const ids = new Set<string>();
  for (const e of lib.entries) {
    validateVersion(e);
    if (typeof e.id !== 'string' || !e.id || ids.has(e.id)) fail('词条 ID 缺失或重复');
    ids.add(e.id);
    if (!date(e.createdAt) || !['draft', 'published'].includes(e.state) || typeof e.locked !== 'boolean' || typeof e.archived !== 'boolean') fail('词条状态、锁定、归档或创建时间无效');
    if (e.importKey !== undefined && typeof e.importKey !== 'string') fail('导入来源键无效');
    if (e.published) { validateVersion(e.published); if (e.published.revision > e.revision) fail('发布版修订不能晚于当前版本'); }
    if (e.state === 'published' && (!e.published || JSON.stringify(version(e)) !== JSON.stringify(e.published))) fail('发布状态必须对应当前发布快照');
  }
  const copyIds = new Set<string>();
  for (const c of lib.copies) {
    if (!object(c) || typeof c.id !== 'string' || !c.id || copyIds.has(c.id) || !ids.has(c.entryId) || !integer(c.revision) || !date(c.at) || typeof c.destination !== 'string' || !['text', 'snapshot'].includes(c.format) || !['published', 'draft'].includes(c.version) || typeof c.warningAcknowledged !== 'boolean') fail('复制记录结构无效');
    copyIds.add(c.id); validateVersion(c.snapshot);
    if (c.snapshot.revision !== c.revision) fail('复制记录修订号不匹配');
  }
}
function content(c: PromptContent): PromptContent {
  validateContent(c);
  return structuredClone({
    name: c.name,
    text: c.text,
    polarity: c.polarity,
    ...(c.usage ? { usage: c.usage } : {}),
    categories: resolveCategories(c.categories),
    tags: c.tags,
    note: c.note,
    source: c.source,
    constraints: c.constraints,
  });
}
function version(e: PromptVersion): PromptVersion { return { ...content(e), revision: e.revision, updatedAt: e.updatedAt }; }
export function promptWarnings(c: PromptContent): string[] {
  if (!c.constraints.lora) return ['未验证：没有绑定可核对的 LoRA 信息；文本不保证出图效果'];
  const out: string[] = [];
  if (!c.constraints.triggerSource || !c.constraints.trigger) out.push('未验证：请填写触发词及其元数据或人工确认来源');
  if (c.constraints.trigger && !c.text.includes(c.constraints.trigger)) out.push('已知冲突：正文未包含登记的 LoRA 触发词（仅警告，不自动改写）');
  return out;
}
export function searchPrompts(entries: PromptEntry[], f: PromptFilter = {}): PromptEntry[] {
  return entries.filter(e => e.archived === !!f.archived && (!f.q || `${e.name}\n${e.text}`.toLowerCase().includes(f.q.toLowerCase())) &&
    (['work', 'character', 'plot', 'style'] as const).every(k => !f[k]?.length || f[k]!.some(s => resolveCategories(e.categories)[k].includes(s))) &&
    (!f.tags?.length || f.tags.every(s => e.tags.includes(s))));
}
export function duplicates(entries: PromptEntry[], c: PromptContent, exclude?: string): string[] {
  return entries.filter(e => !e.archived && e.id !== exclude && e.text === c.text && e.polarity === c.polarity &&
    ['baseModel', 'lora', 'trigger', 'fingerprint'].every(k => e.constraints[k as keyof typeof e.constraints] === c.constraints[k as keyof typeof c.constraints])).map(e => e.id);
}

/** Sync critical section + exclusive filesystem lock also serializes separate host processes. */
export class PromptStore {
  file: string;
  legacy: string;
  constructor(file = path.join(workstationRoot(), 'data/prompts/prompts.json'), legacy = path.join(localAiRoot(), 'scripts/comic/promptlib.json')) { this.file = file; this.legacy = legacy; }
  read(): LibraryView {
    if (!fs.existsSync(this.file)) return { library: empty(), etag: 'absent' };
    const raw = fs.readFileSync(this.file, 'utf8');
    let library: unknown;
    try { library = JSON.parse(raw); } catch { throw new PromptError('库文件不是有效 JSON；请从备份恢复，原文件未改动', 422); }
    validateLibrary(library);
    return { library, etag: hash(raw) };
  }
  backups(): { name: string; revision: number; at: string }[] {
    const dir = path.join(path.dirname(this.file), 'backups');
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter(n => /^\d{13}-[a-f0-9-]+\.json$/.test(n)).sort().reverse().flatMap(name => {
      try { const lib = this.backup(name); return [{ name, revision: lib.revision, at: new Date(Number(name.slice(0, 13))).toISOString() }]; } catch { return []; }
    });
  }
  backup(name: string): PromptLibrary {
    if (!/^\d{13}-[a-f0-9-]+\.json$/.test(name)) fail('备份名称无效');
    const lib: unknown = JSON.parse(fs.readFileSync(path.join(path.dirname(this.file), 'backups', name), 'utf8'));
    validateLibrary(lib); return lib;
  }
  previewRollback(name: string) {
    const target = this.backup(name); const current = this.read().library;
    return { target, added: target.entries.filter(e => !current.entries.some(c => c.id === e.id)).map(e => e.name), removed: current.entries.filter(e => !target.entries.some(c => c.id === e.id)).map(e => e.name), changed: target.entries.filter(e => { const c = current.entries.find(c => c.id === e.id); return c && JSON.stringify(c) !== JSON.stringify(e); }).map(e => e.name), copiesBefore: current.copies.length, copiesAfter: target.copies.length };
  }
  previewImport(includePersona = false) {
    const raw = fs.readFileSync(this.legacy, 'utf8'); const old: unknown = JSON.parse(raw);
    if (!object(old)) fail('旧库必须为 JSON 对象');
    const rows: { key: string; content: PromptContent }[] = [];
    for (const group of ['character', 'style', 'negative', 'scene', ...(includePersona ? ['_persona'] : [])]) {
      const groupData = (old as Record<string, unknown>)[group];
      if (!object(groupData)) continue;
      for (const [key, text] of Object.entries(groupData)) {
        if (key.startsWith('_') || typeof text !== 'string' || !text.trim()) continue;
        rows.push({
          key: `${group}/${key}`,
          content: {
            name: key,
            text,
            polarity: group === 'negative' || (group === '_persona' && key === 'negative') ? 'negative' : 'positive',
            usage: group === 'negative' || (group === '_persona' && key === 'negative') ? undefined : 'visual',
            categories: { work: [], character: [], plot: [], style: [] },
            tags: [`legacy:${group}`],
            note: '旧分组保留为标签；分类待人工确认',
            source: `scripts/comic/promptlib.json#${group}/${key}`,
            constraints: {},
          },
        });
      }
    }
    const current = this.read().library;
    const candidates = rows.map(row => ({ ...row, conflict: current.entries.find(e => e.importKey === row.key)?.id, duplicates: duplicates(current.entries, row.content) }));
    return { sourceEtag: hash(raw), total: candidates.length, conflicts: candidates.filter(c => c.conflict).length, candidates, ignored: ['sampling', 'canvas', 'model', 'generation', 'page_template'], personaNeedsConfirmation: !includePersona };
  }
  mutate(expected: { revision: number; etag: string }, command: PromptCommand): LibraryView {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const lock = `${this.file}.lock`; let fd: number;
    try { fd = fs.openSync(lock, 'wx'); } catch { throw new PromptError('词库正在保存；请重新载入后再试（遗留锁请确认没有保存进程后移除）', 409); }
    try {
      const before = this.read();
      if (!expected || expected.revision !== before.library.revision || expected.etag !== before.etag) throw new PromptError('词库已被其他窗口或外部编辑修改，请保留当前输入并重新载入后再保存', 409);
      let lib = structuredClone(before.library);
      const now = new Date().toISOString();
      const make = (c: PromptContent, importKey?: string): PromptEntry => ({ ...content(c), id: randomUUID(), revision: 1, createdAt: now, updatedAt: now, state: 'draft', locked: false, archived: false, ...(importKey ? { importKey } : {}) });
      if (command.action === 'create') lib.entries.push(make(command.content, command.importKey));
      else if (command.action === 'rollback') lib = structuredClone(this.backup(command.backup));
      else if (command.action === 'import') {
        const preview = this.previewImport(command.includePersona);
        if (preview.sourceEtag !== command.sourceEtag) throw new PromptError('旧库已改变，请重新预览导入', 409);
        for (const c of preview.candidates) if (!c.conflict) lib.entries.push(make(c.content, c.key));
      } else {
        const entry = lib.entries.find(e => e.id === command.id);
        if (!entry) throw new PromptError('词条不存在', 404);
        if (command.action === 'copy') {
          if (entry.archived) fail('归档词条不能复制');
          const snap = command.version === 'published' ? entry.published : command.version === 'draft' ? version(entry) : undefined;
          if (!snap) fail('没有发布版；复制草稿需要显式选择');
          const selected = snap!;
          if (selected.revision !== command.revision) throw new PromptError('复制版本已经改变，请重新复制', 409);
          if (!['text', 'snapshot'].includes(command.format) || typeof command.destination !== 'string' || typeof command.warningAcknowledged !== 'boolean') fail('复制登记格式无效');
          if (promptWarnings(selected).length && !command.warningAcknowledged) fail('请先确认触发词警告或未验证提示');
          lib.copies.push({ id: randomUUID(), entryId: entry.id, revision: selected.revision, at: now, destination: command.destination, format: command.format, version: command.version, snapshot: structuredClone(selected), warningAcknowledged: command.warningAcknowledged });
        } else if (command.action === 'delete') {
          if (entry.locked) fail('词条已锁定，请先解锁');
          lib.entries = lib.entries.filter(row => row.id !== entry.id);
          lib.copies = lib.copies.filter(row => row.entryId !== entry.id);
        } else if (command.action === 'lock') {
          if (typeof command.locked !== 'boolean') fail('锁定值必须是布尔值');
          entry.locked = command.locked;
        } else {
          if (entry.locked) fail('词条已锁定，请先解锁');
          if (entry.archived && command.action !== 'restore') fail('词条已归档，请先恢复');
          if (command.action === 'save') { Object.assign(entry, content(command.content)); entry.state = 'draft'; }
          else if (command.action === 'draft') entry.state = 'draft';
          else if (command.action === 'archive') entry.archived = true;
          else if (command.action === 'restore') entry.archived = false;
          else if (command.action !== 'publish') fail('未知操作');
          entry.revision++; entry.updatedAt = now;
          if (command.action === 'publish') { entry.state = 'published'; entry.published = version(entry); }
          // Non-content changes to a published entry preserve its content snapshot identity.
          else if (entry.state === 'published') entry.state = 'draft';
        }
      }
      lib.revision = before.library.revision + 1;
      validateLibrary(lib);
      const dir = path.join(path.dirname(this.file), 'backups'); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify(before.library, null, 2), { flag: 'wx' });
      const temp = `${this.file}.${randomUUID()}.tmp`;
      try { fs.writeFileSync(temp, JSON.stringify(lib, null, 2), { flag: 'wx' }); fs.renameSync(temp, this.file); } finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
      this.prune();
      return this.read();
    } finally { fs.closeSync(fd); fs.unlinkSync(lock); }
  }
  private prune() {
    const backups = this.backups(); const keep = new Set(backups.slice(0, 30).map(b => b.name)); const days = new Set<string>();
    for (const b of backups) if (Date.now() - Date.parse(b.at) <= 30 * 86400000 && !days.has(b.at.slice(0, 10))) { keep.add(b.name); days.add(b.at.slice(0, 10)); }
    for (const b of backups) if (!keep.has(b.name)) fs.unlinkSync(path.join(path.dirname(this.file), 'backups', b.name));
  }
}
