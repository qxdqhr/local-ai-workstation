import { useCallback, type ReactNode } from 'react';
import { scriptClient, dubClient, animateClient } from '../shared/api/domain-clients';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { ListPage } from '../shared/ui/page-layout';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { Link } from '../shell';
import ScriptEditor from '../script/script-editor';
import DubProject from '../dub/dub-project';
import AnimateProject from '../animate/animate-project';
function ProjectPage({ name, section, error, loading, flush = false, children }: {
  name: string; section: string; error: string; loading: boolean; flush?: boolean; children?: ReactNode;
}) {
  /* flush：页面自己管的滚动交给子组件（脚本编辑器就是一列 flex），这里不再开一层滚动 */
  return <ListPage className={flush ? 'flex h-full min-h-0 flex-col overflow-hidden pb-4' : 'h-full min-h-0 overflow-auto'}>
    <header className="mb-3 flex flex-none flex-wrap items-center justify-between gap-2"><h1 className="text-ws-title font-semibold">{name}</h1><Link href={`/${section}`}>{'\u8fd4\u56de\u5217\u8868'}</Link></header>
    {error ? <PageError>{error}</PageError> : null}
    {loading && !error ? <PageLoading>{'\u8bfb\u53d6\u5de5\u7a0b\u2026'}</PageLoading> : null}
    {children}
  </ListPage>;
}
export function ScriptWorkspacePage({ name }: { name: string }) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [detail, list] = await Promise.all([scriptClient.detail(name, signal), scriptClient.list(signal)]);
    if (!detail.script) throw Error('Missing script');
    return { ...detail, options: list.options ?? { characters: [], styles: [], negatives: [] } };
  }, [name]);
  const { data, error } = useDomainResource(load, 'script', name);
  return <ProjectPage name={data?.script.title || name} section="script" error={error} loading={!data} flush>
    {data ? <ScriptEditor name={name} initial={data.script} initialHandedOff={data.handedOff} options={data.options} /> : null}
  </ProjectPage>;
}
export function DubWorkspacePage({ name }: { name: string }) {
  const load = useCallback((signal: AbortSignal) => dubClient.detail(name, signal), [name]);
  const { data, error } = useDomainResource(load, 'dub', name);
  return <ProjectPage name={data?.title || name} section="dub" error={error} loading={!data}>
    {data ? <DubProject key={data.run ?? ""} initial={data} /> : null}
  </ProjectPage>;
}
export function AnimateWorkspacePage({ name, run }: { name: string; run: string | null }) {
  /* run 进依赖：换组就重新读一遍这一组的 animate.json 与分格 */
  const load = useCallback((signal: AbortSignal) => animateClient.detail(name, run, signal), [name, run]);
  const { data, error } = useDomainResource(load, 'animate', name);
  return <ProjectPage name={data?.title || name} section="animate" error={error} loading={!data}>
    {data ? <AnimateProject key={data.run ?? ""} initial={data} /> : null}
  </ProjectPage>;
}
