import { useEffect, useState } from 'react';
import type { LibraryView, PromptCommand, PromptContent, PromptEntry, PromptUsage, PromptVersion } from '@ws/core/prompts/types';

const resolveUsage = (entry: Pick<PromptContent, 'usage' | 'source'>): PromptUsage => {
  if (entry.usage === 'outline' || entry.usage === 'visual' || entry.usage === 'character') return entry.usage;
  if (/^comic:[^:]+:script-plot:/.test(entry.source)) return 'outline';
  return 'visual';
};
import { Button, Checkbox, Field, Input, Select, Tabs, Textarea } from '../primitives';
import { PageFrame } from '../shared/ui/page-frame';
import { PageEmpty, PageError, PageLoading } from '../shared/ui/page-feedback';
import { promptsClient, PromptsApiError, type Backup, type ImportPreview, type RollbackPreview } from './prompts-client';

type Dimension = 'work' | 'character' | 'plot' | 'style';
/** 编辑分区：横向页签，一次只摊开一类，省得在右栏里上下滚 */
type DetailTab = 'basic' | 'text' | 'classify' | 'constraints' | 'copies';
const dimensions: { key: Dimension; label: string }[] = [
  { key: 'work', label: '作品' },
  { key: 'character', label: '角色' },
  { key: 'plot', label: '剧情' },
  { key: 'style', label: '画风' },
];
const split = (s: string) => [...new Set(s.split(/[,，]/).map(s => s.trim()).filter(Boolean))];
const fresh = (): PromptContent => ({ name: '', text: '', polarity: 'positive', usage: 'visual', categories: { work: [], character: [], plot: [], style: [] }, tags: [], note: '', source: '', constraints: {} });
const formFor = (c: PromptContent) => ({ name: c.name, text: c.text, polarity: c.polarity, usage: resolveUsage(c), work: c.categories.work.join(', '), character: c.categories.character.join(', '), plot: c.categories.plot.join(', '), style: (c.categories.style ?? []).join(', '), tags: c.tags.join(', '), note: c.note, source: c.source, baseModel: c.constraints.baseModel ?? '', lora: c.constraints.lora ?? '', trigger: c.constraints.trigger ?? '', triggerSource: c.constraints.triggerSource ?? '', fingerprint: c.constraints.fingerprint ?? '' });
type Form = ReturnType<typeof formFor>;
const usageLabel = (u: PromptUsage) => (u === 'outline' ? '大纲' : u === 'character' ? '角色' : '画面');
const toContent = (f: Form): PromptContent => ({ name: f.name, text: f.text, polarity: f.polarity, usage: f.usage, categories: { work: split(f.work), character: split(f.character), plot: split(f.plot), style: split(f.style) }, tags: split(f.tags), note: f.note, source: f.source, constraints: Object.fromEntries(['baseModel', 'lora', 'trigger', 'triggerSource', 'fingerprint'].filter(k => f[k as keyof Form]).map(k => [k, f[k as keyof Form]])) });

type PolarityFilter = 'all' | 'positive' | 'negative';
type StateFilter = 'all' | 'draft' | 'published';
const LEGACY_KIND: Record<string, string> = { character: '角色', style: '画风', scene: '场景', negative: '负向', positive: '正向', _persona: '人设' };

/**
 * 「来源」从现有数据里推：漫画导入的词条带 `comic:<项目>` 标签，
 * 旧库导入的带 `legacy:<段>`；这比角色/画风那些**一条一个**的分类有用得多
 * （实际数据：9 个项目 7–97 条，旧库 5 段）。
 */
function sourceOf(entry: PromptEntry): { key: string; label: string } {
  const comic = entry.tags.find(t => t.startsWith('comic:'));
  if (comic) return { key: comic, label: comic.slice('comic:'.length) };
  const legacy = entry.tags.find(t => t.startsWith('legacy:'));
  const kind = legacy ? legacy.slice('legacy:'.length) : '';
  return { key: kind ? `legacy:${kind}` : 'other', label: kind ? `旧库 · ${LEGACY_KIND[kind] ?? kind}` : '未标注来源' };
}

/** 值 → 条数，按条数降序（条数在界面上一并显示，免得点进一个只剩一条的筛选项）。 */
function frequency(values: Array<string | null | undefined>): { value: string; count: number }[] {
  const map = new Map<string, number>();
  for (const value of values) {
    if (!value) continue;
    map.set(value, (map.get(value) ?? 0) + 1);
  }
  return [...map.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

export function PromptsPage() {
  const [view, setView] = useState<LibraryView | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  /** 右栏编辑分区；换词条不清空，继续停在同一个分区 */
  const [detailTab, setDetailTab] = useState<DetailTab>('basic');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [duplicateIds, setDuplicateIds] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [tags, setTags] = useState('');
  /** 来源项目（comic:<项目> / legacy:<段>）多选，同组取并集 */
  const [sources, setSources] = useState<string[]>([]);
  const [works, setWorks] = useState<string[]>([]);
  const [polarityFilter, setPolarityFilter] = useState<PolarityFilter>('all');
  const [stateFilter, setStateFilter] = useState<StateFilter>('all');
  const [archived, setArchived] = useState(false);
  const [usageFilter, setUsageFilter] = useState<'all' | PromptUsage>('all');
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
      select(command.action === 'delete' ? next.library.entries.find(e => e.archived === archived) : next.library.entries.find(e => e.id === nextId));
      setNotice(command.action === 'delete' ? '已删除词条，可从备份恢复' : '已保存');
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
  const cat = (e: PromptEntry) => ({ ...e.categories, style: e.categories.style ?? [] });
  /*
   * 筛选只留「真的能缩小范围」的维度。
   *
   * 实际数据里 319 条中：9 个项目导入 7–97 条/个、旧库 5 段；作品只有 2 个值（44/26）；
   * 而角色 11 个值里有 10 个只对应 1 条、画风 8 个值全是 1 条 —— 拿它们当筛选项，
   * 点下去永远只剩一条，等于没筛。这些「一条一个」的值改成下面的索引：点一下直接打开。
   */
  const inScope = (view?.library.entries ?? []).filter(e => e.archived === archived);
  const sourceLabels = new Map<string, string>();
  for (const e of inScope) { const source = sourceOf(e); sourceLabels.set(source.key, source.label); }
  const sourceFacet = frequency(inScope.map(e => sourceOf(e).key)).map(item => ({ ...item, label: sourceLabels.get(item.value) ?? item.value }));
  const workFacet = frequency(inScope.flatMap(e => cat(e).work));
  const usageCount = {
    all: inScope.length,
    visual: inScope.filter(e => resolveUsage(e) === 'visual').length,
    outline: inScope.filter(e => resolveUsage(e) === 'outline').length,
    character: inScope.filter(e => resolveUsage(e) === 'character').length,
  };
  const polarityCount = {
    positive: inScope.filter(e => e.polarity === 'positive').length,
    negative: inScope.filter(e => e.polarity === 'negative').length,
  };
  const stateCount = {
    draft: inScope.filter(e => e.state === 'draft').length,
    published: inScope.filter(e => e.state === 'published').length,
  };
  /** 只有一个词条的分类值：当索引用（点击直接打开），不当筛选项 */
  const indexGroups = dimensions
    .filter(d => d.key !== 'work')
    .map(d => {
      const byValue = new Map<string, PromptEntry[]>();
      for (const e of inScope) for (const value of cat(e)[d.key]) {
        if (value === 'imported') continue;
        byValue.set(value, [...(byValue.get(value) ?? []), e]);
      }
      const single = [...byValue.entries()].filter(([, list]) => list.length === 1).sort((a, b) => a[0].localeCompare(b[0]));
      return { key: d.key, label: d.label, items: single.map(([value, list]) => ({ value, entry: list[0] })) };
    })
    .filter(group => group.items.length);
  const rows = inScope.filter(e =>
    (usageFilter === 'all' || resolveUsage(e) === usageFilter)
    && (polarityFilter === 'all' || e.polarity === polarityFilter)
    && (stateFilter === 'all' || e.state === stateFilter)
    && (!sources.length || sources.includes(sourceOf(e).key))
    && (!works.length || cat(e).work.some(value => works.includes(value)))
    && (!q || `${e.name}\n${e.text}`.toLowerCase().includes(q.toLowerCase()))
    && split(tags).every(tag => e.tags.includes(tag)));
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
  return <PageFrame legacy={false} className="px-4 pt-5 pb-10 sm:px-7">
    <div className="mx-auto flex max-w-[1600px] flex-col gap-4 text-sm">
      <header className="flex flex-wrap items-start justify-end gap-3">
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
      {importOpen ? <section aria-label="旧库导入" className="grid gap-3 border-t border-ws-border pt-4">
        <h2 className="m-0 text-sm">旧库导入</h2>
        <Checkbox label="单独确认：也将 _persona 正负文本作为普通词条导入" checked={persona} onChange={e => { setPersona(e.target.checked); setImportPreview(null); }} />
        <Button disabled={busy} onClick={async () => { try { setImportPreview(await promptsClient.previewImport(persona)); } catch (e) { fail(e); } }}>预览导入数量与冲突</Button>
        {importPreview ? <><p className="m-0" role="status">共 {importPreview.total} 条，来源冲突 {importPreview.conflicts} 条；将新增 {importPreview.total - importPreview.conflicts} 条。</p>
          <div className="max-h-48 overflow-auto"><ul>{importPreview.candidates.map(c => <li key={c.key}>{c.key} · {c.conflict ? '冲突，跳过' : '新增'}{c.duplicates.length ? ' · 正文完全重复，保留独立词条' : ''}</li>)}</ul></div>
          <Button disabled={busy || !view} onClick={() => { if (canLeave()) void change({ action: 'import', includePersona: persona, sourceEtag: importPreview.sourceEtag }); }}>确认导入（不覆盖冲突）</Button></> : null}
      </section> : null}
      {backups ? <section aria-label="备份与回滚" className="grid gap-3 border-t border-ws-border pt-4">
        <h2 className="m-0 text-sm">备份与回滚</h2>
        {backups.length ? <><Field label="选择备份"><Select value={backupName} onChange={async e => { const name = e.target.value; setBackupName(name); setRollback(null); if (name) try { setRollback(await promptsClient.previewBackup(name)); } catch (e) { fail(e); } }}><option value="">请选择</option>{backups.map(b => <option key={b.name} value={b.name}>r{b.revision} · {new Date(b.at).toLocaleString()} · {b.name.slice(-13)}</option>)}</Select></Field>
        {rollback ? <><div role="status">新增：{rollback.added.join('、') || '无'}；移除：{rollback.removed.join('、') || '无'}；变更：{rollback.changed.join('、') || '无'}；复制登记 {rollback.copiesBefore} → {rollback.copiesAfter}</div>
        <details><summary className="cursor-pointer">查看词条字段差异</summary><div className="mt-3 grid gap-3">{rollback.target.entries.filter(e => { const current = view?.library.entries.find(c => c.id === e.id); return !current || JSON.stringify(current) !== JSON.stringify(e); }).map(target => {
          const current = view?.library.entries.find(c => c.id === target.id);
          return <section key={target.id} className="grid min-w-0 gap-2"><h3 className="m-0 text-sm">{target.name}</h3><div className="grid min-w-0 gap-3 sm:grid-cols-2"><div className="min-w-0"><strong>当前内容</strong><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-xs">{current ? JSON.stringify(current, null, 2) : '当前不存在'}</pre></div><div className="min-w-0"><strong>备份内容</strong><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-xs">{JSON.stringify(target, null, 2)}</pre></div></div></section>;
        })}</div></details>
        <Button tone="danger" disabled={busy} onClick={() => { if (canLeave() && window.confirm('将用此备份替换整库，当前库会先自动备份。确定回滚？')) void change({ action: 'rollback', backup: backupName }); }}>确认整库回滚</Button></> : null}</> : <PageEmpty>还没有备份，首次保存时会自动创建。</PageEmpty>}
      </section> : null}
      <div role="search" aria-label="检索提示词" className="grid gap-3 sm:grid-cols-2">
        <Field label="搜索名称或正文"><Input type="search" placeholder="输入记得的一小段文字" value={q} onChange={e => setQ(e.target.value)} /></Field>
        <Field label="标签精确筛选" hint="逗号分隔，多个标签需同时满足"><Input placeholder="例如：人物, 常用" value={tags} onChange={e => setTags(e.target.value)} /></Field>
      </div>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[210px_minmax(230px,0.7fr)_minmax(0,1.3fr)]">
        <aside aria-label="筛选" className="grid content-start gap-4 border-r border-ws-border pr-4">
          <header className="grid gap-0.5">
            <h2 className="m-0 text-sm">筛选</h2>
            <p className="m-0 text-xs text-ws-dim">当前 {rows.length} / {inScope.length} 条</p>
          </header>
          <Button onClick={() => { setUsageFilter('all'); setPolarityFilter('all'); setStateFilter('all'); setSources([]); setWorks([]); setQ(''); setTags(''); }}>清除筛选</Button>

          <fieldset className="m-0 grid min-w-0 gap-1.5 border-0 p-0">
            <legend className="mb-2 font-semibold">用途</legend>
            {([['all', '全部', usageCount.all], ['visual', '画面', usageCount.visual], ['outline', '大纲', usageCount.outline], ['character', '角色', usageCount.character]] as const).map(([value, label, count]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="radio" name="usage-filter" checked={usageFilter === value} onChange={() => setUsageFilter(value)} />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span className="text-xs tabular-nums text-ws-dim">{count}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="m-0 grid min-w-0 gap-1.5 border-0 p-0">
            <legend className="mb-2 font-semibold">极性</legend>
            {([['all', '全部'], ['positive', '正向'], ['negative', '负向']] as const).map(([value, label]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="radio" name="polarity-filter" checked={polarityFilter === value} onChange={() => setPolarityFilter(value)} />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span className="text-xs tabular-nums text-ws-dim">{value === 'all' ? inScope.length : polarityCount[value]}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="m-0 grid min-w-0 gap-1.5 border-0 p-0">
            <legend className="mb-2 font-semibold">状态</legend>
            {([['all', '全部'], ['draft', '草稿'], ['published', '已发布']] as const).map(([value, label]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="radio" name="state-filter" checked={stateFilter === value} onChange={() => setStateFilter(value)} />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span className="text-xs tabular-nums text-ws-dim">{value === 'all' ? inScope.length : stateCount[value]}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="m-0 grid min-w-0 gap-1.5 border-0 p-0">
            <legend className="mb-2 font-semibold">来源项目</legend>
            {sourceFacet.map(item => (
              <label key={item.value} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={sources.includes(item.value)}
                  onChange={e => setSources(list => e.target.checked ? [...list, item.value] : list.filter(value => value !== item.value))}
                />
                <span className="min-w-0 flex-1 truncate" title={item.label}>{item.label}</span>
                <span className="text-xs tabular-nums text-ws-dim">{item.count}</span>
              </label>
            ))}
            {!sourceFacet.length ? <span className="text-ws-dim">还没有来源</span> : null}
          </fieldset>

          {workFacet.length ? <fieldset className="m-0 grid min-w-0 gap-1.5 border-0 p-0">
            <legend className="mb-2 font-semibold">作品</legend>
            {workFacet.map(item => (
              <label key={item.value} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={works.includes(item.value)}
                  onChange={e => setWorks(list => e.target.checked ? [...list, item.value] : list.filter(value => value !== item.value))}
                />
                <span className="min-w-0 flex-1 truncate" title={item.value}>{item.value}</span>
                <span className="text-xs tabular-nums text-ws-dim">{item.count}</span>
              </label>
            ))}
          </fieldset> : null}

          {/*
            单条分类值（角色/画风/剧情各只有一条）不做筛选项：点下去只剩一条，等于没筛。
            这里当索引用：点名字直接打开那条词条。
          */}
          {indexGroups.length ? <details className="text-sm">
            <summary className="cursor-pointer text-ws-dim">索引（点一下打开）</summary>
            <div className="mt-2 grid gap-3">
              {indexGroups.map(group => (
                <div key={group.key} className="grid gap-1">
                  <h3 className="m-0 text-xs font-semibold text-ws-dim">{group.label}</h3>
                  <div className="flex flex-wrap gap-x-2 gap-y-1">
                    {group.items.map(item => (
                      <button key={item.value} type="button" className="text-left text-xs text-ws-brand hover:underline" title={`打开「${item.entry.name}」`} onClick={() => { if (canLeave()) select(item.entry); }}>
                        {item.value}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </details> : null}

          <Checkbox label="查看归档" checked={archived} onChange={e => setArchived(e.target.checked)} />
        </aside>
        <section aria-label="词条列表" className="min-w-0 overflow-hidden border-x border-ws-border">
          <header className="border-b border-ws-border px-3 py-2"><h2 className="m-0 text-sm">{archived ? '已归档' : '词条'} · {rows.length}</h2></header>
          <div className="max-h-[70vh] overflow-auto">{rows.map(e => <button type="button" key={e.id} aria-pressed={selected === e.id} onClick={() => { if (canLeave()) select(e); }} className={`block w-full cursor-pointer rounded-none border-0 border-b border-solid border-ws-border p-3 text-left text-ws-text focus-visible:outline-2 focus-visible:outline-ws-brand ${selected === e.id ? 'bg-ws-raised' : 'bg-transparent hover:bg-ws-raised'}`}>
            <span className="block break-words font-semibold">{e.name}</span><span className="mt-1 block text-xs text-ws-dim">{e.state === 'published' ? '已发布' : '草稿'}{e.published && e.state === 'draft' ? ' · 保留发布版' : ''}{e.locked ? ' · 已锁定' : ''} · {e.polarity === 'positive' ? '正向' : '负向'} · <span className={resolveUsage(e) === 'outline' ? 'text-ws-dim' : ''}>{usageLabel(resolveUsage(e))}</span> · r{e.revision}</span><span className={`mt-2 line-clamp-2 block break-words ${resolveUsage(e) === 'outline' ? 'text-ws-dim' : 'text-ws-dim'}`}>{e.text}</span>
          </button>)}{!rows.length && view ? <div className="p-3"><PageEmpty title="没有匹配的词条">试试清除筛选，或新建一条提示词。</PageEmpty></div> : null}</div>
        </section>
        <section aria-label="词条详情" className="min-w-0 pl-5">
          {!form ? <PageEmpty title="选择或新建词条">从列表点一条词条开始编辑。</PageEmpty> : <div className="grid min-w-0 gap-4">
            <header className="flex flex-wrap items-center justify-between gap-2"><h2 className="m-0 text-sm">{selected ? '编辑词条' : '新建词条'}{dirty ? ' · 未保存' : ''}</h2></header>
            {entry?.locked ? <p className="m-0 text-ws-warn">已锁定，解锁后才能编辑。</p> : null}
            {/*
              编辑区拆成横向页签：原来 8 个字段 + 复制登记竖着排一长条，
              右边常常要滚半天才摸到底部按钮。现在一次只摊开一类，
              保存/发布按钮固定在页签下面，不用滚着找。
            */}
            <Tabs
              label="词条编辑分区"
              value={detailTab}
              onChange={(key) => setDetailTab(key as DetailTab)}
              items={[
                { key: 'basic', label: '基本' },
                { key: 'text', label: '正文' },
                { key: 'classify', label: '分类与标签' },
                { key: 'constraints', label: '约束' },
                { key: 'copies', label: '复制登记', ...(entry ? { count: copies.length } : {}) },
              ]}
            />
            <fieldset disabled={locked || busy} className="m-0 grid min-w-0 gap-4 border-0 p-0">
              <div hidden={detailTab !== 'basic'} className="grid gap-4">
                <Field label="名称"><Input value={form.name} onChange={e => patch('name', e.target.value)} /></Field>
                <Field label="极性"><Select value={form.polarity} onChange={e => patch('polarity', e.target.value as Form['polarity'])}><option value="positive">正向</option><option value="negative">负向</option></Select></Field>
                <Field label="用途" hint="大纲类文本用于剧情与文案，不参与生图随机抽取"><Select value={form.usage} onChange={e => patch('usage', e.target.value as Form['usage'])}><option value="visual">画面</option><option value="outline">大纲</option><option value="character">角色（character）</option></Select></Field>
                {form.usage === 'outline' ? <p className="m-0 text-xs text-ws-dim">这类文本用于剧情与文案，不参与生图。</p> : null}
                {form.usage === 'character' ? <p className="m-0 text-xs text-ws-warn">name 请写成角色 key（如 hanami_saki），角色模块会直接读它。</p> : null}
                <Field label="来源"><Input value={form.source} onChange={e => patch('source', e.target.value)} /></Field>
                <Field label="备注"><Textarea rows={2} value={form.note} onChange={e => patch('note', e.target.value)} /></Field>
              </div>
              <div hidden={detailTab !== 'text'} className="grid gap-4">
                <Field label="正文" hint="按原文保存与复制，不自动改写或调整顺序">
                  <Textarea
                    rows={16}
                    className="min-h-[46vh] leading-relaxed"
                    value={form.text}
                    onChange={e => patch('text', e.target.value)}
                  />
                </Field>
              </div>
              <div hidden={detailTab !== 'classify'} className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">{dimensions.map(d => <Field key={d.key} label={`${d.label}分类`} hint="多个值用逗号分隔"><Input value={form[d.key]} onChange={e => patch(d.key, e.target.value)} /></Field>)}<Field label="标签" hint="多个值用逗号分隔"><Input value={form.tags} onChange={e => patch('tags', e.target.value)} /></Field></div>
              </div>
              <div hidden={detailTab !== 'constraints'} className="grid gap-3">
                <p className="m-0 text-xs text-ws-dim">可选：限制这条词条能用在哪些底模 / LoRA 上；留空表示不限制。</p>
                <div className="grid gap-3 sm:grid-cols-2">{([{ key: 'baseModel', label: '适用底模' }, { key: 'lora', label: 'LoRA 标识' }, { key: 'fingerprint', label: 'LoRA 版本或文件指纹' }, { key: 'trigger', label: '触发词' }, { key: 'triggerSource', label: '触发词来源（元数据或人工确认）' }] as const).map(f => <Field key={f.key} label={f.label}><Input value={form[f.key]} onChange={e => patch(f.key, e.target.value)} /></Field>)}</div>
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2"><Button tone="primary" busy={busy} disabled={locked} onClick={() => void save()}>保存草稿</Button>
              {entry ? <><Button disabled={busy || locked || dirty} onClick={() => void change({ action: entry.state === 'published' ? 'draft' : 'publish', id: entry.id })}>{entry.state === 'published' ? '转为草稿' : '发布当前草稿'}</Button>
              <Button disabled={busy || dirty || entry.archived} onClick={() => void change({ action: 'lock', id: entry.id, locked: !entry.locked })}>{entry.locked ? '解锁' : '锁定'}</Button>
              <Button tone="danger" disabled={busy || entry.locked || dirty} onClick={() => { if (entry.archived || window.confirm(`归档「${entry.name}」？已复制的副本不受影响，登记去向可能已过期。`)) void change({ action: entry.archived ? 'restore' : 'archive', id: entry.id }); }}>{entry.archived ? '恢复词条' : '归档词条'}</Button>
              <Button tone="danger" disabled={busy || entry.locked || dirty} onClick={() => {
                if (window.confirm(`删除「${entry.name}」及其 ${copies.length} 条复制登记？已复制到项目中的内容会保留。删除前将自动备份词库。`))
                  void change({ action: 'delete', id: entry.id });
              }}>删除词条</Button></> : null}
            </div>
            {warnings.length ? <div role="status" className="grid gap-1 text-ws-warn">{warnings.map(w => <p key={w} className="m-0">{w}</p>)}</div> : null}
            {duplicateIds.length ? <p role="status" className="m-0 text-ws-warn">完全重复：{duplicateIds.map(id => view?.library.entries.find(e => e.id === id)?.name ?? id).join('、')}。已保留独立词条，可自行整理分类；不会自动合并。</p> : null}
            {detailTab === 'copies' ? (entry ? <section aria-label="复制与用户登记" className="grid gap-3">
              <h3 className="m-0 text-sm">复制与用户登记 · {copies.length} 次</h3>
              {entry.published && entry.state === 'draft' ? <details><summary>查看保留的发布版 r{entry.published.revision}</summary><p className="whitespace-pre-wrap break-words text-ws-dim">{entry.published.text}</p></details> : null}
              <div className="grid gap-3 sm:grid-cols-2"><Field label="复制版本"><Select value={copyVersion} onChange={e => { setCopyVersion(e.target.value as typeof copyVersion); setCopyAck(false); }}><option value="published">发布版（默认）{entry.published ? ` r${entry.published.revision}` : ' · 尚未发布'}</option><option value="draft">显式选择当前已保存草稿 r{entry.revision}</option></Select></Field>
              <Field label="复制格式"><Select value={copyFormat} onChange={e => setCopyFormat(e.target.value as typeof copyFormat)}><option value="text">仅正文</option><option value="snapshot">带来源的独立快照</option></Select></Field></div>
              <Field label="登记去向（用户登记，可选）"><Input value={destination} onChange={e => setDestination(e.target.value)} placeholder="例如：某漫画 / 某脚本" /></Field>
              <p className="m-0 text-ws-warn">{sourceVersion?.constraints.trigger && !sourceVersion.text.includes(sourceVersion.constraints.trigger) ? '已知冲突：正文缺少登记的触发词。' : '未验证：请核对模型、LoRA 与触发词来源；文本匹配不保证出图效果。'}</p>
              <Checkbox label="我已了解警告与未验证提示，仍要复制" checked={copyAck} onChange={e => setCopyAck(e.target.checked)} />
              <Button disabled={busy || dirty || !sourceVersion || entry.archived || !copyAck} onClick={() => void copy()}>复制并登记</Button>
              {staleCopies.length ? <p className="m-0 text-ws-warn">{staleCopies.length} 次复制对应的登记可能已过期；原副本不会更新，请自行核对并重新复制。</p> : null}
              {copies.length ? <details><summary>查看用户登记去向</summary><ul className="break-words">{copies.map(c => <li key={c.id}>{c.destination || '未登记去向'} · r{c.revision} · {new Date(c.at).toLocaleString()}{staleCopies.includes(c) ? ' · 可能已过期' : ''}</li>)}</ul></details> : null}
            </section> : <PageEmpty title="保存后才能复制登记">先保存这条词条，再在这里复制并登记去向。</PageEmpty>) : null}
          </div>}
        </section>
      </div>
    </div>
  </PageFrame>;
}
