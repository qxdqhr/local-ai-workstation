import { useCallback, useRef, useState } from 'react';
import { bgmClient, EMPTY_BGM, isBgm, type BgmConfig, type BgmFile } from '../shared/api/bgm-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { useEditorDraft } from '../shared/drafts/use-editor-draft';
import { errorMessage } from '../shared/api/request';
import { Button, Checkbox, Field, Input, Select } from '../primitives';
import { PageError, PageLoading } from '../shared/ui/page-feedback';

export function DubBgm({ project, disabled }: { project: string; disabled: boolean }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [list, config] = await Promise.all([bgmClient.list(project, signal), bgmClient.config(project, signal)]);
    return { files: list.files ?? [], config: { ...EMPTY_BGM, ...config.bgm } };
  }, [project]);
  const resource = useDomainResource(load, 'dub', project);
  return <div className="grid gap-2 border-t border-ws-border pt-2">
    <strong>背景音乐</strong>
    {resource.error ? <PageError>{resource.error}</PageError> : null}
    {resource.data ? <BgmEditor project={project} initial={resource.data.config} files={resource.data.files} disabled={disabled} /> : <PageLoading>读取曲目…</PageLoading>}
  </div>;
}
function BgmEditor({ project, initial, files, disabled }: { project: string; initial: BgmConfig; files: BgmFile[]; disabled: boolean }) {
  const draft = useEditorDraft('dub-bgm', project, initial, isBgm);
  const bgm = draft.value;
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const patch = (next: Partial<BgmConfig>) => { draft.setValue(current => ({ ...current, ...next })); setNotice(''); };
  async function save() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError('');
    const submitted = bgm;
    try { await bgmClient.save(project, submitted); draft.accepted(submitted); setNotice('背景音乐已保存'); }
    catch (problem) { setError(errorMessage(problem)); }
    finally { lock.current = false; setBusy(false); }
  }
  async function upload(selected: FileList | null) {
    if (!selected?.length || lock.current) return;
    const uploads = Array.from(selected);
    lock.current = true; setBusy(true); setError('');
    try { for (const file of uploads) await bgmClient.upload(project, file); patch({ file: uploads[0].name, mode: 'file' }); }
    catch (problem) { setError(errorMessage(problem)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0" disabled={disabled || busy}>
    {draft.recovered ? <PageLoading>已恢复背景音乐草稿。</PageLoading> : null}
    {draft.conflict ? <PageError>背景音乐或草稿在另一窗口发生变化，已暂停自动写入。</PageError> : null}
    <Checkbox label="启用背景音乐" checked={bgm.mode === 'file'} onChange={event => patch({ mode: event.target.checked ? 'file' : 'none' })} />
    <Field label="曲目"><Select aria-label="背景音乐曲目" value={bgm.file} onChange={event => patch({ file: event.target.value })}>
      <option value="">— 选一首 —</option>{files.map(file => <option key={file.name} value={file.name}>{file.name}</option>)}
    </Select></Field>
    <Field label={`音量 ${Math.round(bgm.volume * 100)}%`}><input aria-label="背景音乐音量" className="w-full accent-[var(--color-ws-brand)]" type="range" min={0} max={1} step={0.05} value={bgm.volume} onChange={event => patch({ volume: Number(event.target.value) })} /></Field>
    <Checkbox label="有人声时压低音乐" checked={bgm.duck} onChange={event => patch({ duck: event.target.checked })} />
    <Checkbox label="循环播放" checked={bgm.loop} onChange={event => patch({ loop: event.target.checked })} />
    <Field label="导入音乐"><Input aria-label="导入背景音乐" type="file" multiple accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg,.aac" onChange={event => { void upload(event.target.files); event.target.value = ''; }} /></Field>
    <div className="flex flex-wrap gap-2"><Button onClick={() => void save()} disabled={!draft.dirty}>保存背景音乐</Button><Button onClick={() => void bgmClient.reveal(project).catch(problem => setError(errorMessage(problem)))}>打开文件夹</Button></div>
    {error ? <PageError>{error}</PageError> : null}{notice ? <PageLoading>{notice}</PageLoading> : null}
  </fieldset>;
}
