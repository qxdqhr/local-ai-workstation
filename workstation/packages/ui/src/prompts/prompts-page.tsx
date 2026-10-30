import { useEffect, useState } from 'react';
import type { LibraryView, PromptCommand, PromptContent, PromptEntry, PromptVersion } from '@ws/core/prompts/types';
import { Button, Checkbox, Field, Input, Select, Textarea } from '../primitives';
import { PageFrame } from '../shared/ui/page-frame';
import { PageEmpty, PageError, PageLoading } from '../shared/ui/page-feedback';
import { promptsClient, PromptsApiError, type Backup, type ImportPreview, type RollbackPreview } from './prompts-client';

type Dimension = 'work' | 'character' | 'plot';
const dimensions: { key: Dimension; label: string }[] = [{ key: 'work', label: '作品' }, { key: 'character', label: '角色' }, { key: 'plot', label: '剧情' }];
const split = (s: string) => [...new Set(s.split(/[,，]/).map(s => s.trim()).filter(Boolean))];
const fresh = (): PromptContent => ({ name: '', text: '', polarity: 'positive', categories: { work: [], character: [], plot: [] }, tags: [], note: '', source: '', constraints: {} });
const formFor = (c: PromptContent) => ({ name: c.name, text: c.text, polarity: c.polarity, work: c.categories.work.join(', '), character: c.categories.character.join(', '), plot: c.categories.plot.join(', '), tags: c.tags.join(', '), note: c.note, source: c.source, baseModel: c.constraints.baseModel ?? '', lora: c.constraints.lora ?? '', trigger: c.constraints.trigger ?? '', triggerSource: c.constraints.triggerSource ?? '', fingerprint: c.constraints.fingerprint ?? '' });
type Form = ReturnType<typeof formFor>;
const toContent = (f: Form): PromptContent => ({ name: f.name, text: f.text, polarity: f.polarity, categories: { work: split(f.work), character: split(f.character), plot: split(f.plot) }, tags: split(f.tags), note: f.note, source: f.source, constraints: Object.fromEntries(['baseModel', 'lora', 'trigger', 'triggerSource', 'fingerprint'].filter(k => f[k as keyof Form]).map(k => [k, f[k as keyof Form]])) });

export function PromptsPage() {
  const [view, setView] = useState<LibraryView | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [duplicateIds, setDuplicateIds] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [tags, setTags] = useState('');
  const [filters, setFilters] = useState<Record<Dimension, string[]>>({ work: [], character: [], plot: [] });
  const [archived, setArchived] = useState(false);
  const [destination, setDestination] = useState('');
  const [copyVersion, setCopyVersion] = useState<'published' | 'draft'>('published');
  const [copyFormat, setCopyFormat] = useState<'text' | 'snapshot'>('text');
  const [copyAck, setCopyAck] = useState(false);
  const [pendingCopy, setPendingCopy] = useState<Extract<PromptCommand, { action: 'copy' }> | null>(null);
  const [backups, setBackups] = useState<Backup[] | null>(null);
  const [backupName, setBackupName] = useState('');
  const [rollback, setRollback] = useState<RollbackPreview | null>(null);
  const [persona, setPersona] = useState(false);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const entry = view?.library.entries.find(e => e.id === selected);
  const fail = (e: unknown) => { setError(e instanceof Error ? e.message : String(e)); setConflict(e instanceof PromptsApiError && e.status === 409); };
  const select = (e?: PromptEntry) => {
    setSelected(e?.id ?? null); setForm(e ? formFor(e) : null); setDirty(false); setWarnings([]); setDuplicateIds([]); setCopyAck(false); setNotice('');
  };
  async function load(preserve = false) {
    setBusy(true); setError('');
    try {
      const next = await promptsClient.list(); setView(next); setConflict(false);
      if (!preserve) select(next.library.entries.find(e => e.id === selected) ?? next.library.entries.find(e => !e.archived));
      else setNotice('已载入最新库；当前编辑内容保留，请核对后再保存。');
    } catch (e) { fail(e); } finally { setBusy(false); }
  }
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (!dirty) return;
    const prevent = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', prevent); return () => window.removeEventListener('beforeunload', prevent);
  }, [dirty]);
  const canLeave = () => !dirty || window.confirm('当前输入尚未保存，确定放弃这些输入？');
  const patch = <K extends keyof Form>(key: K, value: Form[K]) => { setForm(f => f && ({ ...f, [key]: value })); setDirty(true); setWarnings([]); setDuplicateIds([]); };
  async function change(command: PromptCommand) {
    if (!view) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const next = await promptsClient.change(view, command); setView(next); setConflict(false);
      const nextId = command.action === 'create' ? next.library.entries[next.library.entries.length - 1]?.id : selected;
      select(next.library.entries.find(e => e.id === nextId)); setNotice('已保存');
      setRollback(null); setBackupName(''); setBackups(null); setImportPreview(null);
      return next;
    } catch (e) { fail(e); } finally { setBusy(false); }
  }
  async function save() {
    if (!form || !view) return;
    setBusy(true); setError('');
    try {
      if (!form.name.trim()) throw new Error('名称不能为空，请填写名称后再保存');
      if (!form.text.trim()) throw new Error('正文不能为空，请填写正文后再保存');
      const c = toContent(form); const check = await promptsClient.check(c, selected ?? undefined);
      const result = await change(selected ? { action: 'save', id: selected, content: c } : { action: 'create', content: c });
      if (result) { setWarnings(check.warnings); setDuplicateIds(check.duplicates); setNotice('草稿已保存；发布后成为默认可复制版本'); }
    } catch (e) { fail(e); } finally { setBusy(false); }
  }
  const sourceVersion: PromptVersion | undefined = entry ? copyVersion === 'published' ? entry.published : entry : undefined;
  const copies = view?.library.copies.filter(c => c.entryId === selected) ?? [];
  const staleCopies = copies.filter(c => entry?.archived || c.snapshot.text !== entry?.text || JSON.stringify(c.snapshot.constraints) !== JSON.stringify(entry?.constraints));
  const rows = view?.library.entries.filter(e => e.archived === archived && (!q || `${e.name}\n${e.text}`.toLowerCase().includes(q.toLowerCase())) && dimensions.every(d => !filters[d.key].length || filters[d.key].some(v => e.categories[d.key].includes(v))) && split(tags).every(tag => e.tags.includes(tag))) ?? [];
  async function copy() {
    if (!entry || !sourceVersion || !view) return;
    setBusy(true); setError(''); setNotice('');
    let copied = false;
    const command: Extract<PromptCommand, { action: 'copy' }> = { action: 'copy', id: entry.id, revision: sourceVersion.revision, version: copyVersion, destination, format: copyFormat, warningAcknowledged: true };
    try {
      if (dirty) throw new Error('请先保存当前输入，再选择要复制的已保存版本');
      if (!copyAck) throw new Error('请先确认触发词警告与未验证提示');
      const check = await promptsClient.check(sourceVersion, entry.id); setWarnings(check.warnings);
      const text = copyFormat === 'text' ? sourceVersion.text : JSON.stringify({ id: entry.id, ...toContent(formFor(sourceVersion)), revision: sourceVersion.revision, updatedAt: sourceVersion.updatedAt }, null, 2);
      await navigator.clipboard.writeText(text); copied = true;
      const next = await promptsClient.change(view, command); setView(next); setPendingCopy(null);
      setNotice('已复制，模块内复制次数已登记；去向为用户登记，粘贴后的副本独立。');
    } catch (e) { if (copied) { setPendingCopy(command); fail(new Error(`正文已复制，但登记失败：${e instanceof Error ? e.message : String(e)}。可重试登记，无需再次复制。`)); } else fail(e); }
    finally { setBusy(false); }
  }
  const locked = !!entry?.locked || !!entry?.archived;
  return <PageFrame legacy={false} className="px-4 py-4">
    <div className="mx-auto flex max-w-[1600px] flex-col gap-4 text-[12.5px]">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="m-0 text-[18px] font-semibold">提示词</h1><p className="mt-1 mb-0 text-ws-dim">全局素材库。编辑、保存，再复制到需要的地方；复制后的副本独立。</p></div>
        <div className="flex flex-wrap gap-2">
          <Button tone="primary" disabled={busy} onClick={() => { if (canLeave()) { select(); setForm(formFor(fresh())); } }}>新建词条</Button>
          <Button disabled={busy} onClick={() => { setImportOpen(v => !v); setImportPreview(null); }}>导入旧库</Button>
          <Button disabled={busy} onClick={async () => { setError(''); try { setBackups((await promptsClient.backups()).backups); } catch (e) { fail(e); } }}>备份与回滚</Button>
          <Button disabled={busy} onClick={() => void load(true)}>重新载入</Button>
        </div>
      </header>
      {error ? <PageError task="提示词操作未完成" recovery={conflict ? '其他窗口已修改词库。复制保留当前输入后，点击「重新载入」并核对最新内容，再保存。' : error}>{error}</PageError> : null}
      {notice ? <p role="status" className="m-0 text-ws-ok">{notice}</p> : null}
      {pendingCopy ? <Button disabled={busy} onClick={async () => { setBusy(true); try { const latest = await promptsClient.list(); setView(await promptsClient.change(latest, pendingCopy)); setPendingCopy(null); setError(''); setNotice('复制登记已补记，剪贴板未重复写入。'); } catch (e) { fail(e); } finally { setBusy(false); } }}>重试登记这次复制</Button> : null}
      {!view && busy ? <PageLoading>正在读取提示词库…</PageLoading> : null}
      {importOpen ? <section aria-label="旧库导入" className="grid gap-3 rounded-lg border border-ws-border p-4">
        <h2 className="m-0 text-[14px]">旧库导入</h2><p className="m-0 text-ws-dim">只读四组词条；来源键冲突将跳过，保留人工修改。scene 留为旧分组标签，分类待人工确认。</p>
        <Checkbox label="单独确认：也将 _persona 正负文本作为普通词条导入" checked={persona} onChange={e => { setPersona(e.target.checked); setImportPreview(null); }} />
        <Button disabled={busy} onClick={async () => { try { setImportPreview(await promptsClient.previewImport(persona)); } catch (e) { fail(e); } }}>预览导入数量与冲突</Button>
        {importPreview ? <><p className="m-0" role="status">共 {importPreview.total} 条，来源冲突 {importPreview.conflicts} 条；将新增 {importPreview.total - importPreview.conflicts} 条。</p>
          <div className="max-h-48 overflow-auto"><ul>{importPreview.candidates.map(c => <li key={c.key}>{c.key} · {c.conflict ? '冲突，跳过' : '新增'}{c.duplicates.length ? ' · 正文完全重复，保留独立词条' : ''}</li>)}</ul></div>
          <Button disabled={busy || !view} onClick={() => { if (canLeave()) void change({ action: 'import', includePersona: persona, sourceEtag: importPreview.sourceEtag }); }}>确认导入（不覆盖冲突）</Button></> : null}
      </section> : null}
      {backups ? <section aria-label="备份与回滚" className="grid gap-3 rounded-lg border border-ws-border p-4">
        <h2 className="m-0 text-[14px]">备份与回滚</h2><p className="m-0 text-ws-dim">整库恢复包含复制登记；恢复前备份当前库。保留最近 30 份及近 30 天每日最后一份。</p>
        {backups.length ? <><Field label="选择备份"><Select value={backupName} onChange={async e => { const name = e.target.value; setBackupName(name); setRollback(null); if (name) try { setRollback(await promptsClient.previewBackup(name)); } catch (e) { fail(e); } }}><option value="">请选择</option>{backups.map(b => <option key={b.name} value={b.name}>r{b.revision} · {new Date(b.at).toLocaleString()} · {b.name.slice(-13)}</option>)}</Select></Field>
        {rollback ? <><div role="status">新增：{rollback.added.join('、') || '无'}；移除：{rollback.removed.join('、') || '无'}；变更：{rollback.changed.join('、') || '无'}；复制登记 {rollback.copiesBefore} → {rollback.copiesAfter}</div>
        <details><summary className="cursor-pointer">查看词条字段差异</summary><div className="mt-3 grid gap-3">{rollback.target.entries.filter(e => { const current = view?.library.entries.find(c => c.id === e.id); return !current || JSON.stringify(current) !== JSON.stringify(e); }).map(target => {
          const current = view?.library.entries.find(c => c.id === target.id);
          return <section key={target.id} className="grid min-w-0 gap-2"><h3 className="m-0 text-[13px]">{target.name}</h3><div className="grid min-w-0 gap-3 sm:grid-cols-2"><div className="min-w-0"><strong>当前内容</strong><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-[11.5px]">{current ? JSON.stringify(current, null, 2) : '当前不存在'}</pre></div><div className="min-w-0"><strong>备份内容</strong><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-[11.5px]">{JSON.stringify(target, null, 2)}</pre></div></div></section>;
        })}</div></details>
        <Button tone="danger" disabled={busy} onClick={() => { if (canLeave() && window.confirm('将用此备份替换整库，当前库会先自动备份。确定回滚？')) void change({ action: 'rollback', backup: backupName }); }}>确认整库回滚</Button></> : null}</> : <PageEmpty>还没有备份，首次保存时会自动创建。</PageEmpty>}
      </section> : null}
      <div role="search" aria-label="检索提示词" className="grid gap-3 sm:grid-cols-2">
        <Field label="搜索名称或正文"><Input type="search" placeholder="输入记得的一小段文字" value={q} onChange={e => setQ(e.target.value)} /></Field>
        <Field label="标签精确筛选" hint="逗号分隔，多个标签需同时满足"><Input placeholder="例如：人物, 常用" value={tags} onChange={e => setTags(e.target.value)} /></Field>
      </div>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[180px_minmax(230px,0.7fr)_minmax(0,1.3fr)]">
        <aside aria-label="分类树" className="grid gap-4 rounded-lg border border-ws-border bg-ws-surface p-3">
          <h2 className="m-0 text-[14px]">分类</h2>
          <Button onClick={() => { setFilters({ work: [], character: [], plot: [] }); setQ(''); setTags(''); }}>清除筛选</Button>
          {dimensions.map(d => <fieldset key={d.key} className="m-0 grid min-w-0 gap-2 border-0 p-0"><legend className="mb-2 font-semibold">{d.label}</legend>
            {[...new Set(view?.library.entries.flatMap(e => e.categories[d.key]) ?? [])].sort().map(value => <Checkbox key={value} label={value} checked={filters[d.key].includes(value)} onChange={e => setFilters(f => ({ ...f, [d.key]: e.target.checked ? [...f[d.key], value] : f[d.key].filter(s => s !== value) }))} />)}
            {!view?.library.entries.some(e => e.categories[d.key].length) ? <span className="text-ws-dim">尚未分类</span> : null}
          </fieldset>)}
          <p className="m-0 text-ws-dim">同类多选取并集，不同维度取交集。分类由你维护，不改变正文。</p>
          <Checkbox label="查看归档" checked={archived} onChange={e => setArchived(e.target.checked)} />
        </aside>
        <section aria-label="词条列表" className="min-w-0 overflow-hidden rounded-lg border border-ws-border bg-ws-surface">
          <header className="border-b border-ws-border p-3"><h2 className="m-0 text-[14px]">{archived ? '已归档' : '词条'} · {rows.length}</h2></header>
          <div className="max-h-[70vh] overflow-auto">{rows.map(e => <button type="button" key={e.id} aria-pressed={selected === e.id} onClick={() => { if (canLeave()) select(e); }} className={`block w-full cursor-pointer border-0 border-b border-solid border-ws-border p-3 text-left text-ws-text focus-visible:outline-2 focus-visible:outline-ws-brand ${selected === e.id ? 'bg-ws-raised' : 'bg-transparent hover:bg-ws-raised'}`}>
            <span className="block break-words font-semibold">{e.name}</span><span className="mt-1 block text-[11.5px] text-ws-dim">{e.state === 'published' ? '已发布' : '草稿'}{e.published && e.state === 'draft' ? ' · 保留发布版' : ''}{e.locked ? ' · 已锁定' : ''} · {e.polarity === 'positive' ? '正向' : '负向'} · r{e.revision}</span><span className="mt-2 line-clamp-2 block break-words text-ws-dim">{e.text}</span>
          </button>)}{!rows.length && view ? <div className="p-3"><PageEmpty title="没有匹配的词条">试试清除筛选，或新建一条提示词。</PageEmpty></div> : null}</div>
        </section>
        <section aria-label="词条详情" className="min-w-0 rounded-lg border border-ws-border bg-ws-surface p-4">
          {!form ? <PageEmpty title="选择或新建词条">从列表选择一条提示词，在这里编辑并保存。</PageEmpty> : <div className="grid min-w-0 gap-4">
            <header className="flex flex-wrap items-center justify-between gap-2"><h2 className="m-0 text-[14px]">{selected ? '编辑词条' : '新建词条'}{dirty ? ' · 未保存' : ''}</h2><span className="text-ws-dim">{entry ? `${entry.state === 'published' ? '已发布' : '草稿'} · r${entry.revision}` : '草稿'}</span></header>
            {entry?.locked ? <p className="m-0 text-ws-warn">已锁定，解锁后才能编辑。</p> : null}
            <fieldset disabled={locked || busy} className="m-0 grid min-w-0 gap-4 border-0 p-0">
              <Field label="名称"><Input value={form.name} onChange={e => patch('name', e.target.value)} /></Field>
              <Field label="用途"><Select value={form.polarity} onChange={e => patch('polarity', e.target.value as Form['polarity'])}><option value="positive">正向</option><option value="negative">负向</option></Select></Field>
              <Field label="正文" hint="按原文保存与复制，不自动改写或调整顺序"><Textarea rows={7} value={form.text} onChange={e => patch('text', e.target.value)} /></Field>
              <div className="grid gap-3 sm:grid-cols-2">{dimensions.map(d => <Field key={d.key} label={`${d.label}分类`} hint="多个值用逗号分隔"><Input value={form[d.key]} onChange={e => patch(d.key, e.target.value)} /></Field>)}<Field label="标签" hint="多个值用逗号分隔"><Input value={form.tags} onChange={e => patch('tags', e.target.value)} /></Field></div>
              <Field label="备注"><Textarea rows={2} value={form.note} onChange={e => patch('note', e.target.value)} /></Field>
              <Field label="来源"><Input value={form.source} onChange={e => patch('source', e.target.value)} /></Field>
              <details><summary className="cursor-pointer text-ws-dim">模型与 LoRA 适用约束（可选）</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">{([{ key: 'baseModel', label: '适用底模' }, { key: 'lora', label: 'LoRA 标识' }, { key: 'fingerprint', label: 'LoRA 版本或文件指纹' }, { key: 'trigger', label: '触发词' }, { key: 'triggerSource', label: '触发词来源（元数据或人工确认）' }] as const).map(f => <Field key={f.key} label={f.label}><Input value={form[f.key]} onChange={e => patch(f.key, e.target.value)} /></Field>)}</div></details>
            </fieldset>
            <div className="flex flex-wrap gap-2"><Button tone="primary" busy={busy} disabled={locked} onClick={() => void save()}>保存草稿</Button>
              {entry ? <><Button disabled={busy || locked || dirty} onClick={() => void change({ action: entry.state === 'published' ? 'draft' : 'publish', id: entry.id })}>{entry.state === 'published' ? '转为草稿' : '发布当前草稿'}</Button>
              <Button disabled={busy || dirty || entry.archived} onClick={() => void change({ action: 'lock', id: entry.id, locked: !entry.locked })}>{entry.locked ? '解锁' : '锁定'}</Button>
              <Button tone="danger" disabled={busy || entry.locked || dirty} onClick={() => { if (entry.archived || window.confirm(`归档「${entry.name}」？已复制的副本不受影响，登记去向可能已过期。`)) void change({ action: entry.archived ? 'restore' : 'archive', id: entry.id }); }}>{entry.archived ? '恢复词条' : '归档词条'}</Button></> : null}
            </div>
            {warnings.length ? <div role="status" className="grid gap-1 text-ws-warn">{warnings.map(w => <p key={w} className="m-0">{w}</p>)}</div> : null}
            {duplicateIds.length ? <p role="status" className="m-0 text-ws-warn">完全重复：{duplicateIds.map(id => view?.library.entries.find(e => e.id === id)?.name ?? id).join('、')}。已保留独立词条，可自行整理分类；不会自动合并。</p> : null}
            {entry ? <section aria-label="复制与用户登记" className="grid gap-3 border-t border-ws-border pt-4">
              <h3 className="m-0 text-[14px]">复制与用户登记</h3><p className="m-0 text-ws-dim">模块内复制次数：{copies.length}。登记去向不代表真实使用；未登记的粘贴无法追踪。</p>
              {entry.published && entry.state === 'draft' ? <details><summary>查看保留的发布版 r{entry.published.revision}</summary><p className="whitespace-pre-wrap break-words text-ws-dim">{entry.published.text}</p></details> : null}
              <div className="grid gap-3 sm:grid-cols-2"><Field label="复制版本"><Select value={copyVersion} onChange={e => { setCopyVersion(e.target.value as typeof copyVersion); setCopyAck(false); }}><option value="published">发布版（默认）{entry.published ? ` r${entry.published.revision}` : ' · 尚未发布'}</option><option value="draft">显式选择当前已保存草稿 r{entry.revision}</option></Select></Field>
              <Field label="复制格式"><Select value={copyFormat} onChange={e => setCopyFormat(e.target.value as typeof copyFormat)}><option value="text">仅正文</option><option value="snapshot">带来源的独立快照</option></Select></Field></div>
              <Field label="登记去向（用户登记，可选）"><Input value={destination} onChange={e => setDestination(e.target.value)} placeholder="例如：某漫画 / 某脚本" /></Field>
              <p className="m-0 text-ws-warn">{sourceVersion?.constraints.trigger && !sourceVersion.text.includes(sourceVersion.constraints.trigger) ? '已知冲突：正文缺少登记的触发词。' : '未验证：请核对模型、LoRA 与触发词来源；文本匹配不保证出图效果。'}</p>
              <Checkbox label="我已了解警告与未验证提示，仍要复制" checked={copyAck} onChange={e => setCopyAck(e.target.checked)} />
              <Button disabled={busy || dirty || !sourceVersion || entry.archived || !copyAck} onClick={() => void copy()}>复制并登记</Button>
              {staleCopies.length ? <p className="m-0 text-ws-warn">{staleCopies.length} 次复制对应的登记可能已过期；原副本不会更新，请自行核对并重新复制。</p> : null}
              {copies.length ? <details><summary>查看用户登记去向</summary><ul className="break-words">{copies.map(c => <li key={c.id}>{c.destination || '未登记去向'} · r{c.revision} · {new Date(c.at).toLocaleString()}{staleCopies.includes(c) ? ' · 可能已过期' : ''}</li>)}</ul></details> : null}
            </section> : null}
          </div>}
        </section>
      </div>
    </div>
  </PageFrame>;
}
