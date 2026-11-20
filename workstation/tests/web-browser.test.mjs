import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const base=process.env.WS_TEST_URL || 'http://127.0.0.1:3000';
const evidence='tests/review-evidence/web-migration';
mkdirSync(evidence,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url());});
try {
 const ping=await fetch(base+'/api/ping');assert.equal(ping.status,200);assert.equal((await ping.json()).ok,true);
 const denied=await fetch(base+'/api/config',{method:'PUT',headers:{origin:'https://untrusted.example','content-type':'application/json'},body:'{}'});assert.equal(denied.status,403);
 const obsolete=await fetch(base+'/api/restart',{method:'POST'});assert.equal(obsolete.status,410);
 for(const path of ['/comic','/dub','/script','/models','/loras','/config','/jobs','/prompts']) {
  const response=await fetch(base+'/api'+path);assert.equal(response.status,200,path);await response.json();
 }
 await page.goto(base);await page.getByRole('tab',{name:'概览',exact:true}).waitFor();
 for(const label of ['概览','单次生成','漫画构建','漫画配音','动画生成','脚本构建','云端生成','模型管理','工作站设置','提示词库','动捕','Remix']) {
  const tab=page.getByRole('tab',{name:label,exact:true});await tab.click();
  assert.equal(await tab.getAttribute('aria-selected'),'true');
  await page.waitForTimeout(700);
  await page.screenshot({path:`${evidence}/${label}.png`,fullPage:true});
 }
 await page.getByRole('tab',{name:'工作站设置',exact:true}).click();
 await page.reload();await page.getByRole('tab',{name:'工作站设置',exact:true}).waitFor();
 assert.equal(await page.getByRole('tab',{name:'工作站设置',exact:true}).getAttribute('aria-selected'),'true');
 await page.setViewportSize({width:600,height:900});await page.screenshot({path:`${evidence}/settings-600.png`,fullPage:true});
 const theme=await page.locator('.ws-window').evaluate(e=>({background:getComputedStyle(e).backgroundColor,font:getComputedStyle(e).fontFamily}));
 assert.notEqual(theme.background,'rgba(0, 0, 0, 0)');assert.match(theme.font,/Segoe UI/);
 await page.emulateMedia({colorScheme:'dark'});
 const dark=await page.locator('.ws-window').evaluate(e=>getComputedStyle(e).backgroundColor);
 assert.notEqual(dark,theme.background);assert.notEqual(dark,'rgba(0, 0, 0, 0)');
 await page.screenshot({path:`${evidence}/settings-dark.png`,fullPage:true});
 assert.deepEqual(errors,[]);
 console.log('PASS Web: 9 live read APIs, origin rejection, retired host operation, 12 sections, reload state, light/dark themes, responsive screenshot; console errors=0');
} finally {await browser.close();}
