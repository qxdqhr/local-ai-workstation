import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const stage=process.argv[2]||'after',dir=`tests/review-evidence/script-design/${stage}`;mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();
const errors=[],writes=[],states=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/')&&!['GET','HEAD'].includes(r.method()))writes.push(r.method()+' '+r.url());});
async function shot(name,width){await page.screenshot({path:`${dir}/${name}-${width}.png`});const facts=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,toolbar:[...document.querySelectorAll('[role=tablist][aria-label="漫画脚本的四步"]')].filter(e=>e.getClientRects().length).every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight;})}));states.push({name,width,...facts});}
try{
 for(const width of [1440,1920]){
  await page.setViewportSize({width,height:1080});await page.goto('http://127.0.0.1:3000/#/ws/script');await page.getByRole('heading',{name:'漫画脚本',exact:true}).waitFor();await page.locator('a[href*="miku_luka_earphone"]').first().waitFor();await shot('list',width);
  const create=page.getByRole('button',{name:'新建脚本',exact:true});if(await create.count())await create.click();await page.getByPlaceholder('my_comic').waitFor();await shot('create',width);
  await page.goto('http://127.0.0.1:3000/#/ws/script/miku_luka_earphone');const tabs=page.getByRole('tablist',{name:'漫画脚本的四步'}).getByRole('tab');await tabs.first().waitFor();
  for(let i=0;i<await tabs.count();i++){
   await tabs.nth(i).click();await shot(`step-${i}`,width);
   if(i){const pages=page.getByRole('navigation',{name:'脚本页码'}).getByRole('button');await pages.last().click();await shot(`step-${i}-last`,width);await pages.first().click();}
  }
  await tabs.first().focus();await page.keyboard.press('End');assert.equal(await tabs.last().getAttribute('aria-selected'),'true');await page.keyboard.press('Home');assert.equal(await tabs.first().getAttribute('aria-selected'),'true');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);if(stage==='after'){assert.deepEqual(states.filter(s=>s.overflow),[]);assert(states.every(s=>s.toolbar));}
 console.log(`PASS script-design ${stage}: ${states.length} PC states; all 4 stages, page navigation and keyboard; console errors=0; project mutations=0`);
}finally{writeFileSync(`${dir}/report.json`,JSON.stringify({states,errors,writes},null,2));await browser.close();}
