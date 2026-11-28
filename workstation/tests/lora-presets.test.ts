import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import test from 'node:test';
import {configureCore,resetCoreConfig} from '../packages/core/src/config.ts';
import {saveLoraPreset,listLoraPresets,presetIssues,loraPresetUsage} from '../packages/core/src/comic/lora-presets.ts';
import {createRuns,resolveView} from '../packages/core/src/comic/views.ts';
import {resolveLoras} from '../packages/core/src/comic/compile.ts';
test('presets preserve run snapshots, source group, triggers, revisions and compatibility',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ws-lora-presets-'));const home=process.env.LOCAL_AI_HOME,config=process.env.LOCAL_AI_CONFIG;
 process.env.LOCAL_AI_HOME=root;process.env.LOCAL_AI_CONFIG=path.join(root,'config.json');configureCore({root,workstation:path.join(root,'workstation')});
 try{
 const assets=path.join(root,'models/comfyui/loras');fs.mkdirSync(assets,{recursive:true});fs.writeFileSync(path.join(assets,'a.safetensors'),'fixture');
 const scripts=path.join(root,'scripts/comic');fs.mkdirSync(scripts,{recursive:true});fs.writeFileSync(path.join(scripts,'loras.json'),JSON.stringify({items:{'a.safetensors':{baseModels:['base-v1'],trigger:'trigger_a'}}}));
 const p=saveLoraPreset({name:'组合 A',modelVersion:'base-v1',loras:[{name:'a.safetensors',strength_model:0.7,strength_clip:0.6}]});assert.equal(p.loras[0].trigger,'trigger_a');assert.deepEqual(presetIssues(p),[]);
 const dir=path.join(root,'projects/comic/demo');fs.mkdirSync(dir,{recursive:true});const base={title:'Demo',modelVersion:'base-v1',character_tag:'x',style_tag:'comic_panel',negative_tag:'panel',seed:42,panels:[{id:'p01',scene:'original',seed:7,dialogue:[]}],pages:[{panels:['p01']}],loras:[]};fs.writeFileSync(path.join(dir,'comic.json'),JSON.stringify(base));fs.writeFileSync(path.join(dir,'layout.json'),JSON.stringify({panel_size:[100,100]}));
 const [run]=createRuns({project:'demo',styles:[],presetIds:[p.id]});const view=resolveView('demo',run.id);const read=()=>JSON.parse(fs.readFileSync(view.specPath,'utf8'));assert.equal(read().style_tag,'comic_panel');assert.equal(read().panels[0].seed,7);assert.deepEqual(read().loras,p.loras);assert.equal(read().loraPreset.revision,1);assert.equal(loraPresetUsage(p.id).length,1);
 const next=saveLoraPreset({...p,loras:[{...p.loras[0],strength_model:0.2}]});assert.equal(next.revision,2);assert.equal(read().loras[0].strength_model,0.7);assert.throws(()=>saveLoraPreset(p),/刷新/);
 const custom=read();custom.panels[0].scene='source run';fs.writeFileSync(view.specPath,JSON.stringify(custom));const [copy]=createRuns({project:'demo',styles:[],copyCurrent:true,sourceRun:run.id});assert.equal(JSON.parse(fs.readFileSync(resolveView('demo',copy.id).specPath,'utf8')).panels[0].scene,'source run');
 assert.throws(()=>createRuns({project:'demo',styles:[],presetIds:['missing']}),/不存在/);
 assert.ok(presetIssues(p,'other').length);fs.unlinkSync(path.join(assets,'a.safetensors'));assert.throws(()=>createRuns({project:'demo',styles:[],presetIds:[p.id]}),/缺失/);assert.equal(listLoraPresets().length,1);
 const lib={model:{version:'base-v1'},lora:{available:[]}} as any;
 const resolved=resolveLoras(lib,{...base,loras:[{...p.loras[0],enabled:false}]} as any,base.panels[0] as any);assert.equal(resolved.loras.length,0);
 }finally{if(home===undefined)delete process.env.LOCAL_AI_HOME;else process.env.LOCAL_AI_HOME=home;if(config===undefined)delete process.env.LOCAL_AI_CONFIG;else process.env.LOCAL_AI_CONFIG=config;resetCoreConfig();if(!path.resolve(root).startsWith(path.resolve(os.tmpdir())+path.sep))throw Error('unsafe cleanup');fs.rmSync(root,{recursive:true,force:true});}
});
