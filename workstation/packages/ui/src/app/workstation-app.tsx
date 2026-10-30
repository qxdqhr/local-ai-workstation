import { ServiceFrame, runtimeTabs, serviceIdFromHash } from './service-frame';
import { lt as t } from '../shared/lora-locale';

import { TaskCenter } from '../shared/tasks/task-center';
import { CurrentProjectProvider, ProjectNavigation } from './current-project';
import { useEffect } from 'react';
import { routeReducer, restoreRouteState, routeHref, parseRoute } from './route-state';
import { RouteContext } from './route-context';
import { SectionActiveContext } from './section-active';
import { useCallback, useReducer, useRef, useState } from 'react';
import { SECTION_DEFS, SECTION_KEYS, type SectionKey } from '../tabs';
import { ShellProvider } from '../shell';
import { WorkstationRuntimeContext, useWorkstationRuntime } from '../hub/runtime';
import { SectionRoute } from './section-route';
export interface WorkstationHost {
  windowUrl: string;
  openWindow: () => Promise<{ already?: boolean }>;
  openConversation?: () => void;
}
export function WorkstationApp({
  buildStamp = '',
  host,
  standalone = false,
}: {
  buildStamp?: string;
  /** 弹出独立窗口成功后，把 DSH 主窗口切回会话 */
  host?: WorkstationHost;
  /** 独立窗口里隐藏“弹出”，避免自己弹自己 */
  standalone?: boolean;
}) {
  const [state, dispatch] = useReducer(routeReducer, undefined, restoreRouteState);
  const runtime = useWorkstationRuntime();
  const [serviceId, setServiceId] = useState<string | null>(() => serviceIdFromHash(window.location.hash));
  const [serviceVisited, setServiceVisited] = useState<Record<string, boolean>>({});
  const [serviceNotice, setServiceNotice] = useState('');
  const dynamicTabs = runtimeTabs(runtime.services);
  const activeKey = serviceId ? 'service-' + serviceId : state.active;
  const navKeys: string[] = [...SECTION_KEYS, ...dynamicTabs.map(tab => tab.key)];
  const [popoutError, setPopoutError] = useState('');
  const [popoutBlocked, setPopoutBlocked] = useState(false);
  const [detached, setDetached] = useState(false);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const popoutUrl =
    typeof window === 'undefined' ? '/dsh-local/ws/window' : new URL('/dsh-local/ws/window', window.location.origin).toString();

  const navigate = useCallback((next: string) => {
    setServiceId(null);
    window.history.pushState(null, '', routeHref(next));
    dispatch({ type: 'navigate', href: next });
  }, []);

  const select = useCallback((section: SectionKey) => {
    setServiceId(null);
    window.history.pushState(null, '', routeHref(state.paths[section]));
    dispatch({ type: 'activate', section });
  }, [state.paths]);

  const selectTab = useCallback((key: string) => {
    const tab = dynamicTabs.find(item => item.key === key);
    if (!tab) { select(key as SectionKey); return; }
    setServiceId(tab.id);
    setServiceVisited(previous => ({ ...previous, [tab.id]: true }));
    window.history.pushState(null, '', '#/service/' + encodeURIComponent(tab.id));
  }, [dynamicTabs, select]);

  useEffect(() => {
    const restore = () => {
      setServiceId(serviceIdFromHash(window.location.hash));
      if (window.location.hash.startsWith('#/ws')) dispatch({ type: 'navigate', href: parseRoute(window.location.hash).href });
    };
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', restore);
    window.addEventListener('ws:route', restore);
    return () => {
      window.removeEventListener('popstate', restore);
      window.removeEventListener('hashchange', restore);
      window.removeEventListener('ws:route', restore);
    };
  }, []);
  useEffect(() => {
    if (serviceId) return;
    const href = routeHref(state.paths[state.active]);
    if (window.location.hash !== href) window.history.replaceState(null, '', href);
    try { sessionStorage.setItem('ws:routes:v1', JSON.stringify(state)); localStorage.setItem('ws:last-route:v1', state.paths[state.active]); } catch { /* optional */ }
  }, [state, serviceId]);
  useEffect(() => {
    if (!runtime.services) return;
    setServiceVisited(previous => Object.fromEntries(dynamicTabs.filter(tab => previous[tab.id] || tab.id === serviceId).map(tab => [tab.id, true])));
    if (serviceId && !dynamicTabs.some(tab => tab.id === serviceId)) {
      setServiceId(null); setServiceNotice(t('serviceUnavailable'));
      dispatch({ type: 'navigate', href: '/' });
      window.history.replaceState(null, '', routeHref('/'));
    }
  }, [runtime.services, serviceId]);

  const copyPopoutUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(popoutUrl);
      setPopoutError('地址已复制。粘贴到新的浏览器窗口打开即可。');
    } catch {
      window.prompt('复制这个地址到新的浏览器窗口：', popoutUrl);
    }
  }, [popoutUrl]);

  const openPopout = useCallback(async () => {
    try {
      const body = await host!.openWindow();
      setPopoutBlocked(false);
      setDetached(true);
      setPopoutError(body.already ? "独立窗口已经在运行，去任务栏找一下即可。" : "");
      host?.openConversation?.();
    } catch (problem) {
      setPopoutBlocked(true);
      setDetached(false);
      setPopoutError(
        `独立窗口没有打开：${problem instanceof Error ? problem.message : String(problem)}。可以直接在新标签打开，或复制地址。`,
      );
    }
  }, [host]);

  const onNavKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      const current = navKeys.indexOf(activeKey);
      let next = -1;
      if (event.key === 'ArrowRight') next = (current + 1) % navKeys.length;
      else if (event.key === 'ArrowLeft') next = (current - 1 + navKeys.length) % navKeys.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = navKeys.length - 1;
      if (next < 0) return;
      event.preventDefault();
      const key = navKeys[next];
      if (key === activeKey) {
        tabRefs.current[key]?.focus();
        return;
      }
      selectTab(key);
      tabRefs.current[key]?.focus();
    },
    [selectTab, activeKey, navKeys],
  );


  return (
    <WorkstationRuntimeContext.Provider value={runtime}>
    <ShellProvider navigate={navigate}>
      <CurrentProjectProvider route={state.paths[state.active]}>
      <div className="ws-scope flex h-full min-h-0 flex-col bg-ws-canvas font-ws-sans text-ws-text">
        <div className="flex min-h-0 items-stretch">
          <nav
            role="tablist"
            aria-label="工作站分区"
            className="ws-tabbar ws-tabnav min-w-0 max-w-full flex-1"
            onKeyDown={onNavKeyDown}
          >
            {[...SECTION_DEFS, ...dynamicTabs].map((def) => {
              const active = activeKey === def.key;
              return (
                <button
                  key={def.key}
                  type="button"
                  role="tab"
                  id={`ws-section-${def.key}`}
                  aria-selected={active}
                  aria-controls={`ws-section-panel-${def.key}`}
                  tabIndex={active ? 0 : -1}
                  className={active ? 'ws-tab is-active' : 'ws-tab'}
                  onClick={() => selectTab(def.key)}
                  ref={(element) => {
                    tabRefs.current[def.key] = element;
                  }}
                >
                  {def.label}
                </button>
              );
            })}
          </nav>
          {standalone || !host ? null : (
            <div className="flex flex-none items-center border-b border-ws-border px-2">
              <button
                type="button"
                onClick={openPopout}
                className="inline-flex items-center gap-1 rounded-md border border-ws-border bg-transparent px-2 py-1 text-[11.5px] text-ws-dim transition-colors hover:border-ws-border-strong hover:bg-ws-raised hover:text-ws-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ws-brand"
                title="在独立的浏览器窗口打开工作站；只允许一个"
                aria-label="在独立窗口打开工作站"
              >
                <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                  <path d="M9 2.5h4.5V7M12.8 3.2L7 9M6 3.5H3.5v9h9V10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="hidden sm:inline">弹出</span>
              </button>
            </div>
          )}
        </div>

        {!serviceId ? <ProjectNavigation route={state.paths[state.active]} /> : null}
        <TaskCenter jobs={runtime.jobs} onPoll={runtime.load} />
        {serviceNotice ? <div role="status">{serviceNotice}</div> : null}
        {popoutError ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-ws-border bg-ws-surface px-3 py-1 text-[11.5px] text-ws-warn">
            <span>{popoutError}</span>
            {popoutBlocked ? (
              <span className="flex flex-wrap items-center gap-2">
                <a
                  href={popoutUrl}
                  target="local-ai-workstation-window"
                  rel="opener"
                  onClick={() => host?.openConversation?.()}
                  className="text-ws-brand hover:underline"
                >
                  在新标签打开
                </a>
                <button type="button" onClick={() => void copyPopoutUrl()} className="text-ws-brand hover:underline">
                  复制地址
                </button>
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {detached && !standalone ? (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-ws-canvas/95 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-xl border border-ws-border bg-ws-surface p-5 shadow-xl">
                <h2 className="m-0 text-[16px] font-[650]">工作站已在独立窗口打开</h2>
                <p className="mt-2 mb-0 text-[12.5px] leading-relaxed text-ws-dim">
                  为避免两边同时操作，请到独立窗口继续。这里先盖上蒙层；关闭独立窗口后可点「在 DSH 中继续」。
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void openPopout()}
                    className="rounded-lg border border-ws-brand bg-transparent px-3 py-1.5 text-[12px] text-ws-brand hover:bg-ws-raised"
                  >
                    回到独立窗口
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetached(false)}
                    className="rounded-lg border border-ws-border bg-transparent px-3 py-1.5 text-[12px] text-ws-dim hover:border-ws-border-strong hover:text-ws-text"
                  >
                    在 DSH 中继续
                  </button>
                </div>
              </div>
            </div>
          ) : null}
          {dynamicTabs.map(tab => <section key={tab.key} role="tabpanel" id={'ws-section-panel-' + tab.key} aria-labelledby={'ws-section-' + tab.key} hidden={serviceId !== tab.id} className="ws-section flex min-h-0 flex-1 flex-col overflow-hidden">
            {serviceVisited[tab.id] ? <ServiceFrame tab={tab} runtime={runtime} /> : null}
          </section>)}
          {SECTION_DEFS.map((def) => (
            <section
              key={def.key}
              role="tabpanel"
              id={`ws-section-panel-${def.key}`}
              aria-labelledby={`ws-section-${def.key}`}
              hidden={!!serviceId || state.active !== def.key}
              className="ws-section ws-app ws-legacy flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <SectionActiveContext.Provider value={!serviceId && state.active === def.key}>
              {state.visited[def.key] ? <RouteContext.Provider value={state.paths[def.key]}><SectionRoute section={def.key} state={state} runtime={runtime} buildStamp={buildStamp} /></RouteContext.Provider> : null}
              </SectionActiveContext.Provider>
            </section>
          ))}
        </div>
      </div>
    </CurrentProjectProvider>
    </ShellProvider>
    </WorkstationRuntimeContext.Provider>
  );
}
