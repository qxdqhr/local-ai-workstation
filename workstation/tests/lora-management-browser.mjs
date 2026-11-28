import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { configureCore, resetCoreConfig } from '../packages/core/src/config.ts';
import { loraManage } from '../packages/core/src/models/lora-management.ts';
import { lorasGet, loraPreviewGet } from '../packages/core/src/comic/loras-http.ts';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-lora-browser-'));
process.env.LOCAL_AI_HOME = root; process.env.LOCAL_AI_CONFIG = path.join(root, 'config.json'); configureCore({ root, workstation: root });
const dir = path.join(root, 'models/comfyui/loras'); fs.mkdirSync(dir, { recursive: true });
for (const name of ['first.safetensors','second.safetensors']) fs.writeFileSync(path.join(dir, name), 'weights');
const out = path.resolve('packages/plugin/.build/lora-qa'); fs.mkdirSync(out, { recursive: true });
const compiled = await build({ stdin: { contents: `import React from 'react'; import { createRoot } from 'react-dom/client'; import Loras from './packages/ui/src/comic/comic-loras'; import { setApiBase } from './packages/ui/src/api'; setApiBase('/api'); createRoot(document.getElementById('root')).render(<Loras current="SDXL" />);`, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, write: false, format: 'iife', jsx: 'automatic' });
const css = JSON.parse(fs.readFileSync('packages/plugin/.build/styles.ts', 'utf8').replace(/^export const STYLESHEET = /, '').trim().replace(/;$/, ''));
let jobPhase = 'downloading', starts = 0;
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') { res.setHeader('content-type','text/html; charset=utf-8'); res.end('<!doctype html><html><head><link rel="stylesheet" href="/style.css"></head><body style="margin:0"><div id="root" class="ws-window ws-app ws-scope ws-legacy font-ws-sans text-ws-text" style="padding:12px"></div><script src="/app.js"></script></body></html>'); return; }
    if (url.pathname === '/app.js') { res.setHeader('content-type','text/javascript'); res.end(compiled.outputFiles[0].contents); return; }
    if (url.pathname === '/style.css') { res.setHeader('content-type','text/css'); res.end(css); return; }
    const route = url.pathname.replace(/^\/api/,'');
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET','HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    let response;
    if (route === '/loras/import' || route === '/loras/import/job-1') {
      if (route === '/loras/import') starts++;
      response = Response.json({ ok: true, job: { id: 'job-1', url: 'https://civitai.com/models/1', phase: jobPhase, bytes: 1, totalBytes: 2, name: 'imported.safetensors', result: { name: 'imported.safetensors' } } });
    } else if (route === '/loras' && req.method === 'GET') response = lorasGet();
    else if (route.startsWith('/loras/preview/')) response = loraPreviewGet(decodeURIComponent(route.slice('/loras/preview/'.length)));
    else response = await loraManage(request, route);
    response ??= Response.json({ error: 'Not found' }, { status: 404 });
    res.statusCode=response.status; response.headers.forEach((v,k)=>res.setHeader(k,v)); res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) { res.statusCode = 500; res.end(JSON.stringify({ error: String(error) })); }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }); const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const base = `http://127.0.0.1:${server.address().port}`;
const button = (name, scope=page) => scope.getByRole('button',{name,exact:true});
const text = key => page.getByText(key,{exact:true});
try {
  await page.goto(base); await page.locator('article').first().waitFor(); assert.equal(await page.locator('article').count(),2);
  await button('\u7f16\u8f91',page.locator('article').first()).click();
  const drawer=page.locator('dialog[open]');
  await drawer.getByLabel('\u663e\u793a\u540d',{exact:true}).fill('Edited label');
  await drawer.getByLabel('\u7c7b\u578b',{exact:true}).selectOption('slider');
  await drawer.getByLabel('\u89e6\u53d1\u8bcd',{exact:true}).fill('new trigger');
  await button('\u4fdd\u5b58',drawer).click(); await drawer.waitFor({state:'hidden'});
  await page.reload(); await text('Edited label').waitFor();
  const edited = page.locator('article').filter({has: page.getByRole('heading',{name:'Edited label'})});
  await button('\u5220\u9664\u767b\u8bb0',edited).click(); await button('\u5220\u9664\u767b\u8bb0',page.locator('dialog[open]')).click(); await page.locator('dialog[open]').waitFor({state:'hidden'});
  assert.equal(fs.existsSync(path.join(dir,'first.safetensors')),true); assert.equal(await page.locator('article').count(),1);
  await button('\u65b0\u5efa').click(); await page.locator('dialog[open]').getByLabel('\u6587\u4ef6\u540d',{exact:true}).fill('first.safetensors'); await button('\u4fdd\u5b58',page.locator('dialog[open]')).click(); await page.locator('dialog[open]').waitFor({state:'hidden'}); assert.equal(await page.locator('article').count(),2);
  await button('\u6279\u91cf').click(); await page.getByLabel('\u6279\u91cf\u6539\u7c7b\u578b',{exact:true}).selectOption('detail'); await button('\u6279\u91cf\u6539\u7c7b\u578b').click(); await page.waitForFunction(()=>document.querySelectorAll('article').length===2 && [...document.querySelectorAll('article')].every(e=>e.textContent.includes('\u7ec6\u8282')));
  await page.getByLabel('\u7c7b\u578b',{exact:true}).first().selectOption('detail'); await page.getByLabel('\u6392\u5e8f',{exact:true}).selectOption('updatedAt'); await page.getByLabel('\u7f51\u683c / \u5217\u8868',{exact:true}).selectOption('list');
  await page.reload(); await page.locator('article').first().waitFor(); assert.equal(await page.getByLabel('\u7c7b\u578b',{exact:true}).first().inputValue(),'detail');assert.equal(await page.getByLabel('\u7f51\u683c / \u5217\u8868',{exact:true}).inputValue(),'list');
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'narrow list overflow'); await page.screenshot({path:path.join(out,'mobile-list.png'),fullPage:true});
  await button('\u7f16\u8f91',page.locator('article').first()).click();assert.ok(await drawer.evaluate(el=>el.scrollWidth<=el.clientWidth),'drawer overflow');
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {})))); await page.screenshot({path:path.join(out,'mobile-drawer.png'),fullPage:true});
  for(let i=0;i<30;i++){await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>!!document.activeElement.closest('dialog[open]')),'focus escaped modal');}
  await page.keyboard.press('Escape');await drawer.waitFor({state:'hidden'});
  await page.setViewportSize({width:1280,height:900});await page.getByLabel('\u7f51\u683c / \u5217\u8868',{exact:true}).selectOption('grid');await page.screenshot({path:path.join(out,'desktop-grid.png'),fullPage:true});
  // Download continues to be observed when the new-entry drawer is closed.
  await button('\u65b0\u5efa').click(); await page.getByRole('tab',{name:'Civitai \u94fe\u63a5'}).click();await page.getByLabel('Civitai \u6a21\u578b\u94fe\u63a5').fill('https://civitai.com/models/1');await button('\u6821\u9a8c\u5e76\u4e0b\u8f7d',drawer).click();await page.waitForFunction(()=>sessionStorage.getItem('ws-lora-import')==='job-1');await page.keyboard.press('Escape');jobPhase='completed';await page.waitForFunction(()=>!sessionStorage.getItem('ws-lora-import'));assert.equal(starts,1);
  await button('\u7f16\u8f91',page.locator('article').first()).click();await button('\u5220\u9664\u767b\u8bb0\u5e76\u5220\u9664\u6587\u4ef6',drawer).click();const confirm=page.locator('dialog[open]').last();await button('\u5220\u9664\u767b\u8bb0\u5e76\u5220\u9664\u6587\u4ef6',confirm).click();await confirm.waitFor({state:'hidden'});assert.ok(fs.existsSync(path.join(root,'work/loras/_trash')));
  assert.deepEqual(errors,[]);console.log('Browser QA passed: edit persistence, unregister keeps file, create local, bulk kind, filter/sort/view persistence, 390px layout, focus trap/Escape, background import, purge to trash.');
} finally {await browser.close();await new Promise(resolve=>server.close(resolve));resetCoreConfig();fs.rmSync(root,{recursive:true,force:true});}
