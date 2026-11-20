import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {browserFixture} from './browser-fixture.mjs';
const css=execFileSync(process.execPath,['node_modules/@tailwindcss/cli/dist/index.mjs','-i','packages/plugin/src/client/styles.css','--minify'],{encoding:'utf8'});
await browserFixture(`import React from 'react';import {createRoot} from 'react-dom/client';import {WorkstationApp} from './packages/ui/src/app/workstation-app';window.mount=()=>createRoot(document.getElementById('root')).render(<div style={{height:'100vh'}}><WorkstationApp/></div>);`,[{name:'sections',setup(b){b.onResolve({filter:/\/section-route$/},()=>({path:'sections',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({loader:'tsx',resolveDir:process.cwd(),contents:`export function SectionRoute(){return <p>Static section</p>}`}));}}],async(page,errors)=>{
 const ids=['comfyui','indextts','indextts-worker','rvc','uvr','gptsovits','lyricgrid'];
 const labels=['ComfyUI','IndexTTS 页面','IndexTTS 心跳','RVC','UVR5','GPT-SoVITS','词格工具'];
 const ports=[8188,7860,7861,7865,9873,9874,3100];
 let services=ids.map((id,i)=>({id,label:labels[i],port:ports[i],url:i===2?null:`http://127.0.0.1:${ports[i]}`,listening:false,ready:false,gpu:true,owned:false,pinned:false}));
 let finish; let fail=true; let starts=0; let reads=0;
 await page.route('http://127.0.0.1:8188/**',r=>r.fulfill({contentType:'text/html',body:'<h1>Service Web UI</h1>'}));
 await page.route('**/api/**',async r=>{
   const path=new URL(r.request().url()).pathname;
   if(path.endsWith('/services/comfyui/start')){starts++;await new Promise(resolve=>{finish=resolve});if(fail)return r.fulfill({json:{ok:false,error:'GPU busy: another task owns the device'}});services=services.map(s=>s.id==='comfyui'?{...s,listening:true,ready:false}:s);return r.fulfill({json:{ok:true,services}});}
   if(path.endsWith('/services')){reads++;return r.fulfill({json:{ok:true,root:'fixture',services}});}
   return r.fulfill({json:{ok:true,jobs:[]}});
 });
 await page.addStyleTag({content:css});
 await page.evaluate(()=>{location.hash='#/service/comfyui';window.mount()});
 const panel=page.locator('#ws-section-panel-service-comfyui');
 await panel.getByRole('button',{name:'启动',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>location.hash),'#/service/comfyui');
 assert.match(await panel.textContent(),/服务尚未运行.*端口 8188/s);
 assert.deepEqual(await page.getByRole('tab').evaluateAll(es=>es.map(e=>e.id)),['hub','jobs','schedule','script','comic','dub','animate','publish','mocap','remix','research','cloud','models','settings','meishi','characters','prompts',...ids.filter(id=>id!=='indextts-worker').map(id=>'service-'+id)].map(id=>'ws-section-'+id));
 await page.screenshot({path:'tests/review-evidence/runtime-tabs-stopped.png',fullPage:true});
 console.log('PASS a/b: direct stopped hash retained; start and port visible; nine static tabs then SERVICES order; worker excluded');
 await panel.getByRole('button',{name:'启动',exact:true}).click();
 await panel.getByRole('button',{name:'启动中',exact:true}).waitFor();
 assert(await panel.getByRole('button',{name:'启动中',exact:true}).isDisabled());
 await page.screenshot({path:'tests/review-evidence/runtime-tabs-starting.png',fullPage:true});
 finish(); await panel.getByRole('alert').waitFor();assert.match(await panel.getByRole('alert').textContent(),/GPU busy/);
 await page.screenshot({path:'tests/review-evidence/runtime-tabs-error.png',fullPage:true});
 fail=false; await panel.getByRole('button',{name:'重试启动',exact:true}).click();
 await panel.getByRole('button',{name:'启动中',exact:true}).waitFor();finish();
 await panel.getByText(/服务启动中.*端口 8188 已打开/).waitFor();
 assert.equal(await panel.locator('iframe').count(),0,'listening 但 ready=false 时不应挂 iframe');
 services=services.map(s=>s.id==='comfyui'?{...s,ready:true}:s);
 await page.waitForTimeout(2500);
 const frame=panel.locator('iframe');await frame.waitFor();
 assert.equal(await frame.getAttribute('src'),'http://127.0.0.1:8188');assert.equal(await frame.getAttribute('title'),'ComfyUI');assert.equal(starts,2);
 await page.screenshot({path:'tests/review-evidence/runtime-tabs-running.png',fullPage:true});
 console.log('PASS c/d: start disabled while pending; readable failure and retry; ready gate then iframe URL/title');
 const node=await frame.elementHandle();
 await page.locator('#ws-section-settings').click();await page.locator('#ws-section-service-comfyui').click();
 assert(await frame.evaluate((el,previous)=>el===previous,node));
 // Every service must show its own document, fill the panel, and retain its instance.
 services=services.map(s=>({...s,listening:true,ready:true}));
 for (const service of services.filter(s=>s.url)) {
   await page.route(service.url+'/**',r=>r.fulfill({contentType:'text/html',body:`<h1>${service.id} Web UI</h1>`}));
 }
 await page.waitForTimeout(3500);
 const retained=[];
 for (const service of services.filter(s=>s.url)) {
   await page.locator('#ws-section-service-'+service.id).click();
   const active=page.locator('#ws-section-panel-service-'+service.id);
   const embedded=active.locator('iframe');
   await embedded.waitFor();
   assert.equal(await embedded.getAttribute('src'),service.url);
   // Reload ComfyUI after replacing its earlier response fixture.
   if(service.id==='comfyui')await active.getByRole('button',{name:'刷新',exact:true}).click();
   await active.frameLocator('iframe').getByRole('heading',{name:service.id+' Web UI',exact:true}).waitFor();
   const box=await embedded.boundingBox();assert(box.height>600);assert(box.width>600);
   assert.equal(await page.locator('section[role=tabpanel]:visible').count(),1);
   retained.push([service.id,await embedded.elementHandle()]);
 }
 for (const [id,handle] of retained) {
   await page.locator('#ws-section-service-'+id).click();
   assert(await page.locator('#ws-section-panel-service-'+id+' iframe').evaluate((el,previous)=>el===previous,handle));
 }
 console.log('PASS all five WebUIs: exact service document, full-height viewport, one visible panel, independent retained iframe instances');
 await page.locator('#ws-section-settings').click();services=services.map(s=>({...s,listening:false,ready:false}));
 await page.waitForFunction(()=>!document.querySelector('#ws-section-panel-service-comfyui iframe'));
 assert.equal(await node.evaluate(el=>el.isConnected),false);
 await page.locator('#ws-section-service-comfyui').click();await panel.getByRole('button',{name:'启动',exact:true}).waitFor();
 assert.equal(await page.getByRole('tab').count(),23);assert(reads>=2);
 await page.screenshot({path:'tests/review-evidence/runtime-tabs-stopped-again.png',fullPage:true});
 assert.deepEqual(errors,[]);
 console.log('PASS e/f: same iframe DOM node across section switches; poll destroys stopped iframe even while hidden; tab and start remain; console errors=0');
});