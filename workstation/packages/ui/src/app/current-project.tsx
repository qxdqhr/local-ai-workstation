import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { comicClient, scriptClient } from '../shared/api/domain-clients';
import { onInvalidated } from '../shared/api/request';
import { Link } from '../shell';
import { parseRoute } from './route-state';
import { FolderOpen } from 'lucide-react';
interface CurrentProject { name: string; title: string; comic: boolean; script: boolean; loading: boolean }
const CurrentProjectContext = createContext<CurrentProject | null>(null);
export const useCurrentProject = () => useContext(CurrentProjectContext);
export function CurrentProjectProvider({ route, children }: { route: string; children: ReactNode }) {
  const [name, setName] = useState('');
  const [project, setProject] = useState<CurrentProject | null>(null);
  useEffect(() => {
    const next = parseRoute(route).name;
    if (next) setName(next);
  }, [route]);
  useEffect(() => {
    if (!name) return;
    const controller = new AbortController();
    let version = 0;
    const load = async () => {
      const requestVersion = ++version;
      setProject({ name, title: name, comic: false, script: false, loading: true });
      const [comic, script] = await Promise.allSettled([comicClient.list(controller.signal), scriptClient.list(controller.signal)]);
      if (controller.signal.aborted || requestVersion !== version) return;
      const entry = comic.status === 'fulfilled' ? comic.value.projects.find((item) => item.name === name) : undefined;
      const linkedScript = script.status === 'fulfilled' ? script.value.scripts?.find(item => item.name === name) : undefined;
      setProject({ name, title: entry?.title || linkedScript?.title || name,
        comic: Boolean(entry), script: Boolean(linkedScript), loading: false });
    };
    void load();
    const offComic = onInvalidated('comic', () => void load(), name);
    const offScript = onInvalidated('script', () => void load(), name);
    return () => { controller.abort(); offComic(); offScript(); };
  }, [name]);
  return <CurrentProjectContext.Provider value={project}>{children}</CurrentProjectContext.Provider>;
}
export function ProjectNavigation({ route, sidebar = false, collapsed = false }: { route: string; sidebar?: boolean; collapsed?: boolean }) {
  const project = useCurrentProject();
  const [open, setOpen] = useState(false);
  if (!project) return null;
  const current = parseRoute(route).section;
  /*
   * 漫画 ↔ 动画都认 `?run=`。在漫画里选了某个变体组后点「动画」，
   * 带的必须还是那一组 —— 否则动画页会默认回基准，让「我选的那组」白选。
   * 脚本/配音没有分组概念，照旧不带。
   */
  const run = new URLSearchParams(parseRoute(route).search).get('run');
  const hrefFor = (key: string) =>
    `/${key}/${encodeURIComponent(project.name)}` +
    (run && (key === 'comic' || key === 'animate') ? `?run=${encodeURIComponent(run)}` : '');
  const steps = [
    { key: 'script', label: '\u811a\u672c', available: project.script },
    { key: 'comic', label: '\u6f2b\u753b', available: project.comic },
    { key: 'dub', label: '\u914d\u97f3', available: project.comic },
    { key: 'animate', label: '\u52a8\u753b', available: project.comic },
  ];
  const workflow = <nav aria-label="Project workflow" className="flex flex-wrap items-center gap-2">
      {steps.map((step) => step.available ? <Link key={step.key} href={hrefFor(step.key)} onClick={() => setOpen(false)}
        aria-current={current === step.key ? 'step' : undefined} className="rounded border border-ws-border px-2 py-1 text-ws-brand">{step.label}</Link>
        : <span key={step.key} className="text-ws-dim" title={project.loading ? 'Loading project links' : 'No linked project yet'}>{step.label}</span>)}
    </nav>;
  if (sidebar) return <div className="relative flex-none border-t border-ws-border p-2 text-xs" onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
    <button type="button" aria-label={`当前工程：${project.title}`} title={`当前工程：${project.title}`} aria-expanded={open} onClick={() => setOpen(!open)} className={`flex min-h-10 w-full items-center rounded hover:bg-ws-raised focus-visible:outline-2 focus-visible:outline-ws-brand ${collapsed ? 'justify-center' : 'gap-3 px-2 py-2 text-left'}`}>
      <FolderOpen size={18} className="shrink-0" aria-hidden="true" />
      {!collapsed ? <span className="min-w-0"><span className="block text-ws-dim">当前工程</span><strong className="block truncate">{project.title}</strong></span> : null}
    </button>
    {open ? <div role="region" aria-label="当前工程" className="absolute bottom-0 left-full z-40 ml-2 grid w-80 gap-3 rounded border border-ws-border bg-ws-surface p-4">
      <strong className="break-words text-sm">{project.title}</strong>{workflow}
    </div> : null}
  </div>;
  return <div className="flex flex-wrap items-center gap-3 border-b border-ws-border px-4 py-2 text-xs">
    <span>{'\u5f53\u524d\u5de5\u7a0b\uff1a'}<strong>{project.title}</strong></span>
    {workflow}
  </div>;
}
