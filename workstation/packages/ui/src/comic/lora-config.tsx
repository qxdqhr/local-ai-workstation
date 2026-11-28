import { useWorkspaceRoute } from '../app/route-context';
import { modelOrigin, modelPresetsHref } from '../app/model-route';
import { api } from '../api';
import { modelsClient } from '../shared/api/models-client';
import { useState } from 'react';
import { Button, Card, Input, Select, Textarea, Dialog } from '../primitives';
import { useShell } from '../shell';

import { useDomainResource } from '../shared/api/use-domain-resource';
import { loraCatalogClient } from '../shared/api/lora-catalog-client';
import { loraPresetsClient, type LoraChoice, type LoraPreset } from '../shared/api/lora-presets-client';
import { PageError, PageLoading, PageEmpty } from '../shared/ui/page-feedback';
export function LoraConfig({value,modelVersion,source,onChange,manageLink=true,scope="project"}:{scope?:"project"|"global";manageLink?:boolean;value:LoraChoice[];modelVersion:string;source?:{id:string;name:string;revision:number};onChange:(value:LoraChoice[],source?:{id:string;name:string;revision:number})=>void}) {
 const shell=useShell();
 const route=useWorkspaceRoute();
 const catalog=useDomainResource(loraCatalogClient.list,'models');const presets=useDomainResource(loraPresetsClient.list,'models');
 const [query,setQuery]=useState('');const [kind,setKind]=useState('all');const [adding,setAdding]=useState(false);const [name,setName]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [candidate,setCandidate]=useState<LoraPreset|null>(null);
 const original=presets.data?.find(p=>p.id===source?.id);
 const changed=original&&JSON.stringify(original.loras)!==JSON.stringify(value);
 const editable=scope==='global';
 function patch(index:number,next:Partial<LoraChoice>){onChange(value.map((l,i)=>i===index?{...l,...next}:l),source);}
 async function save(update=false){setBusy(true);setError('');try{const p=await loraPresetsClient.save({name:update?original?.name:name,modelVersion,loras:value,...(update&&original?{id:original.id,revision:original.revision,note:original.note}:{})});onChange(value,{id:p.id,name:p.name,revision:p.revision});setName('');}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 return <div className="grid gap-4 py-3">
 <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ws-border pb-3"><span className="text-xs text-ws-dim">{scope==="global"?"作用范围：全局公共组合；保存不会自动修改已有项目。":"仅当前项目 / 风格组；不影响公共组合。"}</span>{manageLink?<Button className="shrink-0" onClick={()=>shell.navigate(modelPresetsHref(route))}>管理 LoRA 组合 →</Button>:null}</div>
 <p className="m-0 text-xs text-ws-dim">{source ? '当前快照：'+source.name+' · v'+source.revision+(original?original.revision>source.revision?' · 有新版本可用':changed?' · 组内微调':'':presets.loading?' · 来源读取中':presets.error?' · 来源读取失败':presets.data?' · 来源已删除':' · 来源尚未读取') : scope==='global'?'公共组合配置':'旧自定义快照'}</p>
 {error?<PageError>{error}</PageError>:null}
 {catalog.loading?<PageLoading>读取 LoRA 资产…</PageLoading>:null}
 {presets.loading?<PageLoading>读取 LoRA 组合…</PageLoading>:null}
 {catalog.error?<><PageError>{catalog.error}{catalog.data?'（显示上次成功读取的资产）':''}</PageError><Button onClick={catalog.refresh}>重试资产</Button></>:null}
 {presets.error?<><PageError>{presets.error}{presets.data?'（显示上次成功读取的组合）':''}</PageError><Button onClick={presets.refresh}>重试组合</Button></>:null}
 <Select aria-label="选择 LoRA 组合" value="" onChange={e=>setCandidate(presets.data?.find(p=>p.id===e.target.value)??null)}><option value="">选择组合，查看变化…</option>{presets.data?.map(p=><option key={p.id} value={p.id}>{p.name} · {p.loras.length} 项 · {p.modelVersion}</option>)}</Select>
 {!editable && original && original.revision > (source?.revision??0) ? <Button onClick={()=>setCandidate(original)}>预览并更新公共组合（v{original.revision}）</Button> : null}
 {candidate?<Card title={'应用 '+candidate.name}>
 <p>当前 {value.length} 项 → 组合 {candidate.loras.length} 项；保留画面描述预设和种子。</p>
 <p className="text-xs text-ws-warn">应用将重置当前组的强度和启停微调。其他组不受影响。</p>
 <p>新增：{candidate.loras.filter(l=>!value.some(v=>v.name===l.name)).map(l=>l.name).join('、')||'无'}</p>
 <p>移除：{value.filter(l=>!candidate.loras.some(v=>v.name===l.name)).map(l=>l.name).join('、')||'无'}</p>
 {candidate.loras.map(l=><p key={l.name}>{l.name} · Model {l.strength_model} / CLIP {l.strength_clip}</p>)}
 {candidate.modelVersion!==modelVersion||candidate.issues?.length?<PageError>{candidate.modelVersion!==modelVersion?'组合底模与当前底模不同':candidate.issues?.join('；')}</PageError>:null}
 <Button tone="primary" disabled={candidate.modelVersion!==modelVersion||!!candidate.issues?.length} onClick={()=>{onChange(structuredClone(candidate.loras),{id:candidate.id,name:candidate.name,revision:candidate.revision});setCandidate(null);}}>替换当前配置</Button> <Button onClick={()=>setCandidate(null)}>取消</Button>
 </Card>:null}
 {value.length?value.map((l,index)=>{const asset=catalog.data?.find(a=>a.name===l.name);return <section key={l.name} className="grid gap-3 border-b border-ws-border py-4"><h3 className="m-0 text-sm font-semibold">{asset?.label||l.name}</h3>
 {!catalog.loading&&!catalog.error&&catalog.data ? !asset?.present?<PageError>文件缺失</PageError>:!asset.baseModels.includes('*')&&!asset.baseModels.includes(modelVersion)?<PageError>底模不兼容</PageError>:null : null}
 <div className="flex flex-wrap items-center gap-2"><label className="min-w-[80px] flex-1">Model<Input type="number" min={-4} max={4} step={0.05} value={l.strength_model} onChange={e=>patch(index,{strength_model:Number(e.target.value)})}/></label><label className="min-w-[80px] flex-1">CLIP<Input type="number" min={-4} max={4} step={0.05} value={l.strength_clip} onChange={e=>patch(index,{strength_clip:Number(e.target.value)})}/></label>
 {editable ? <><Button disabled={!index} onClick={()=>{const next=[...value];[next[index-1],next[index]]=[next[index],next[index-1]];onChange(next,source);}}>上移</Button><Button tone="danger" onClick={()=>onChange(value.filter((_,i)=>i!==index),source)}>移除</Button></> : null}</div>
 <label className="flex items-center gap-2"><input type="checkbox" checked={l.enabled!==false} onChange={e=>patch(index,{enabled:e.target.checked})}/>启用</label>{editable ? <label>触发词<Input value={l.trigger??asset?.trigger??''} onChange={e=>patch(index,{trigger:e.target.value})}/></label> : <span className="break-words text-xs text-ws-dim">触发词：{l.trigger??asset?.trigger??'无'}</span>}</section>;}):<p>未使用 LoRA，仅用底模和提示词。</p>}
 {editable ? <Button onClick={()=>setAdding(!adding)}>{adding?'收起资产选择':'添加 LoRA'}</Button> : null}
 {adding?<Dialog open={adding} title="添加 LoRA" onClose={()=>setAdding(false)} footer={<Button onClick={()=>setAdding(false)}>完成选择</Button>}><Input aria-label="搜索 LoRA" placeholder="搜索名称、标签、触发词" value={query} onChange={e=>setQuery(e.target.value)}/><Select aria-label="LoRA 分类" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">全部分类</option>{['style','character','detail','slider','other'].map(k=><option key={k}>{k}</option>)}</Select>
 <p>仅展示文件存在且兼容当前底模的资产。</p><div className="grid max-h-80 gap-2 overflow-auto">{catalog.data?.filter(a=>a.present&&(a.baseModels.includes('*')||a.baseModels.includes(modelVersion))&&(kind==='all'||a.kind===kind)&&[a.name,a.label,a.trigger,a.note].join(' ').toLowerCase().includes(query.toLowerCase())).map(a=><Button key={a.name} className="min-h-20 justify-start gap-3 whitespace-normal text-left" disabled={value.some(l=>l.name===a.name)} onClick={()=>onChange([...value,{name:a.name,trigger:a.trigger??'',enabled:true,strength_model:a.strengthHint?.model??0.8,strength_clip:a.strengthHint?.clip??0.8}],source)}>{a.preview?<img loading="lazy" className="h-16 w-16 rounded object-cover" alt="" src={api('/loras/preview/'+encodeURIComponent(a.name))}/>:null}{a.label||a.name}{value.some(l=>l.name===a.name)?' · 已选':''}</Button>)}</div></Dialog>:null}
 {editable ? <div className="flex items-end gap-2 border-t border-ws-border pt-4"><label className="grid min-w-0 flex-1 gap-1 text-xs text-ws-dim">另存为公共组合<Input placeholder="新组合名称" value={name} onChange={e=>setName(e.target.value)}/></label><Button className="shrink-0" busy={busy} disabled={!name.trim()} onClick={()=>void save()}>另存为组合</Button></div> : !source ? <p className="text-xs text-ws-dim">保留原自定义快照。增删模型请到公共组合管理，或选择一个公共组合替换。</p> : null}
 </div>;
}
export function LoraPresetsPage(){
 const models=useDomainResource(modelsClient.list,'models');
 const shell=useShell();
 const route=useWorkspaceRoute();
 const origin=modelOrigin(route);
 const resource=useDomainResource(loraPresetsClient.list,'models');const [selected,setSelected]=useState<LoraPreset|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 async function save(){if(!selected)return;setBusy(true);setError('');try{setSelected(await loraPresetsClient.save(selected));}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 return <div className="grid gap-3"><div className="flex gap-2"><Button onClick={()=>setSelected({id:'',revision:0,name:'新组合',modelVersion:models.data?.current??'',note:'',loras:[]})}>新建组合</Button><Button onClick={()=>shell.navigate(origin.returnTo)}>{origin.project?'返回漫画项目：'+origin.project:'返回漫画列表'}</Button></div><p>在漫画的 LoRA 页将当前搭配另存为组合；这里维护公共组合。更新不会自动修改已有项目。</p>{error?<PageError>{error}</PageError>:null}{resource.loading?<PageLoading>读取 LoRA 组合…</PageLoading>:null}{resource.error?<><PageError>{resource.error}{resource.data?'（显示上次成功读取的组合）':''}</PageError><Button onClick={resource.refresh}>重试组合</Button></>:null}
 {resource.data?.map(p=><Card key={p.id} title={p.name}><p>{p.modelVersion} · {p.loras.length} 项 · v{p.revision}</p><p>{p.note}</p><p>引用：{p.usedBy?.join('、')||'尚无项目使用'}</p>{p.issues?.length?<PageError>{p.issues.join('；')}</PageError>:null}<Button onClick={()=>setSelected(structuredClone(p))}>编辑组合</Button><Button onClick={()=>setSelected({...structuredClone(p),id:'',revision:0,name:p.name+' 副本'})}>复制组合</Button></Card>)}
 {!resource.loading&&!resource.error&&resource.data?.length===0?<PageEmpty title="还没有组合" action={<Button onClick={()=>setSelected({id:'',revision:0,name:'新组合',modelVersion:models.data?.current??'',note:'',loras:[]})}>创建第一个组合</Button>}>选择底模与 LoRA 后保存，项目可按需选用快照。</PageEmpty>:null}
 {selected?<Card title="编辑公共组合"><Select aria-label="组合底模版本" value={selected.modelVersion} onChange={e=>setSelected({...selected,modelVersion:e.target.value})}><option value="">选择底模版本</option>{models.data?.items?.map(m=><option key={m.id} value={m.id}>{m.label||m.id}</option>)}</Select><Input aria-label="组合名称" value={selected.name} onChange={e=>setSelected({...selected,name:e.target.value})}/><Textarea aria-label="组合说明" value={selected.note} onChange={e=>setSelected({...selected,note:e.target.value})}/><LoraConfig scope="global" manageLink={false} value={selected.loras} modelVersion={selected.modelVersion} onChange={loras=>setSelected({...selected,loras})}/><Button busy={busy} onClick={()=>void save()}>保存公共组合</Button><Button onClick={()=>setSelected(null)}>关闭</Button></Card>:null}
 </div>;
}
