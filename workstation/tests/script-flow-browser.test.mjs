import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {configureCore,resetCoreConfig} from '../packages/core/src/config.ts';
import {createScript,loadScript,scriptOptions} from '../packages/core/src/script/disk.ts';
import {scriptDetailPost} from '../packages/core/src/script/http.ts';
import {browserFixture} from './browser-fixture.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'ws-script-flow-'));configureCore({root,workstation:root});
const dir='tests/review-evidence/script-design/flow';fs.mkdirSync(dir,{recursive:true});
try{
 fs.mkdirSync(path.join(root,'scripts','comic'),{recursive:true});fs.writeFileSync(path.join(root,'scripts','comic','promptlib.json'),JSON.stringify({model:{checkpoint:'base',clip_name:'clip',clip_type:'test',vae:'vae'},sampling:{steps:1,cfg:1,sampler_name:'euler',scheduler:'simple',denoise:1},canvas:{width:512,height:512},character:{hero:'woman, red hair'},style:{ink:'ink style'},negative:{normal:'bad quality'}}));
 createScript('flow');const initial=loadScript('flow');const options=scriptOptions();
 const css=execFileSync(process.execPath,['node_modules/@tailwindcss/cli/dist/index.mjs','-i','packages/plugin/src/client/styles.css','--minify'],{encoding:'utf8'});
 await browserFixture(`import React from 'react';import {createRoot} from 'react-dom/client';import ScriptEditor from './packages/ui/src/script/script-editor';createRoot(document.getElementById('root')).render(<div className="ws-scope flex h-screen flex-col p-5"><ScriptEditor name="flow" initial={${JSON.stringify(initial.script)}} initialHandedOff={false} options={${JSON.stringify(options)}}/></div>);`,[],async(page,errors)=>{
  await page.route('**/api/script/flow',async route=>{const response=await scriptDetailPost(new Request('http://local/script/flow',{method:'POST',headers:{'content-type':'application/json'},body:route.request().postData()}), 'flow');await route.fulfill({status:response.status,json:await response.json()});});
  await page.addStyleTag({content:css});await page.setViewportSize({width:1440,height:1080});
  const tab=name=>page.getByRole('tablist',{name:'漫画脚本的四步'}).getByRole('tab',{name:new RegExp(name)});
  await tab('大纲').click();assert(await page.getByRole('button',{name:'先确认主题',exact:true}).isDisabled());await tab('主题').click();
  await page.locator('#script-panel-theme textarea').fill('两位朋友在公园散步的日常故事');await page.locator('#script-panel-theme input[type=checkbox]').first().check();await page.locator('#script-panel-theme select').first().selectOption('ink');
  await page.getByRole('button',{name:'保存',exact:true}).click();await page.getByRole('status').filter({hasText:'已保存'}).waitFor();assert.equal(loadScript('flow').script.theme,'两位朋友在公园散步的日常故事');
  await page.getByRole('button',{name:'确认主题',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#script-tab-outline')?.getAttribute('aria-selected')==='true');
  await page.getByLabel('标题',{exact:true}).fill('公园日常');await page.getByLabel('一句提要',{exact:true}).fill('朋友在公园相遇并散步');await page.screenshot({path:dir+'/outline.png'});await page.getByRole('button',{name:'确认大纲',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#script-tab-plot')?.getAttribute('aria-selected')==='true');
  await page.getByLabel('剧情',{exact:true}).fill('朋友在公园门口相遇，一起沿树荫小路散步。');await page.getByRole('button',{name:'确认每页剧情',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#script-tab-prompts')?.getAttribute('aria-selected')==='true');
  const scenes=page.locator('#script-panel-prompts textarea');await scenes.nth(0).fill('woman standing near a park entrance');await scenes.nth(1).fill('woman walking along a tree lined path');await page.getByRole('button',{name:'确认提示词并交接',exact:true}).click();await page.getByRole('status').filter({hasText:'已交接给漫画构建'}).waitFor();
  const saved=loadScript('flow');assert(saved.handedOff && Object.values(saved.script.confirmed).every(Boolean));const comic=JSON.parse(fs.readFileSync(path.join(root,'projects','comic','flow','comic.json'),'utf8'));assert.equal(comic.panels[0].scene,'woman standing near a park entrance');assert.equal(comic.panels[1].scene,'woman walking along a tree lined path');
  await page.screenshot({path:dir+'/handoff.png'});assert.deepEqual(errors,[]);console.log('PASS script flow: real disk save; stage prerequisites; all four confirmations; real comic handoff; console errors=0; isolated temporary project');
 });
}finally{resetCoreConfig();fs.rmSync(root,{recursive:true,force:true});}
