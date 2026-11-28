import { useDomainResource } from '../shared/api/use-domain-resource';
import { modelsClient } from '../shared/api/models-client';
import { loraCatalogClient } from '../shared/api/lora-catalog-client';
import { Select } from '../primitives';
import { PageError } from '../shared/ui/page-feedback';
export function ProjectModelPicker({value,loras,onChange}:{value:string;loras:{name:string;enabled?:boolean}[];onChange:(value:string)=>void}) {
 const models=useDomainResource(modelsClient.list,'models');const catalog=useDomainResource(loraCatalogClient.list,'models');
 const selected=models.data?.items?.find(m=>m.id===value);
 const incompatible=loras.filter(l=>l.enabled!==false).filter(l=>{const a=catalog.data?.find(a=>a.name===l.name);return a&&!a.baseModels.includes('*')&&!a.baseModels.includes(value);});
 return <div className="grid gap-2 border-b border-ws-border pb-4">
 <strong className="text-sm">作用范围：仅当前项目 / 当前风格组底模</strong>
 <Select aria-label="项目底模" value={value} onChange={e=>onChange(e.target.value)}>
 {!models.data?.items?.some(m=>m.id===value)?<option value={value}>{value||'沿用全局默认'}</option>:null}
 {models.data?.items?.map(m=><option key={m.id} value={m.id}>{m.label||m.id} · {m.id}</option>)}
 </Select>
 {selected?<p className="m-0 break-all text-xs text-ws-dim">{selected.checkpoint} · 推荐 {selected.sampling?.steps} 步 / CFG {selected.sampling?.cfg}</p>:null}
 {selected?.files&&Object.values(selected.files).some(v=>!v)?<PageError>该底模所需文件尚未齐全，请到模型管理检查。</PageError>:null}
 {models.error||catalog.error?<PageError>{models.error||catalog.error}</PageError>:null}
 {incompatible.length?<PageError>以下 LoRA 未声明兼容当前底模，请调整组合：{incompatible.map(l=>l.name).join('、')}</PageError>:null}
 <p className="m-0 text-xs leading-relaxed text-ws-dim">切换后请保存，并核对采样与画布参数；不更改全局默认或已有图片。</p>
 </div>;
}
