import { useRef, useState } from 'react';
import type { ComicSpec, ComicCharacter } from '@ws/core/comic';
import type { LibraryView, PromptVersion } from '@ws/core/prompts/types';
import { CharacterPickerDialog } from '../characters/character-picker';
import { mergePersonaSegments } from '../characters/persona-merge';
import { Button, Dialog, Input, Select, Textarea } from '../primitives';
import { Link } from '../shell';
import { promptsClient } from '../prompts/prompts-client';

export function ComicCharacters({ spec, defaultPositive, defaultLoras, projectCharacters, characterPositive, onChange }: {
  spec: ComicSpec; defaultPositive: string; defaultLoras?: ComicSpec['loras']; projectCharacters?: { revision: number; characters: ComicCharacter[] } | null; characterPositive?: string; onChange: (spec: ComicSpec) => void;
}) {
  const [migrating, setMigrating] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [personaPickerOpen, setPersonaPickerOpen] = useState(false);
  const [view, setView] = useState<LibraryView | null>(null);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const latest = useRef(spec); latest.current = spec;
  const characters = spec.characters ?? [];
  const isCast = spec.characterMode === 'cast-v1';
  const legacyModels = spec.loraPolicy !== 'group-only' && (characters.some(c => c.loras?.some(l => l.enabled !== false)) || spec.panels.some(p => p.lora_scale != null && p.lora_scale !== 1));
  const importedPrompt = spec.persona?.trim() || defaultPositive.trim() || characterPositive || '';
  const patch = (id: string, next: Partial<ComicCharacter>) => onChange({ ...spec, characters: characters.map(c => c.id === id ? { ...c, ...next } : c) });
  const choices: { key: string; id: string; version: 'published' | 'draft'; snapshot: PromptVersion }[] = (view?.library.entries ?? []).filter(e => !e.archived && e.polarity === 'positive').flatMap(e => [
    ...(e.published ? [{ key: e.id + ':published', id: e.id, version: 'published' as const, snapshot: e.published }] : []),
    ...(!e.published || e.revision !== e.published.revision ? [{ key: e.id + ':draft', id: e.id, version: 'draft' as const, snapshot: e }] : []),
  ]);
  const choice = choices.find(c => c.key === selected);
  async function openLibrary() {
    setLibraryOpen(true); setBusy(true); setError(''); setSelected('');
    try { setView(await promptsClient.list()); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  async function saveToLibrary(c: ComicCharacter) {
    setBusy(true); setError(''); setNotice('');
    try {
      const current = await promptsClient.list();
      if (current.library.entries.some(e => !e.archived && e.name === c.name && e.text === c.positive && e.polarity === 'positive')) { setNotice('提示词库已有相同词条。'); return; }
      const next = await promptsClient.change(current, { action: 'create', content: { name: c.name, text: c.positive, polarity: 'positive', categories: { work: [], character: [c.name], plot: [], style: [] }, tags: ['漫画角色'], note: '', source: '漫画角色/' + c.id, constraints: {} } });
      setView(next); setNotice('已存入提示词库，可在其他项目复用。');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  async function importPrompt() {
    if (!view || !choice) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const next = await promptsClient.change(view, { action: 'copy', id: choice.id, revision: choice.snapshot.revision, version: choice.version, destination: '漫画角色/' + (spec.title || spec.character_tag), format: 'snapshot', warningAcknowledged: true });
      const current = latest.current;
      onChange({ ...current, characters: [...(current.characters ?? []), { id: crypto.randomUUID(), name: choice.snapshot.name, positive: choice.snapshot.text }] });
      setView(next); setLibraryOpen(false); setNotice('已复制角色提示词；副本可独立修改。');
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  return <div className="grid gap-4 py-3">
    {error && !libraryOpen ? <p role="alert" className="m-0 text-xs text-ws-bad">{error}</p> : null}
    {notice ? <p role="status" className="m-0 text-xs text-ws-dim">{notice}</p> : null}
    {!isCast || legacyModels ? <div className="grid gap-2 border-b border-ws-border pb-3">
      <span className="text-xs text-ws-warn">{!isCast ? '此项目仍使用旧版人设。' : '兼容模式：旧角色 LoRA / 分格缩放仍参与生成。'}</span>
      <Button className="justify-self-start" onClick={() => setMigrating(true)}>{isCast ? '预览简化配置' : '预览角色迁移'}</Button>
    </div> : null}
    <Dialog open={migrating} title={isCast ? '简化为角色提示词' : '迁移到项目角色'} onClose={() => setMigrating(false)} footer={<><Button onClick={() => setMigrating(false)}>取消</Button><Button tone="primary" onClick={() => {
      if (isCast) onChange({ ...spec, loraPolicy: 'group-only', loras: spec.loras ?? structuredClone(defaultLoras ?? []) });
      else {
        const existing = projectCharacters?.characters ?? [];
        const match = existing.find(c => c.positive === importedPrompt && c.name === spec.character_tag);
        const id = match?.id ?? crypto.randomUUID();
        onChange({ ...spec, characterMode: 'cast-v1', loraPolicy: 'group-only', characterRevision: projectCharacters?.revision, commonPrompt: '', loras: spec.loras ?? structuredClone(defaultLoras ?? []), characters: match ? existing : [...existing, { id, name: spec.character_tag || '导入角色', positive: importedPrompt }], panels: spec.panels.map(p => ({ ...p, cast: [id] })) });
      }
      setMigrating(false);
    }}>{isCast ? '使用统一组 LoRA' : '启用角色管理'}</Button></>}>
      <div className="grid max-h-[60vh] gap-3 overflow-auto text-sm">
        {!isCast ? <><p>原人设将作为一个角色导入，并选入全部 {spec.panels.length} 格；多角色描述可自行拆分。</p><pre className="whitespace-pre-wrap break-words rounded bg-ws-raised p-3 text-xs">{importedPrompt || '原人设为空，请迁移后填写提示词。'}</pre></> : null}
        <p>后续生成统一使用本组 LoRA。角色模型绑定和逐格缩放不再参与；原值保留，已有图片不变。</p>
        {characters.filter(c => c.loras?.some(l => l.enabled !== false)).map(c => <p key={c.id} className="m-0 break-words text-xs text-ws-warn">停用角色绑定：{c.name} · {c.loras?.filter(l => l.enabled !== false).map(l => l.name).join('、')}</p>)}
        {spec.panels.some(p => p.lora_scale != null && p.lora_scale !== 1) ? <p className="m-0 text-xs text-ws-warn">停用分格缩放：{spec.panels.filter(p => p.lora_scale != null && p.lora_scale !== 1).map(p => p.id).join('、')}</p> : null}
        {spec.panels.some(p => p.persona?.trim()) ? <p className="m-0 text-xs text-ws-warn">单格旧人设覆盖继续保留；清空后使用所选角色提示词。</p> : null}
      </div>
    </Dialog>
    {isCast ? <>
      <div className="flex flex-wrap items-center justify-between gap-2"><strong>角色提示词</strong><div className="flex gap-2">
        {/* 2026-11-20：cast-v1 项目原来只能「从提示词库添加」，走不到「角色」模块。
            补一个从角色库直接加角色的入口，让两边数据源是一致的。 */}
        <Button
          type="button"
          data-comic-cast-picker
          onClick={() => setPersonaPickerOpen(true)}
        >
          从角色库添加
        </Button>
        <Button disabled={busy} onClick={() => void openLibrary()}>从提示词库添加</Button>
        <Button onClick={() => onChange({ ...spec, characters: [...characters, { id: crypto.randomUUID(), name: '新角色', positive: '' }] })}>添加角色</Button>
      </div></div>
      <CharacterPickerDialog
        open={personaPickerOpen}
        multiple
        selected={[]}
        onClose={() => setPersonaPickerOpen(false)}
        onConfirm={(_keys, items) => {
          const added = items
            .filter((item) => !characters.some((c) => c.name === item.key || c.positive.trim() === item.text.trim()))
            .map((item) => ({ id: crypto.randomUUID(), name: item.key, positive: item.text }));
          if (added.length) onChange({ ...spec, characters: [...characters, ...added] });
          setPersonaPickerOpen(false);
        }}
      />
      {characters.map(c => {
        const used = spec.panels.filter(p => p.cast?.includes(c.id));
        return <section key={c.id} className="grid gap-3 border-b border-ws-border pb-4">
          <label className="grid gap-1 text-sm">角色名称<Input value={c.name} onChange={e => patch(c.id, { name: e.target.value })} /></label>
          <label className="grid gap-1 text-sm">角色提示词<Textarea rows={4} className="font-ws-mono" placeholder="稳定的身份和外貌描述；动作写在分格剧情里" value={c.positive} onChange={e => patch(c.id, { positive: e.target.value })} /></label>
          <div className="flex flex-wrap items-center justify-between gap-2"><Button disabled={busy || !c.name.trim() || !c.positive.trim()} onClick={() => void saveToLibrary(c)}>存入提示词库</Button><Button tone="danger" disabled={used.length > 0} title={used.length ? '先取消当前组分格中的出场选择；其他组的引用也会在保存时检查' : '删除角色'} onClick={() => onChange({ ...spec, characters: characters.filter(v => v.id !== c.id) })}>删除角色</Button></div>
        </section>;
      })}
      <label className="grid gap-2 text-sm">公共补充提示词<Textarea rows={3} value={spec.commonPrompt ?? ''} onChange={e => onChange({ ...spec, commonPrompt: e.target.value })} /></label>
    </> : (
      <div className="grid gap-2 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>旧版全篇人设</span>
          <Button type="button" data-comic-persona-picker onClick={() => setPersonaPickerOpen(true)}>从角色库附加</Button>
        </div>
        <Textarea rows={6} value={spec.persona ?? defaultPositive} onChange={e => onChange({ ...spec, persona: e.target.value })} />
        <CharacterPickerDialog
          open={personaPickerOpen}
          multiple
          selected={[]}
          onClose={() => setPersonaPickerOpen(false)}
          onConfirm={(_keys, items) => {
            const base = (spec.persona ?? defaultPositive).trim();
            const merged = mergePersonaSegments(base, items.map((item) => item.text));
            onChange({ ...spec, persona: merged || items[0]?.text || '' });
            setPersonaPickerOpen(false);
          }}
        />
      </div>
    )}
    <label className="grid gap-2 text-sm">全篇负向提示词<Textarea rows={4} value={spec.negative ?? ''} placeholder="留空继承词库负向" onChange={e => onChange({ ...spec, negative: e.target.value })} /></label>
    <Dialog open={libraryOpen} title="复用角色提示词" onClose={() => setLibraryOpen(false)} footer={<><Button onClick={() => setLibraryOpen(false)}>取消</Button><Button disabled={busy || !choice} onClick={() => void importPrompt()}>复制提示词到角色</Button></>}>
      <div className="grid gap-3">
        {error ? <p role="alert" className="text-xs text-ws-bad">{error}</p> : null}
        <div className="flex items-center justify-between"><Link href="/prompts">管理提示词库</Link><Button disabled={busy} onClick={() => void openLibrary()}>重新载入</Button></div>
        <Select aria-label="选择角色提示词" disabled={busy} value={selected} onChange={e => setSelected(e.target.value)}><option value="">{busy ? '读取中…' : '选择提示词…'}</option>{choices.map(c => <option key={c.key} value={c.key}>{c.snapshot.name} · {c.version === 'published' ? '发布版' : '草稿'} v{c.snapshot.revision}</option>)}</Select>
        {!busy && view && !choices.length ? <p className="text-xs text-ws-dim">提示词库暂无可复用的正向词条。可先填写角色提示词，再存入库中。</p> : null}
        {choice ? <><pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words bg-ws-raised p-3 text-xs">{choice.snapshot.text}</pre><p className="m-0 text-xs text-ws-dim">仅复制文字，不自动加载词条标注的 LoRA；效果由当前底模和组 LoRA 决定。</p></> : null}
      </div>
    </Dialog>
  </div>;
}
