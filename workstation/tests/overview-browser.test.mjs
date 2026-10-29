import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {browserFixture} from './browser-fixture.mjs';
import assert from 'node:assert/strict';
const css=execFileSync(process.execPath,['node_modules/@tailwindcss/cli/dist/index.mjs','-i','packages/plugin/src/client/styles.css','--minify'],{encoding:'utf8'});
await browserFixture(`import React from 'react';import {createRoot} from 'react-dom/client';import Hub from './packages/ui/src/hub/hub-index';const runtime={services:[],running:0,busy:false,pending:null,root:'fixture',load:async()=>{},act:async()=>{}};createRoot(document.getElementById('root')).render(<div className="ws-app ws-scope" style={{height:'100vh'}}><Hub runtime={runtime}/></div>);`,[],async(page,errors)=>{
 await page.route('**/api/**',r=>r.fulfill({json:{projects:[],scripts:[],summary:{}}}));
 await page.addStyleTag({content:css});
 await page.getByRole('navigation',{name:'开始制作'}).waitFor();
 for(const width of [1440,600]){await page.setViewportSize({width,height:900});await page.screenshot({path:`tests/review-evidence/${process.argv[2]??'ui01'}-${width}.png`,fullPage:true});}
 assert(await page.getByRole('navigation',{name:'开始制作'}).evaluate(e=>Boolean(e.compareDocumentPosition(document.querySelector('h2')) & Node.DOCUMENT_POSITION_FOLLOWING)));
 assert.equal(await page.getByRole('navigation',{name:'开始制作'}).getByRole('link').count(),8);
 assert.deepEqual(errors,[]);console.log('PASS overview: eight entry links before technical routes; styled screenshots 1440/600; console errors=0');
});
