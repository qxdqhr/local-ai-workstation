import { ComicIndex, ComicWorkspace, DubIndex, DubView, ScriptIndex, ScriptView, ShellProvider } from '@ws/ui';
import { useCallback, useState } from 'react';
import { Panel, type Translate } from './panel';

/**
 * 面板里的视图。服务台、漫画、脚本、有声四块共用这一片，
 * 跳转走外壳的 navigate，不把宿主整页换掉。
 */
export function WorkstationRoot({ t }: { t: Translate }) {
  const [href, setHref] = useState('/');
  const navigate = useCallback((next: string) => {
    setHref((next.split('?')[0] || '/').replace(/\/+$/, '') || '/');
  }, []);
  const project = href.startsWith('/comic/') ? decodeURIComponent(href.slice('/comic/'.length)) : '';
  const script = href.startsWith('/script/') ? decodeURIComponent(href.slice('/script/'.length)) : '';
  const dub = href.startsWith('/dub/') ? decodeURIComponent(href.slice('/dub/'.length)) : '';

  return (
    <ShellProvider navigate={navigate}>
      <div className="flex h-full min-h-0 flex-col bg-ws-bg font-ws-sans text-ws-text">
        <nav className="flex flex-none gap-2 border-b border-ws-border px-4 py-2">
          <button type="button" className="ws-btn" onClick={() => navigate('/')}>
            服务
          </button>
          <button type="button" className="ws-btn" onClick={() => navigate('/comic')}>
            漫画
          </button>
          <button type="button" className="ws-btn" onClick={() => navigate('/script')}>
            脚本
          </button>
          <button type="button" className="ws-btn" onClick={() => navigate('/dub')}>
            有声
          </button>
        </nav>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {project ? (
            <div className="ws-app flex min-h-0 flex-1 flex-col overflow-hidden px-4">
              <ComicWorkspace project={project} />
            </div>
          ) : script ? (
            <div className="ws-app flex min-h-0 flex-1 flex-col overflow-hidden">
              <ScriptView name={script} />
            </div>
          ) : dub ? (
            <div className="ws-app flex min-h-0 flex-1 flex-col overflow-hidden">
              <DubView name={dub} />
            </div>
          ) : href === '/comic' ? (
            <div className="ws-app h-full overflow-auto">
              <ComicIndex />
            </div>
          ) : href === '/script' ? (
            <div className="ws-app h-full overflow-auto">
              <ScriptIndex />
            </div>
          ) : href === '/dub' ? (
            <div className="ws-app h-full overflow-auto">
              <DubIndex />
            </div>
          ) : (
            <Panel t={t} />
          )}
        </div>
      </div>
    </ShellProvider>
  );
}
