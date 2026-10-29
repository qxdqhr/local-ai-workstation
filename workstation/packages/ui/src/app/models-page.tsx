import { useShell } from '../shell';
import { useWorkspaceRoute } from './route-context';
import { useEffect } from 'react';
import { LoraPresetsPage } from '../comic/lora-config';
import { Tabs, TabsScope, TabPanel } from '../primitives';
import { useState } from 'react';
import ComicModels from '../comic/comic-models';
import ComicLoras from '../comic/comic-loras';
import ComicVae from '../comic/comic-vae';
import ModelFiles from '../comic/comic-model-files';
import { PageFrame } from '../shared/ui/page-frame';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { modelsClient } from '../shared/api/models-client';

/**
 * 模型管理：四个页对应 ComfyUI 出图图里四个加载器。
 *
 *   底模     → CheckpointLoaderSimple 的 ckpt_name（选哪张底模，设默认）
 *   权重文件 → CLIPLoader 的 clip_name，外加运镜用的深度模型（其余必需文件）
 *   VAE      → VAELoader 的 vae_name
 *   LoRA     → LoraLoader 的 lora_name 列表（含登记、预览、兼容性）
 *
 * 四页加起来正是一条完整出图链；VAE / LoRA 各自有独立页，权重文件页不再重复列它们。
 */
export function ModelsPage() {
  const route=useWorkspaceRoute();
  const shell=useShell();
  const [modelVersion, setModelVersion] = useState('');
  const currentModel = useDomainResource(modelsClient.list, 'models');
  const [modelTab, setModelTab] = useState<'base' | 'files' | 'vae' | 'lora' | 'presets'>('base');
  useEffect(()=>{const key=new URL(route,'http://local').searchParams.get('tab');if(key&&['base','files','vae','lora','presets'].includes(key))setModelTab(key as typeof modelTab);},[route]);
  return (<TabsScope value={modelTab}><PageFrame legacy={false} workspace className="gap-3 px-4 py-4">
            <header className="flex flex-col items-start gap-3">
              <div>
                <h1 className="m-0 text-[18px]">模型管理</h1>
                <p className="mt-1 mb-0 text-[12.5px] text-ws-dim">
                  底模 + 文本编码器 + VAE + LoRA 四件套，正好是 ComfyUI 出图一条链上的四个加载器；缺哪件，哪一页会标「缺」。
                </p>
              </div>
              <Tabs label={"\u6a21\u578b\u5206\u533a"} value={modelTab} onChange={(key) => { setModelTab(key as typeof modelTab); const url=new URL(route,'http://local'); url.searchParams.set('tab',key); shell.navigate('/models'+url.search); }} items={[{key:'base',label:'底模'},{key:'files',label:'权重文件'},{key:'vae',label:'VAE'},{key:'lora',label:'LoRA'},{key:'presets',label:'LoRA 组合'}]} />
            </header>
            <div className="min-h-0 flex-1 overflow-auto">
              <TabPanel tab="presets">{modelTab === 'presets' ? <LoraPresetsPage /> : null}</TabPanel>
              <TabPanel tab="base">{modelTab === 'base' ? <ComicModels onCurrent={setModelVersion} /> : null}</TabPanel>
              <TabPanel tab="files">{modelTab === 'files' ? <ModelFiles /> : null}</TabPanel>
              <TabPanel tab="vae">{modelTab === 'vae' ? <ComicVae /> : null}</TabPanel>
              <TabPanel tab="lora">{modelTab === 'lora' ? <ComicLoras baseModels={currentModel.data?.items?.map(item => item.id)} current={currentModel.data?.current ?? modelVersion} /> : null}</TabPanel>
            </div>
          </PageFrame></TabsScope>
        );
}
