import assert from 'node:assert/strict';
import {browserFixture} from './browser-fixture.mjs';
const projects=[0,5,10].map((generated,i)=>({name:'p'+i,title:'漫画'+i,generated,panelCount:10,composed:0,pageCount:1,updatedAt:'2026-10-29'}));
await browserFixture(`import React from 'react';import {createRoot} from 'react-dom/client';import ComicIndex from './packages/ui/src/comic/comic-index.tsx';createRoot(document.getElementById('root')).render(<ComicIndex/>);`,[{name:'list-data',setup(b){b.onResolve({filter:/use-domain-resource$/},()=>({path:'data',namespace:'fixture'}));b.onResolve({filter:/comic-new-project$/},()=>({path:'new',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:a.path==='new'?'export default function New(){return null}':`export const useDomainResource=()=>({data:${JSON.stringify(projects)}});`}));}}],async(page,errors)=>{
 await page.getByRole('progressbar').first().waitFor();
 assert.deepEqual(await page.locator('progress').evaluateAll(els=>els.map(e=>({position:e.position,value:e.value,max:e.max,visible:e.getBoundingClientRect().height>0}))),[0,.5,1].map((position,i)=>({position,value:i*5,max:10,visible:true})));
 const cdp=await page.context().newCDPSession(page);const {nodes}=await cdp.send('Accessibility.getFullAXTree');const bars=nodes.filter(n=>n.role?.value==='progressbar');assert.equal(bars.length,3);
 for(let i=0;i<3;i++){assert.equal(bars[i].name.value,'漫画'+i+' 出图进度');assert.equal(bars[i].value.value,i*5);}
 // Native progress rendering must produce different pixels at all three values.
 const shots=[];for(const bar of await page.locator('progress').all())shots.push(await bar.screenshot());assert(!shots[0].equals(shots[1]));assert(!shots[1].equals(shots[2]));
 await page.screenshot({path:'tests/review-evidence/u04-progress.png',fullPage:true});assert.deepEqual(errors,[]);
 console.log('PASS U04: real ComicIndex Progress 0/50/100%; distinct rendered pixels; AX names and values 0/5/10 of 10; console errors=0');
});
