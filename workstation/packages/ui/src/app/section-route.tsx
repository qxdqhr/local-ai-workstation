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
    const prefix = `/${section}/`;
    const path = state.paths[section];
    return path.startsWith(prefix) ? decodeURIComponent(path.slice(prefix.length)) : '';
  }

  const section = props.section;
  return renderSection(section);

  function renderSection(section: SectionKey) {
    switch (section) {
      case 'comic': {
        const project = routeName('comic');
        return project ? (
          <div className="ws-app ws-legacy flex min-h-0 flex-1 flex-col overflow-hidden px-4">
            <ComicWorkspace project={project} />
          </div>
        ) : (
          <div className="ws-app ws-legacy h-full overflow-auto">
            <ComicIndex />
          </div>
        );
      }
      case 'script': {
        const script = routeName('script');
        return script ? (
          <div className="ws-app ws-legacy flex min-h-0 flex-1 flex-col overflow-hidden">
            <ScriptView name={script} />
          </div>
        ) : (
          <div className="ws-app ws-legacy h-full overflow-auto">
            <ScriptIndex />
          </div>
        );
      }
      case 'dub': {
        const dub = routeName('dub');
        return dub ? (
          <div className="ws-app ws-legacy flex min-h-0 flex-1 flex-col overflow-hidden">
            <DubView name={dub} />
          </div>
        ) : (
          <div className="ws-app ws-legacy h-full overflow-auto">
            <DubIndex />
          </div>
        );
      }
      case 'animate': {
        const animate = routeName('animate');
        return animate ? (
          <div className="ws-app ws-legacy flex min-h-0 flex-1 flex-col overflow-hidden">
            <AnimateView name={animate} />
          </div>
        ) : (
          <div className="ws-app ws-legacy h-full overflow-auto">
            <AnimateIndex />
          </div>
        );
      }
      case 'cloud':
        return (
          <div className="ws-app ws-legacy flex h-full min-h-0 flex-col overflow-hidden">
            <CloudIndex />
          </div>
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
