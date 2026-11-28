import type { ReactNode } from 'react';
import { parseRoute } from './route-state';
import { PageFrame } from '../shared/ui/page-frame';
import { ScriptWorkspacePage, DubWorkspacePage, AnimateWorkspacePage } from './project-pages';
import AnimateIndex from '../animate/animate-index';
import { CloudIndex } from '../cloud/cloud-index';
import ComicIndex from '../comic/comic-index';
import ComicWorkspace from '../comic/comic-workspace';
import DubIndex from '../dub/dub-index';
import HubIndex from '../hub/hub-index';
import ScriptIndex from '../script/script-index';
import SettingsPage from '../settings-page';
import SingleJobPage from '../hub/single-job';
import type { WorkstationRuntime } from '../hub/runtime';
import type { SectionKey, TabState } from '../tabs';
import { ModelsPage } from './models-page';
import { PromptsPage } from '../prompts/prompts-page';
import MocapIndex from '../mocap/mocap-index';
import RemixIndex from '../remix/remix-index';
import SchedulePage from '../schedule/schedule-page';
import PublishPage from '../publish/publish-page';
import { MeishiPage } from '../meishi/meishi-page';
import { CharactersPage } from '../characters/characters-page';
import { ResearchPage } from '../research/research-page';
interface RouteProps { section: SectionKey; state: TabState; runtime: WorkstationRuntime; buildStamp: string }
interface RenderContext extends RouteProps { name: string; run: string | null }
const routes: Record<SectionKey, (props: RenderContext) => ReactNode> = {
  comic: ({ name }) => <PageFrame workspace={Boolean(name)} className={name ? 'px-4' : ''}>
    {name ? <ComicWorkspace key={name} project={name} /> : <ComicIndex />}
  </PageFrame>,
  script: ({ name }) => <PageFrame workspace={Boolean(name)}>
    {name ? <ScriptWorkspacePage key={name} name={name} /> : <ScriptIndex />}
  </PageFrame>,
  dub: ({ name }) => <PageFrame legacy={!name} workspace={Boolean(name)}>
    {name ? <DubWorkspacePage key={name} name={name} /> : <DubIndex />}
  </PageFrame>,
  /*
   * 动画页认 `?run=`：key 带上组名，换组时整页重挂载 ——
   * 分格勾选、草稿基线、成片预览都属于**那一组**，不重挂会拿着上一组的状态。
   */
  animate: ({ name, run }) => <PageFrame legacy={false} workspace={Boolean(name)}>
    {name ? <AnimateWorkspacePage key={name + (run === null ? '' : `:${run}`)} name={name} run={run} /> : <AnimateIndex />}
  </PageFrame>,
  mocap: () => <PageFrame legacy={false}><MocapIndex /></PageFrame>,
  remix: () => <PageFrame legacy={false}><RemixIndex /></PageFrame>,
  cloud: () => <PageFrame legacy={false}><CloudIndex /></PageFrame>,
  research: () => <PageFrame legacy={false}><ResearchPage /></PageFrame>,
  models: () => <ModelsPage />,
  meishi: () => <PageFrame legacy={false}><MeishiPage /></PageFrame>,
  characters: () => <PageFrame legacy={false}><CharactersPage /></PageFrame>,
  prompts: () => <PromptsPage />,
  jobs: ({ runtime, buildStamp }) => <SingleJobPage runtime={runtime} buildStamp={buildStamp} buildId="b15" />,
  schedule: () => <PageFrame legacy={false}><SchedulePage /></PageFrame>,
  publish: () => <PageFrame legacy={false}><PublishPage /></PageFrame>,
  settings: () => <PageFrame legacy={false}><SettingsPage /></PageFrame>,
  hub: ({ runtime, buildStamp }) => <HubIndex runtime={runtime} buildStamp={buildStamp} buildId="b15" />,
};
export function SectionRoute(props: RouteProps) {
  const route = parseRoute(props.state.paths[props.section]);
  const name = route.name;
  /* 只有动画页消费 run；其它页面读到也无害，交给各自忽略 */
  const run = new URLSearchParams(route.search).get('run');
  return routes[props.section]({ ...props, name, run });
}
