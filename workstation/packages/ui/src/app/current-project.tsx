import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { comicClient, scriptClient } from '../shared/api/domain-clients';
import { onInvalidated } from '../shared/api/request';
import { Link } from '../shell';
import { parseRoute } from './route-state';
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
      const [comic, script] = await Promise.allSettled([comicClient.list(controller.signal), scriptClient.detail(name, controller.signal)]);
      if (controller.signal.aborted || requestVersion !== version) return;
      const entry = comic.status === 'fulfilled' ? comic.value.projects.find((item) => item.name === name) : undefined;
      setProject({ name, title: entry?.title || (script.status === 'fulfilled' ? script.value.script.title : '') || name,
        comic: Boolean(entry), script: script.status === 'fulfilled', loading: false });
    };
    void load();
    const offComic = onInvalidated('comic', () => void load(), name);
    const offScript = onInvalidated('script', () => void load(), name);
    return () => { controller.abort(); offComic(); offScript(); };
  }, [name]);
  return <CurrentProjectContext.Provider value={project}>{children}</CurrentProjectContext.Provider>;
}
export function ProjectNavigation({ route }: { route: string }) {
  const project = useCurrentProject();
  if (!project) return null;
  const current = parseRoute(route).section;
  const steps = [
    { key: 'script', label: '\u811a\u672c', available: project.script },
    { key: 'comic', label: '\u6f2b\u753b', available: project.comic },
    { key: 'dub', label: '\u914d\u97f3', available: project.comic },
    { key: 'animate', label: '\u52a8\u753b', available: project.comic },
  ];
  return <div className="flex flex-wrap items-center gap-3 border-b border-ws-border px-4 py-2 text-[12px]">
    <span>{'\u5f53\u524d\u5de5\u7a0b\uff1a'}<strong>{project.title}</strong></span>
    <nav aria-label="Project workflow" className="flex flex-wrap items-center gap-2">
      {steps.map((step) => step.available ? <Link key={step.key} href={`/${step.key}/${encodeURIComponent(project.name)}`}
        aria-current={current === step.key ? 'step' : undefined} className="rounded border border-ws-border px-2 py-1 text-ws-brand">{step.label}</Link>
        : <span key={step.key} className="text-ws-dim" title={project.loading ? 'Loading project links' : 'No linked project yet'}>{step.label}</span>)}
    </nav>
  </div>;
}
