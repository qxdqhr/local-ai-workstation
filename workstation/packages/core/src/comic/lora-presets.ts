import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { localAiRoot } from '../config.ts';
import { listLoras } from './loras.ts';
import type { LoraSpec } from './types.ts';
export interface LoraPreset { id:string; name:string; modelVersion:string; revision:number; note:string; /** 适用场景标签（教室/夜景/动作…），挑组合时用于匹配 */ tags?:string[]; loras:LoraSpec[]; updatedAt:string }
function file() { return path.join(localAiRoot(),'scripts','comic','lora-presets.json'); }
export function listLoraPresets(): LoraPreset[] { return fs.existsSync(file()) ? JSON.parse(fs.readFileSync(file(),'utf8')).items : []; }
export function presetIssues(preset:LoraPreset, modelVersion = preset.modelVersion): string[] {
 const catalog=listLoras(); const issues:string[]=[];
 if(modelVersion !== preset.modelVersion) issues.push('组合底模与当前底模不同');
 for(const entry of preset.loras) { const asset=catalog.find(a=>a.name===entry.name); if(!asset?.present) issues.push('文件缺失：'+entry.name); else if(!asset.compatibleWith(modelVersion)) issues.push('底模不兼容：'+entry.name); }
 return issues;
}
export class LoraPresetConflictError extends Error {
  code = 'LORA_PRESET_CONFLICT';
  constructor(message = '已有同名 LoRA 组合') { super(message); }
}

function saveUnlocked(body:unknown):LoraPreset {
 const b=body as Partial<LoraPreset> & { overwrite?: boolean };
 if(!b || typeof b.name!=='string'||!b.name.trim()||b.name.length>80||typeof b.modelVersion!=='string'||!b.modelVersion.trim()||!Array.isArray(b.loras)) throw Error('请填写组合名称、底模和 LoRA');
 const catalog=listLoras();
 const loras=b.loras.map(l=>{if(!l||typeof l.name!=='string'||!l.name||!Number.isFinite(l.strength_model)||!Number.isFinite(l.strength_clip)||Math.abs(l.strength_model)>4||Math.abs(l.strength_clip)>4)throw Error('LoRA 名称或强度不合法');return {name:l.name,strength_model:l.strength_model,strength_clip:l.strength_clip,enabled:l.enabled!==false,trigger:typeof l.trigger==='string'?l.trigger:(catalog.find(a=>a.name===l.name)?.trigger??'')};});
 if(new Set(loras.map(l=>l.name)).size!==loras.length)throw Error('组合含重复 LoRA');
 const presetName=b.name.trim();
 const items=listLoraPresets();
 const byName=items.find(p=>p.name.trim()===presetName);
 const previous=b.id?items.find(p=>p.id===b.id):byName&&b.overwrite?byName:undefined;
 if(b.id&&!items.find(p=>p.id===b.id))throw Error('来源组合已删除，请另存');
 if(!b.id&&byName&&!b.overwrite)throw new LoraPresetConflictError();
 if(previous&&b.revision!==undefined&&b.revision!==previous.revision)throw Error('组合已被修改，请刷新后重试');
 const tags=Array.isArray(b.tags)?b.tags.filter((t):t is string=>typeof t==='string'&&Boolean(t.trim())).map(t=>t.trim()):previous?.tags;
 const next:LoraPreset={id:previous?.id??randomUUID(),name:presetName,modelVersion:b.modelVersion,revision:(previous?.revision??0)+1,note:typeof b.note==='string'?b.note:'',tags,loras,updatedAt:new Date().toISOString()};
 const all=previous?items.map(p=>p.id===next.id?next:p):[...items,next];fs.mkdirSync(path.dirname(file()),{recursive:true});fs.writeFileSync(file()+'.tmp',JSON.stringify({version:1,items:all},null,2));fs.renameSync(file()+'.tmp',file());return next;
}

export function loraPresetUsage(id:string):string[] {
 const root=path.join(localAiRoot(),'projects','comic');if(!fs.existsSync(root))return [];
 const used:string[]=[];
 function inspect(dir:string,label:string){const spec=path.join(dir,'comic.json');if(!fs.existsSync(spec))return;try{if(JSON.parse(fs.readFileSync(spec,'utf8')).loraPreset?.id===id)used.push(label);}catch{}}
 for(const entry of fs.readdirSync(root,{withFileTypes:true})){if(!entry.isDirectory())continue;const dir=path.join(root,entry.name);inspect(dir,entry.name);const runs=path.join(dir,'runs');if(fs.existsSync(runs))for(const run of fs.readdirSync(runs,{withFileTypes:true}))if(run.isDirectory())inspect(path.join(runs,run.name),entry.name+'/'+run.name);}
 return used;
}

export function saveLoraPreset(body:unknown):LoraPreset {
 const target=file();fs.mkdirSync(path.dirname(target),{recursive:true});const lock=target+'.lock';
 let fd:number;try{fd=fs.openSync(lock,'wx');}catch{throw Error('另一窗口正在保存组合，请稍后重试');}
 try{return saveUnlocked(body);}finally{fs.closeSync(fd);fs.rmSync(lock,{force:true});}
}
