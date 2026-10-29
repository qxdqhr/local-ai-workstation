import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const bundle=await build({stdin:{contents:`import React from 'react';
  import {createRoot} from 'react-dom/client';
  import {LoraConfig} from './packages/ui/src/comic/lora-config.tsx';
  createRoot(document.getElementById('root')).render(<React.StrictMode><LoraConfig value={[]} modelVersion="SDXL" onChange={()=>{}}/><button id="outside">Outside</button></React.StrictMode>);`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',
  plugins:[{name:'resource-fixture',setup(b){
    b.onResolve({filter:/use-domain-resource$/},()=>({path:'resource',namespace:'fixture'}));
    b.onResolve({filter:/\/shell$/},()=>({path:'shell',namespace:'fixture'}));
    b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:a.path==='resource'?'export const useDomainResource=()=>({data:[]});':'export const useShell=()=>({navigate(){}});',loader:'js'}));
  }}]});
const server=http.createServer((req,res)=>{res.setHeader('Content-Type',req.url==='/app.js'?'application/javascript':'text/html; charset=utf-8');res.end(req.url==='/app.js'?bundle.outputFiles[0].text:'<!doctype html><html><body><div id="root"></div><script src="/app.js"></script></body></html>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
const page=await browser.newPage();const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const screenshots='tests/review-evidence';fs.mkdirSync(screenshots,{recursive:true});
try {
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.getByRole('button',{name:'添加 LoRA',exact:true}).click();
  const search=page.getByRole('textbox',{name:'搜索 LoRA'});
  assert.equal(await search.evaluate(e=>e===document.activeElement),true);
  await search.pressSequentially('complete search phrase',{delay:10});
  assert.equal(await search.inputValue(),'complete search phrase');
  assert.equal(await search.evaluate(e=>e===document.activeElement),true);
  await page.screenshot({path:`${screenshots}/u01-search.png`});
  console.log('PASS U01: real LoraConfig types complete search phrase through rerenders without losing focus (StrictMode)');
  await search.press('Shift+Tab');
  assert.equal(await page.getByRole('button',{name:'完成选择'}).evaluate(e=>e===document.activeElement),true);
  await page.keyboard.press('Tab');assert.equal(await search.evaluate(e=>e===document.activeElement),true);
  await page.locator('#outside').evaluate(e=>e.focus());assert.equal(await search.evaluate(e=>e===document.activeElement),true);
  await page.screenshot({path:`${screenshots}/u01-trapped.png`});
  console.log('PASS U01: Tab/Shift+Tab wrap inside dialog; external programmatic focus returns inside');
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(),0);
  assert.equal(await page.getByRole('button',{name:'添加 LoRA',exact:true}).evaluate(e=>e===document.activeElement),true);
  await page.screenshot({path:`${screenshots}/u01-restored.png`});
  await page.getByRole('button',{name:'添加 LoRA',exact:true}).click();
  assert.equal(await search.evaluate(e=>e===document.activeElement),true);await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);
  console.log('PASS U01: Escape restores trigger focus; reopening focuses search; browser console errors=0');
} finally {await browser.close();await new Promise(r=>server.close(r));}
