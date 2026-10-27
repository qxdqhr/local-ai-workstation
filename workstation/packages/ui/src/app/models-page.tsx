import { useState } from 'react';
import ComicModels from '../comic/comic-models';
import ComicLoras from '../comic/comic-loras';
import ModelFiles from '../comic/comic-model-files';
export function ModelsPage() {
  const [modelVersion, setModelVersion] = useState('');
  const [modelTab, setModelTab] = useState<'base' | 'files' | 'lora'>('base');
  return (<div className="ws-app ws-legacy flex h-full min-h-0 flex-col gap-3 overflow-hidden px-4 py-4">
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="m-0 text-[18px]">模型管理</h1>
                <p className="mt-1 mb-0 text-[12.5px] text-ws-dim">
                  底模决定画风底盘，权重文件是跑图必需的组件，LoRA 是叠加在上面的风格/角色微调。
                </p>
              </div>
              <div className="ws-tabbar ws-tabnav flex min-w-0 gap-1" role="tablist" aria-label="模型分区">
                {([
                  ['base', '底模'],
                  ['files', '权重文件'],
                  ['lora', 'LoRA'],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={modelTab === key}
                    className={modelTab === key ? 'ws-tab is-active' : 'ws-tab'}
                    onClick={() => setModelTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </header>
            <div className="min-h-0 flex-1 overflow-auto">
              {modelTab === 'base' ? <ComicModels onCurrent={setModelVersion} /> : null}
              {modelTab === 'files' ? <ModelFiles /> : null}
              {modelTab === 'lora' ? <ComicLoras current={modelVersion} /> : null}
            </div>
          </div>
        );
}
