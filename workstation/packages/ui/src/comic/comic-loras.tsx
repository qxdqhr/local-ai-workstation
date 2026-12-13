"use client";
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { loraCatalogClient as client, type LoraCatalogItem as Item } from '../shared/api/lora-catalog-client';
import { errorMessage } from '../shared/api/request';
import { lt as t } from '../shared/lora-locale';
import { LoraImport } from './lora-import';
import { api } from '../api';
import { ImageLightbox, type LightboxImage } from '../image-lightbox';
import { Button, Input, Select, Textarea, Tabs, cx } from '../primitives';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
const kinds = ['style', 'character', 'action', 'scene', 'clothing', 'quality', 'slider', 'other'];
const defaults = { query: '', status: 'all', kind: 'all', compatibility: 'all', sort: 'name', direction: 'asc', view: 'grid' };
function remembered() { try { return { ...defaults, ...JSON.parse(localStorage.getItem('ws:loras:filters:v1') || '{}') }; } catch { return defaults; } }
function compatible(item: Item, current: string) { return item.baseModels.includes('*') || (!!current && item.baseModels.includes(current)); }
function previewUrl(item: Item) { return item.previewUrl ? item.previewUrl.startsWith('data:') ? item.previewUrl : api(item.previewUrl) : api(`/loras/preview/${encodeURIComponent(item.name)}?v=${encodeURIComponent(item.updatedAt || '')}`); }
function canImport(url?: string) { return !!url && /^(?:https?:\/\/)?(?:[\w-]+\.)*civitai\.(?:com|red)(?:\/|$)/i.test(url); }

/** Native modal supplies focus trapping, Escape, and focus restoration. */
function Modal({ title, close, drawer = false, open = true, children }: { open?: boolean; title: string; close: () => void; drawer?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current!; if (!open) return; const previous = document.activeElement as HTMLElement | null; dialog.showModal(); return () => { dialog.close(); previous?.focus(); }; }, [open]);
  return <dialog ref={ref} aria-label={title} onKeyDown={event => {
    if (event.key !== 'Tab') return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex="0"]')].filter(el => !el.hasAttribute('disabled') && el.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }} onCancel={event => { event.preventDefault(); close(); }} className={cx('box-border max-h-[100dvh] max-w-full overflow-y-auto border border-ws-border bg-ws-surface p-4 text-ws-text backdrop:bg-ws-bg/70', drawer ? 'ws-lora-drawer fixed inset-y-0 left-auto right-0 m-0 h-[100dvh] w-full sm:w-[420px]' : 'w-[480px]')}>
    <header className="mb-4 flex items-center justify-between gap-2"><h2 className="m-0 text-base">{title}</h2><Button onClick={close}>{t('close')}</Button></header>{children}
  </dialog>;
}
function Thumbnail({ item, compact, open }: { item: Item; compact: boolean; open: (image: LightboxImage) => void }) {
  const [failed, setFailed] = useState(false); const url = previewUrl(item);
  useEffect(() => setFailed(false), [url, item.preview]);
  return <div className={cx('flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-ws-bg text-center text-xs text-ws-dim', compact ? 'h-20 w-20' : 'h-44 w-full')}>
    {item.preview && !failed ? <button type="button" className="h-full w-full cursor-zoom-in border-0 bg-transparent p-0" aria-label={`${t('preview')}: ${item.label || item.name}`} onClick={() => open({ src: url, alt: item.label || item.name })}><img src={url} alt={item.label || item.name} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" /></button> : <span className="p-2">{t('placeholder')}</span>}
  </div>;
}
function Editor({ item, items, close, upsert, remove, requested, importing, setImporting, open = true, knownBases }: { knownBases: string[]; open?: boolean; item: Item | null; items: Item[]; close: () => void; upsert: (item: Item) => void; remove: (item: Item, purge: boolean) => void; requested: { url: string; version: number } | null; importing: boolean; setImporting: (value: boolean) => void }) {
  const [draft, setDraft] = useState({ name: item?.name || '', label: item?.label || '', kind: item?.kind || 'other', trigger: item?.trigger || '', baseModels: item?.baseModels || ['*'], model: String(item?.strengthHint?.model ?? 1), clip: String(item?.strengthHint?.clip ?? 1), note: item?.note || '', downloadUrl: item?.downloadUrl || '' });
  const [tab, setTab] = useState(requested ? 'civitai' : 'local');
  const [savedName, setSavedName] = useState(item?.name ?? null);
  useEffect(() => { if (requested) setTab('civitai'); }, [requested]);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [candidates, setCandidates] = useState<string[] | null>(null);
  const [file, setFile] = useState<File | null>(null); const [removePreview, setRemovePreview] = useState(false);
  const bases = [...new Set(['*', ...knownBases, ...items.flatMap(entry => entry.baseModels), ...draft.baseModels])];
  async function action(work: () => Promise<void>) { if (busy) return; setBusy(true); setError(''); try { await work(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } }
  async function save() {
    await action(async () => {
      const body = { name: draft.name, label: draft.label, kind: draft.kind, trigger: draft.trigger, baseModels: draft.baseModels, strengthHint: { model: Number(draft.model), clip: Number(draft.clip) }, note: draft.note, downloadUrl: draft.downloadUrl };
      let saved = await client.save(savedName, body); setSavedName(saved.name); upsert(saved);
      // Preserve the saved entry if a subsequent preview upload fails; retry edits it.
      if (file || removePreview) { saved = await client.preview(saved.name, file); upsert(saved); }
      close();
      if (!item) { setSavedName(null); setDraft({ name: '', label: '', kind: 'other', trigger: '', baseModels: ['*'], model: '1', clip: '1', note: '', downloadUrl: '' }); setFile(null); setRemovePreview(false); }
    });
  }
  return <Modal title={t(item ? 'edit' : 'create')} close={close} drawer open={open}>
    {!item ? <Tabs label={t('create')} items={[{ key: 'local', label: t('localTab') }, { key: 'civitai', label: t('civitai') }]} value={tab} onChange={setTab} /> : null}
    {error ? <PageError>{error}</PageError> : null}
    {!item ? <div hidden={tab !== 'civitai'}><LoraImport requested={requested} onBusyChange={setImporting} /></div> : null}
    {item || tab === 'local' ? <>
      {!item ? <div className="my-3 grid gap-2"><Button disabled={busy} onClick={() => void action(async () => setCandidates(await client.scan()))}>{t('scan')}</Button>
        {candidates !== null ? <><ul className="max-h-40 overflow-auto break-all">{candidates.map(name => <li key={name}>{name}</li>)}</ul><Button disabled={busy || !candidates.length} onClick={() => void action(async () => { const added = await client.importLocal(candidates); added.forEach(upsert); setCandidates([]); })}>{t('register')} ({candidates.length})</Button></> : null}</div> : null}
      <form className="mt-3 grid min-w-0 gap-3" onSubmit={event => { event.preventDefault(); void save(); }}>
        <label className="grid gap-1">{t('name')}<Input aria-label={t('name')} required readOnly={!!savedName} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} />{!item ? <small className="text-ws-dim">{t('fileHint')}</small> : null}</label>
        <label className="grid gap-1">{t('label')}<Input value={draft.label} onChange={event => setDraft({ ...draft, label: event.target.value })} /></label>
        <label className="grid gap-1">{t('kind')}<Select aria-label={t('kind')} value={draft.kind} onChange={event => setDraft({ ...draft, kind: event.target.value })}>{kinds.map(kind => <option key={kind} value={kind}>{t(kind)}</option>)}</Select></label>
        <label className="grid gap-1">{t('trigger')}<Input value={draft.trigger} onChange={event => setDraft({ ...draft, trigger: event.target.value })} /></label>
        <fieldset className="min-w-0 rounded-lg border border-ws-border"><legend>{t('baseModels')}</legend><div className="flex flex-wrap gap-3">{bases.map(base => <label key={base} className="inline-flex items-center gap-1 break-all"><input type="checkbox" checked={draft.baseModels.includes(base)} onChange={event => setDraft({ ...draft, baseModels: event.target.checked ? [...draft.baseModels, base] : draft.baseModels.filter(v => v !== base) })} />{base}</label>)}</div></fieldset>
        <fieldset className="grid min-w-0 grid-cols-2 gap-2 rounded-lg border border-ws-border"><legend>{t('strength')}</legend><Input aria-label="model" type="number" step="any" required value={draft.model} onChange={event => setDraft({ ...draft, model: event.target.value })} /><Input aria-label="clip" type="number" step="any" required value={draft.clip} onChange={event => setDraft({ ...draft, clip: event.target.value })} /></fieldset>
        <label className="grid gap-1">{t('note')}<Textarea rows={3} value={draft.note} onChange={event => setDraft({ ...draft, note: event.target.value })} /></label>
        <label className="grid gap-1">{t('downloadUrl')}<Input type="url" value={draft.downloadUrl} onChange={event => setDraft({ ...draft, downloadUrl: event.target.value })} /></label>
        <fieldset className="grid min-w-0 gap-2 rounded-lg border border-ws-border"><legend>{t('preview')}</legend>
          {item?.preview && !removePreview && !file ? <img src={previewUrl(item)} alt={t('preview')} className="h-32 max-w-full object-contain" /> : null}
          <label className="grid min-w-0 gap-1">{t('upload')}<Input className="min-w-0" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" onChange={event => { setFile(event.target.files?.[0] ?? null); setRemovePreview(false); }} /></label>
          <Button onClick={() => { setFile(null); setRemovePreview(true); }} disabled={!item?.preview && !file}>{t('removePreview')}</Button>
        </fieldset>
        <footer className="sticky bottom-0 grid gap-2 border-t border-ws-border bg-ws-surface py-3"><Button type="submit" tone="primary" disabled={busy || importing}>{t('save')}</Button>{item ? <><Button tone="danger" disabled={busy} onClick={() => remove(item, false)}>{t('remove')}</Button><Button tone="danger" disabled={busy || !item.present} onClick={() => remove(item, true)}>{t('purge')}</Button></> : null}</footer>
      </form>
    </> : null}
  </Modal>;
}
export default function ComicLoras({ current, baseModels = [] }: { current: string; baseModels?: string[] }) {
  const resource = useDomainResource(client.list, 'models');
  const [items, setItems] = useState<Item[]>([]); const [filters, setFilters] = useState(remembered);
  const [selection, setSelection] = useState<string[]>([]); const [batchKind, setBatchKind] = useState('other');
  const [editor, setEditor] = useState<Item | null | undefined>(undefined);
  const [confirmation, setConfirmation] = useState<{ items: Item[]; purge: boolean } | null>(null);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [page, setPage] = useState(0);
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);
  const [requested, setRequested] = useState<{ url: string; version: number } | null>(null); const [importing, setImporting] = useState(false);
  useEffect(() => { if (resource.data) setItems(resource.data); }, [resource.data]);
  useEffect(() => { try { localStorage.setItem('ws:loras:filters:v1', JSON.stringify(filters)); } catch {} setPage(0); }, [filters]);
  const update = (key: keyof typeof defaults, value: string) => setFilters({ ...filters, [key]: value });
  function upsert(item: Item) { setItems(previous => [...previous.filter(entry => entry.name !== item.name), item]); }
  async function changeKind(item: Item, kind: string) {
    await action(async () => {
      upsert(await client.save(item.name, { kind }));
    });
  }
  async function action(work: () => Promise<void>) { if (busy) return; setBusy(true); setError(''); try { await work(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } }
  function create() { setRequested(null); setEditor(null); }
  function download(item: Item) { setRequested({ url: item.downloadUrl!, version: Date.now() }); setEditor(null); }
  const search = filters.query.trim().toLocaleLowerCase();
  const filtered = items.filter(item => (filters.kind === 'all' || (item.kind || 'other') === filters.kind)
    && (filters.status !== 'local' || item.present) && (filters.status !== 'missing' || !item.present) && (filters.status !== 'noPreview' || !item.preview)
    && (filters.compatibility === 'all' || (!!current && compatible(item, current) === (filters.compatibility === 'compatible')))
    && (!search || [item.name, item.label, item.trigger, ...item.baseModels].join(' ').toLocaleLowerCase().includes(search))
  ).sort((a, b) => {
    const order = filters.sort === 'downloads' ? (a.downloads || 0) - (b.downloads || 0) : filters.sort === 'updatedAt' ? (a.updatedAt || '').localeCompare(b.updatedAt || '') : filters.sort === 'kind' ? (a.kind || 'other').localeCompare(b.kind || 'other') : (a.label || a.name).localeCompare(b.label || b.name);
    return (filters.direction === 'desc' ? -order : order) || a.name.localeCompare(b.name);
  });
  const pages = Math.max(1, Math.ceil(filtered.length / 24)); const currentPage = Math.min(page, pages - 1); const visible = filtered.slice(currentPage * 24, (currentPage + 1) * 24);
  const selected = items.filter(item => selection.includes(item.name));
  function toggle(name: string) { setSelection(previous => previous.includes(name) ? previous.filter(v => v !== name) : [...previous, name]); }
  function exportJson() { const url = URL.createObjectURL(new Blob([JSON.stringify(selected, null, 2)], { type: 'application/json' })); const link = document.createElement('a'); link.href = url; link.download = 'loras.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return <section>
    <h2 className="m-0 mb-3 text-base font-semibold">LoRA</h2>
    <div className="mb-3 grid min-w-0 gap-2">
      <div className="flex min-w-0 gap-2"><Input className="min-w-0 flex-1" aria-label={t('search')} placeholder={t('search')} value={filters.query} onChange={event => update('query', event.target.value)} /><Button className="shrink-0 px-2" tone="primary" onClick={create}>{t('create')}</Button><Button className="shrink-0 px-2" onClick={() => setSelection(visible.map(item => item.name))}>{t('batch')}</Button><Button className="shrink-0 px-2" onClick={resource.refresh}>{t('refresh')}</Button></div>
      <div className="flex min-w-0 gap-2 overflow-x-auto pb-1 xl:grid xl:grid-cols-6">
        <Select className="min-w-28 flex-1 shrink-0 xl:min-w-0" aria-label={t('sort')} value={filters.sort} onChange={event => update('sort', event.target.value)}>{['name','kind','downloads','updatedAt'].map(key => <option key={key} value={key}>{t(key)}</option>)}</Select>
        <Select className="min-w-28 flex-1 shrink-0 xl:min-w-0" aria-label={t('sort') + ' ' + t('asc')} value={filters.direction} onChange={event => update('direction', event.target.value)}>{['asc','desc'].map(key => <option key={key} value={key}>{t(key)}</option>)}</Select>
        <Select className="min-w-28 flex-1 shrink-0 xl:min-w-0" aria-label={t('kind')} value={filters.kind} onChange={event => update('kind', event.target.value)}>{['all',...kinds].map(key => <option key={key} value={key}>{t(key)}</option>)}</Select>
        <Select className="min-w-28 flex-1 shrink-0 xl:min-w-0" aria-label={t('status')} value={filters.status} onChange={event => update('status', event.target.value)}>{['all','local','missing','noPreview'].map(key => <option key={key} value={key}>{t(key)}</option>)}</Select>
        <Select className="min-w-28 flex-1 shrink-0 xl:min-w-0" aria-label={t('compatibility')} value={filters.compatibility} onChange={event => update('compatibility', event.target.value)}>{['all','compatible','incompatible'].map(key => <option key={key} value={key} disabled={key !== 'all' && !current}>{t(key)}</option>)}</Select>
        <Select className="min-w-28 flex-1 shrink-0 xl:min-w-0" aria-label={t('grid') + ' / ' + t('list')} value={filters.view} onChange={event => update('view', event.target.value)}>{['grid','list'].map(key => <option key={key} value={key}>{t(key)}</option>)}</Select>
      </div>
    </div>
    <p className="text-ws-dim">{t('total')} {items.length} · {t('onDevice')} {items.filter(item => item.present).length} · {t('compatible')} {current ? items.filter(item => compatible(item, current)).length : '—'} · {t('noPreview')} {items.filter(item => !item.preview).length}</p>
    {error || resource.error ? <PageError>{error || resource.error}</PageError> : null}
    {!resource.data && !resource.error ? <PageLoading>{t('loading')}</PageLoading> : null}
    {resource.data && !items.length ? <div className="grid justify-items-start gap-3 py-5"><p>{t('empty')}</p><Button tone="primary" onClick={create}>{t('create')}</Button></div> : null}
    {items.length && !filtered.length ? <p>{t('noMatches')}</p> : null}
    <div className={cx('grid min-w-0 gap-3', filters.view === 'grid' && 'sm:grid-cols-2 xl:grid-cols-3')}>
      {visible.map(item => <article key={item.name} className={cx('relative min-w-0 border-b border-ws-border py-3', filters.view === 'list' && 'flex flex-wrap items-start gap-3')}>
        <label className="mb-2 flex items-center gap-2 text-xs text-ws-dim"><input type="checkbox" aria-label={item.label || item.name} checked={selection.includes(item.name)} onChange={() => toggle(item.name)} /></label>
        <Thumbnail item={item} compact={filters.view === 'list'} open={setLightbox} />
        <div className="min-w-0 flex-1"><h3 className="mb-1 mt-2 break-words font-semibold">{item.label || item.name}</h3><code className="block truncate text-xs text-ws-dim" title={item.name}>{item.name}</code>
          <p className="my-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ws-dim"><span>{t(item.present ? 'local' : 'missing')}</span><span>{t(!current ? 'unknown' : compatible(item, current) ? 'compatible' : 'incompatible')}</span><Select className="w-auto min-w-24 text-xs" aria-label={`${t('kind')}: ${item.label || item.name}`} value={item.kind || 'other'} disabled={busy} onChange={event => void changeKind(item, event.target.value)}>{kinds.map(kind => <option key={kind} value={kind}>{t(kind)}</option>)}</Select>{item.kindPending ? <span className="text-ws-warn">待确认</span> : null}</p>
          <p className="my-1 break-words text-xs text-ws-dim">{item.baseModels.join(' · ') || t('none')}</p>
          <details className="my-2 break-words text-xs text-ws-dim"><summary className="cursor-pointer">{t('details')}</summary><p>{t('trigger')}: {item.trigger || t('none')}</p>{item.strengthHint ? <p>{t('strength')}: {item.strengthHint.model} / {item.strengthHint.clip}</p> : null}<p className="whitespace-pre-wrap">{item.note}</p><p>{t('usedBy')}: {item.usedBy.join(', ') || t('none')}</p><p>{t('downloads')}: {item.downloads || 0}</p>{item.downloadNote ? <p>{item.downloadNote}</p> : null}{item.downloadUrl ? <a href={item.downloadUrl} target="_blank" rel="noreferrer" className="text-ws-brand">{t('source')}</a> : null}</details>
          <div className="flex flex-wrap gap-2"><Button onClick={() => setEditor(item)}>{t('edit')}</Button><Button tone="danger" onClick={() => setConfirmation({ items: [item], purge: false })}>{t('remove')}</Button>{item.present && <Button tone="danger" disabled={busy || importing} onClick={() => setConfirmation({ items: [item], purge: true })}>{t('purge')}</Button>}{!item.present && canImport(item.downloadUrl) ? <Button disabled={importing} onClick={() => download(item)}>{t('download')}</Button> : null}</div>
        </div>
      </article>)}
    </div>
    {filtered.length > 24 ? <nav aria-label={t('page')} className="mt-3 flex items-center gap-2"><Button disabled={!currentPage} onClick={() => setPage(currentPage - 1)}>{t('previous')}</Button><span>{currentPage + 1} / {pages}</span><Button disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}>{t('next')}</Button></nav> : null}
    {selected.length ? <div className="sticky bottom-2 z-10 mt-3 flex flex-wrap items-center gap-2 border-t border-ws-border bg-ws-surface pt-3"><span>{t('selected')} {selected.length}</span><Select className="w-auto max-w-full" aria-label={t('batchKind')} value={batchKind} onChange={event => setBatchKind(event.target.value)}>{kinds.map(kind => <option key={kind} value={kind}>{t(kind)}</option>)}</Select><Button disabled={busy} onClick={() => void action(async () => { for (const item of selected) upsert(await client.save(item.name, { kind: batchKind })); })}>{t('batchKind')}</Button><Button tone="danger" disabled={busy} onClick={() => setConfirmation({ items: selected, purge: false })}>{t('batchRemove')}</Button>
      <Button tone="danger" disabled={busy || importing || !selected.some(item => item.present)}
        onClick={() => setConfirmation({ items: selected.filter(item => item.present), purge: true })}>批量删除本地文件</Button><Button onClick={exportJson}>{t('export')}</Button><Button onClick={() => setSelection([])}>{t('clear')}</Button></div> : null}
    <Editor knownBases={[current, ...baseModels].filter(Boolean)} item={null} open={editor === null} items={items} close={() => setEditor(undefined)} upsert={upsert} remove={(item, purge) => setConfirmation({ items: [item], purge })} requested={requested} importing={importing} setImporting={setImporting} />
    {editor ? <Editor knownBases={[current, ...baseModels].filter(Boolean)} key={editor.name} item={editor} items={items} close={() => setEditor(undefined)} upsert={upsert} remove={(item, purge) => setConfirmation({ items: [item], purge })} requested={null} importing={importing} setImporting={setImporting} /> : null}
    {confirmation ? <Modal title={t('confirm')} close={() => { if (!busy) setConfirmation(null); }}><p>{t(confirmation.purge ? 'confirmPurge' : 'confirmRemove')}</p><ul className="max-h-60 overflow-auto break-all">{confirmation.items.map(item => <li key={item.name}>{item.name} ({item.sizeBytes ?? 0} bytes)
        {!!item.usedBy?.length && <p className="text-amber-600">仍被引用，删除后可能无法复现：{item.usedBy.join('、')}</p>}</li>)}</ul><div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => setConfirmation(null)}>{t('cancel')}</Button><Button tone="danger" disabled={busy} onClick={() => void action(async () => { for (const item of confirmation.items) { await client.remove(item.name, confirmation.purge);
        setConfirmation(prev => prev && ({ ...prev, items: prev.items.filter(v => v.name !== item.name) })); setItems(previous => previous.filter(v => v.name !== item.name)); setSelection(previous => previous.filter(v => v !== item.name)); } setConfirmation(null); setEditor(undefined); })}>{t(confirmation.purge ? 'purge' : 'remove')}</Button></div>{error ? <PageError>{error}</PageError> : null}</Modal> : null}
    {lightbox ? <ImageLightbox image={lightbox} onClose={() => setLightbox(null)} /> : null}
  </section>;
}
