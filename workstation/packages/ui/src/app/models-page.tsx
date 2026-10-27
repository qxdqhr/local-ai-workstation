import { Tabs } from '../primitives';
import { useState } from 'react';
import ComicModels from '../comic/comic-models';
import ComicLoras from '../comic/comic-loras';
import ModelFiles from '../comic/comic-model-files';
import { PageFrame } from '../shared/ui/page-frame';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { modelsClient } from '../shared/api/models-client';
export function ModelsPage() {
  const [modelVersion, setModelVersion] = useState('');
  const currentModel = useDomainResource(modelsClient.list, 'models');
  const [modelTab, setModelTab] = useState<'base' | 'files' | 'lora'>('base');
  return (<PageFrame legacy={false} workspace className="gap-3 px-4 py-4">
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="m-0 text-[18px]">模型管理</h1>
                <p className="mt-1 mb-0 text-[12.5px] text-ws-dim">
                  底模决定画风底盘，权重文件是跑图必需的组件，LoRA 是叠加在上面的风格/角色微调。
                </p>
              </div>
              <Tabs label={"\u6a21\u578b\u5206\u533a"} value={modelTab} onChange={(key) => setModelTab(key as typeof modelTab)} items={[{key:'base',label:'\u5e95\u6a21'},{key:'files',label:'\u6743\u91cd\u6587\u4ef6'},{key:'lora',label:'LoRA'}]} />
            </header>
            <div className="min-h-0 flex-1 overflow-auto">
              {modelTab === 'base' ? <ComicModels onCurrent={setModelVersion} /> : null}
              {modelTab === 'files' ? <ModelFiles /> : null}
              {modelTab === 'lora' ? <ComicLoras current={currentModel.data?.current ?? modelVersion} /> : null}
            </div>
          </PageFrame>
        );
}
