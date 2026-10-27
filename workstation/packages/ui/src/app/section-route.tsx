import { PageFrame } from '../shared/ui/page-frame';
import { ScriptWorkspacePage, DubWorkspacePage, AnimateWorkspacePage } from './project-pages';
import { parseRoute } from './route-state';
import AnimateIndex from '../animate/animate-index';
import AnimateView from '../animate/animate-view';
import { CloudIndex } from '../cloud/cloud-index';
import ComicIndex from '../comic/comic-index';
import ComicWorkspace from '../comic/comic-workspace';
import DubIndex from '../dub/dub-index';
import DubView from '../dub/dub-view';
import HubIndex from '../hub/hub-index';
import ScriptIndex from '../script/script-index';
import ScriptView from '../script/script-view';
import SettingsPage from '../settings-page';
import SingleJobPage from '../hub/single-job';
import type { WorkstationRuntime } from '../hub/runtime';
import type { SectionKey, TabState } from '../tabs';
import { ModelsPage } from './models-page';

export function SectionRoute(props: { section: SectionKey; state: TabState; runtime: WorkstationRuntime; buildStamp: string }) {
  const { state, runtime, buildStamp } = props;
  function routeName(section: SectionKey): string {
    return parseRoute(state.paths[section]).name;
  }

  const section = props.section;
  return renderSection(section);

  function renderSection(section: SectionKey) {
    switch (section) {
      case 'comic': {
        const project = routeName('comic');
        return project ? (
          <PageFrame workspace className="px-4">
            <ComicWorkspace key={project} project={project} />
          </PageFrame>
        ) : (
          <PageFrame>
            <ComicIndex />
          </PageFrame>
        );
      }
      case 'script': {
        const script = routeName('script');
        return script ? (
          <PageFrame workspace>
            <ScriptWorkspacePage key={script} name={script} />
          </PageFrame>
        ) : (
          <PageFrame>
            <ScriptIndex />
          </PageFrame>
        );
      }
      case 'dub': {
        const dub = routeName('dub');
        return dub ? (
          <PageFrame workspace>
            <DubWorkspacePage key={dub} name={dub} />
          </PageFrame>
        ) : (
          <PageFrame>
            <DubIndex />
          </PageFrame>
        );
      }
      case 'animate': {
        const animate = routeName('animate');
        return animate ? (
          <PageFrame workspace>
            <AnimateWorkspacePage key={animate} name={animate} />
          </PageFrame>
        ) : (
          <PageFrame>
            <AnimateIndex />
          </PageFrame>
        );
      }
      case 'cloud':
        return (
          <PageFrame workspace>
            <CloudIndex />
          </PageFrame>
        );
      case 'models': return <ModelsPage />;
      case 'jobs':
        return <SingleJobPage runtime={runtime} buildStamp={buildStamp} buildId="b15" />;
      case 'settings':
        return <SettingsPage />;
      case 'hub':
      default:
        return (
          <HubIndex runtime={runtime} buildStamp={buildStamp} buildId="b15" />
        );
    }
  }

}
