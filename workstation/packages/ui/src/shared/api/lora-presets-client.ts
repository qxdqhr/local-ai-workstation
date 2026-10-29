import { request, invalidate } from './request';
export interface LoraChoice { name:string; trigger?:string; enabled?:boolean; strength_model:number; strength_clip:number }
export interface LoraPreset {id:string;name:string;modelVersion:string;revision:number;note:string;loras:LoraChoice[];usedBy?:string[];issues?:string[]}
export const loraPresetsClient={
 list:async(signal:AbortSignal)=>(await request<{items:LoraPreset[]}>('/lora-presets',{signal})).items,
 save:async(body:unknown)=>{const result=await request<{item:LoraPreset}>('/lora-presets',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});invalidate('models');return result.item;}
};
