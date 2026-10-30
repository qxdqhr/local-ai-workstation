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
interface RouteProps { section: SectionKey; state: TabState; runtime: WorkstationRuntime; buildStamp: string }
interface RenderContext extends RouteProps { name: string }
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
  animate: ({ name }) => <PageFrame legacy={false} workspace={Boolean(name)}>
    {name ? <AnimateWorkspacePage key={name} name={name} /> : <AnimateIndex />}
  </PageFrame>,
  cloud: () => <PageFrame legacy={false}><CloudIndex /></PageFrame>,
  models: () => <ModelsPage />,
  prompts: () => <PromptsPage />,
  jobs: ({ runtime, buildStamp }) => <SingleJobPage runtime={runtime} buildStamp={buildStamp} buildId="b15" />,
  settings: () => <PageFrame legacy={false}><SettingsPage /></PageFrame>,
  hub: ({ runtime, buildStamp }) => <HubIndex runtime={runtime} buildStamp={buildStamp} buildId="b15" />,
};
export function SectionRoute(props: RouteProps) {
  const name = parseRoute(props.state.paths[props.section]).name;
  return routes[props.section]({ ...props, name });
}
