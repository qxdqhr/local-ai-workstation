import { ComicIndex, ComicLoras, ComicModels, ComicWorkspace, DubIndex, DubView, HubIndex, Live2dIndex, Live2dView, ScriptIndex, ScriptView, ShellProvider } from '@ws/ui';
import { useCallback, useState } from 'react';
import { Panel, type Translate } from './panel';

/**
 * 面板里的视图。概览、服务台、漫画、脚本、有声、Live2D 共用这一片，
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
  const live2d = href.startsWith('/live2d/') ? decodeURIComponent(href.slice('/live2d/'.length)) : '';
  const [modelVersion, setModelVersion] = useState('');

  return (
    <ShellProvider navigate={navigate}>
      <div className="ws-scope flex h-full min-h-0 flex-col bg-ws-bg font-ws-sans text-ws-text">
        <nav className="flex flex-none gap-2 border-b border-ws-border px-4 py-2">
          <button type="button" className="ws-btn" onClick={() => navigate('/')}>
            概览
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
          <button type="button" className="ws-btn" onClick={() => navigate('/live2d')}>
            Live2D
          </button>
          <button type="button" className="ws-btn" onClick={() => navigate('/models')}>
            模型
          </button>
          <button type="button" className="ws-btn" onClick={() => navigate('/services')}>
            服务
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
          ) : live2d ? (
            <div className="ws-app flex min-h-0 flex-1 flex-col overflow-hidden">
              <Live2dView name={live2d} />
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
          ) : href === '/live2d' ? (
            <div className="ws-app h-full overflow-auto">
              <Live2dIndex />
            </div>
          ) : href === '/models' ? (
            <div className="ws-app flex h-full flex-col gap-4 overflow-auto px-4 py-4">
              <header>
                <h1 className="m-0 text-[18px]">模型</h1>
                <p className="mt-1 mb-0 text-[12.5px] text-ws-dim">底模与 LoRA 只读展示。改清单请编辑 scripts/comic 下的 JSON。</p>
              </header>
              <ComicModels onCurrent={setModelVersion} />
              <ComicLoras current={modelVersion} />
            </div>
          ) : href === '/services' ? (
            <Panel t={t} />
          ) : (
            <HubIndex />
          )}
        </div>
      </div>
    </ShellProvider>
  );
}
