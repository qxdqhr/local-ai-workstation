import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PromptStore } from '../packages/core/src/prompts/store.ts';
import { browserFixture } from './browser-fixture.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'ws-prompt-reuse-'));
const store=new PromptStore(path.join(root,'prompts.json'));
const css=execFileSync(process.execPath,['node_modules/@tailwindcss/cli/dist/index.mjs','-i','packages/plugin/src/client/styles.css','--minify'],{encoding:'utf8'});
const dir='tests/review-evidence/character-prompts';fs.mkdirSync(dir,{recursive:true});
try{
await browserFixture(`import React,{useState} from 'react';import {createRoot} from 'react-dom/client';import {ComicCharacters} from './packages/ui/src/comic/comic-characters';
const base={characterMode:'cast-v1',loraPolicy:'group-only',title:'Project A',character_tag:'hero',style_tag:'ink',negative_tag:'normal',characters:[{id:'hero',name:'Reusable Hero',positive:'red hair, green eyes'}],panels:[{id:'p01',scene:'walking',cast:[]}],pages:[{page:1,panels:['p01']}]};
function App(){const[index,setIndex]=useState(0);const[projects,setProjects]=useState([base,{...base,title:'Project B',characters:[]},{...base,title:'Old project',loraPolicy:undefined,characters:[{...base.characters[0],loras:[{name:'old.safetensors',strength_model:0.7,strength_clip:0.6}]}],panels:[{...base.panels[0],lora_scale:0.5}]}]);return <div className="ws-scope bg-ws-surface p-5"><button onClick={()=>setIndex(0)}>项目 A</button><button onClick={()=>setIndex(1)}>项目 B</button><button onClick={()=>setIndex(2)}>旧配置</button><div className="max-w-[560px]"><ComicCharacters spec={projects[index]} defaultPositive="" onChange={next=>setProjects(p=>p.map((v,i)=>i===index?next:v))}/></div><output aria-label="当前模式">{projects[index].loraPolicy||'legacy'}</output></div>};createRoot(document.getElementById('root')).render(<App/>);`,[],async(page,errors)=>{
 await page.route('**/api/prompts',async route=>{try{const body=route.request().method()==='POST'?route.request().postDataJSON():null;const view=body?store.mutate(body.expected,body.command):store.read();await route.fulfill({json:view});}catch(e){await route.fulfill({status:e.status||400,json:{error:e.message}});}});
 await page.addStyleTag({content:css});await page.setViewportSize({width:1440,height:1080});
 await page.getByRole('button',{name:'存入提示词库',exact:true}).click();await page.getByRole('status').filter({hasText:'已存入提示词库'}).waitFor();
 assert.equal(store.read().library.entries.length,1);assert.equal(store.read().library.entries[0].text,'red hair, green eyes');
 await page.getByRole('button',{name:'项目 B',exact:true}).click();await page.getByRole('button',{name:'从提示词库添加',exact:true}).click();await page.getByRole('combobox',{name:'选择角色提示词'}).selectOption(store.read().library.entries[0].id+':draft');
 await page.screenshot({path:dir+'/import-preview.png'});await page.getByRole('button',{name:'复制提示词到角色',exact:true}).click();
 await page.getByRole('textbox',{name:'角色提示词',exact:true}).waitFor();assert.equal(await page.getByRole('textbox',{name:'角色提示词',exact:true}).inputValue(),'red hair, green eyes');
 assert.equal(store.read().library.copies.length,1);await page.getByRole('textbox',{name:'角色提示词',exact:true}).fill('blue hair');assert.equal(store.read().library.entries[0].text,'red hair, green eyes');
 await page.getByRole('button',{name:'项目 A',exact:true}).click();assert.equal(await page.getByRole('textbox',{name:'角色提示词',exact:true}).inputValue(),'red hair, green eyes');
 assert.equal(await page.getByRole('combobox',{name:/角色 LoRA/}).count(),0);await page.screenshot({path:dir+'/prompt-only.png'});
 await page.getByRole('button',{name:'旧配置',exact:true}).click();await page.getByRole('button',{name:'预览简化配置',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'取消',exact:true}).click();assert.equal(await page.getByLabel('当前模式').textContent(),'legacy');
 await page.getByRole('button',{name:'预览简化配置',exact:true}).click();await page.screenshot({path:dir+'/compatibility-preview.png'});await page.getByRole('button',{name:'使用统一组 LoRA',exact:true}).click();assert.equal(await page.getByLabel('当前模式').textContent(),'group-only');
 assert.deepEqual(errors,[]);console.log('PASS prompt reuse: real disk library save and copy registration; cross-project independent text; no role-model controls; explicit compatibility preview/cancel/apply; console errors=0');
});
}finally{fs.rmSync(root,{recursive:true,force:true});}
