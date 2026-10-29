import assert from 'node:assert/strict';
import {browserFixture} from './browser-fixture.mjs';
const settings={version:1,root:'D:/fixture',workstation:'D:/fixture/workstation',device:'cpu',services:{},download:{proxy:'',hfEndpoint:'',concurrency:2},ui:{locale:'zh'}};
await browserFixture(`import React from 'react';import {ShellProvider} from './packages/ui/src/shell.tsx';import {createRoot} from 'react-dom/client';import Settings from './packages/ui/src/settings-page.tsx';import {ModelsPage} from './packages/ui/src/app/models-page.tsx';createRoot(document.getElementById('root')).render(<ShellProvider navigate={()=>{}}><Settings/><ModelsPage/><ModelsPage/></ShellProvider>);`,[{name:'data',setup(b){
 b.onResolve({filter:/use-domain-resource$/},()=>({path:'resource',namespace:'fixture'}));
 b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`export const useDomainResource=(loader,domain)=>({data:domain==='settings'&&loader.name==='load'?${JSON.stringify({settings,issues:[]})}:null,refresh(){},loading:false});`}));
}}],async(page,errors)=>{
 await page.getByRole('tablist').first().waitFor();
 const issues=await page.locator('[role=tab]').evaluateAll(tabs=>tabs.flatMap(t=>{const id=t.getAttribute('aria-controls');const panels=[...document.querySelectorAll('[id]')].filter(p=>p.id===id);return panels.length!==1||panels[0].getAttribute('aria-labelledby')!==t.id?[id]:[]}));assert.deepEqual(issues,[]);
 for(const list of await page.getByRole('tablist').all()){
  const tabs=list.getByRole('tab');await tabs.first().focus();
  for(const [key,index] of [['ArrowRight',1],['End',(await tabs.count())-1],['Home',0],['ArrowLeft',(await tabs.count())-1]]){
   await page.keyboard.press(key);assert.equal(await tabs.nth(index).getAttribute('aria-selected'),'true');assert.equal(await tabs.nth(index).evaluate(e=>e===document.activeElement),true);
   const id=await tabs.nth(index).getAttribute('aria-controls');assert.equal(await page.locator('[role=tabpanel]').evaluateAll((els,id)=>els.find(e=>e.id===id)?.hidden,id),false);
  }
 }
 await page.screenshot({path:'tests/review-evidence/u03-tabs.png',fullPage:true});assert.deepEqual(errors,[]);
 console.log('PASS U03: Settings + two Models instances; every tab controls exactly one panel, reciprocal labelledby; ArrowLeft/Right/Home/End select and focus; console errors=0');
});
