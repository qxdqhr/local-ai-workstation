import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {browserFixture} from './browser-fixture.mjs';
import assert from 'node:assert/strict';
const css=execFileSync(process.execPath,['node_modules/@tailwindcss/cli/dist/index.mjs','-i','packages/plugin/src/client/styles.css','--minify'],{encoding:'utf8'});
await browserFixture(`import React from 'react';import {createRoot} from 'react-dom/client';import Hub from './packages/ui/src/hub/hub-index';const runtime={services:[],running:0,busy:false,pending:null,root:'fixture',load:async()=>{},act:async()=>{}};createRoot(document.getElementById('root')).render(<div className="ws-app ws-scope" style={{height:'100vh'}}><Hub runtime={runtime}/></div>);`,[],async(page,errors)=>{
 await page.route('**/api/**',r=>r.fulfill({json:{projects:[],scripts:[],summary:{}}}));
 await page.addStyleTag({content:css});
 await page.getByRole('heading',{name:'技术路线与服务',exact:true}).waitFor();
 assert.equal(await page.getByRole('navigation',{name:'开始制作'}).count(),0);
 const groups=page.locator('details.group\\/route');assert.equal(await groups.count(),5);
 for(const label of ['有声漫画','念稿 wav','翻唱','单次生成','有声插帧动画']){
  const summary=page.getByLabel(label+'技术路线',{exact:true});
  const group=summary.locator('..');assert.equal(await group.getAttribute('open'),null);
  await summary.focus();await page.keyboard.press('Enter');assert.notEqual(await group.getAttribute('open'),null);
  assert(await group.locator('article, a').first().isVisible());
  await page.keyboard.press('Enter');assert.equal(await group.getAttribute('open'),null);
 }
 for(const width of [1440,1920]){
  await page.setViewportSize({width,height:1080});
  const bounds=await groups.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return{x:r.x,top:r.top,bottom:r.bottom};}));
  assert(bounds.every((r,i)=>Math.abs(r.x-bounds[0].x)<1&&(!i||r.top>=bounds[i-1].bottom)),'routes must remain in one column');
  await page.screenshot({path:`tests/review-evidence/${process.argv[2]??'ui01'}-${width}.png`,fullPage:true});
 }
 assert.deepEqual(errors,[]);console.log('PASS overview: duplicate navigation removed; five independently collapsible routes; keyboard toggles and child operations visible; console errors=0');
});
