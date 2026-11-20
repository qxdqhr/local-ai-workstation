import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const dir=`tests/review-evidence/comic-subtabs/${process.env.WS_SUBTABS_STAGE||'after'}`;mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();const errors=[],report=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
 for(const width of [1280,1440,1920]){
  await page.setViewportSize({width,height:1080});await page.goto('http://127.0.0.1:3000/#/ws/comic/temari_diet_10p?run='+encodeURIComponent('当前配置-20261029-003244'));
  await page.getByRole('tablist',{name:'左栏分区'}).waitFor({timeout:60000});
  for(const scroll of [0,300,900]){
   await page.evaluate(scroll=>{for(const pane of document.querySelectorAll('.ws-left,.ws-right'))(pane.querySelector('.comic-pane-scroll')||pane).scrollTop=scroll;},scroll);await page.waitForTimeout(150);
   const facts=await page.evaluate(()=>[...document.querySelectorAll('.ws-left,.ws-right')].map(pane=>{const bar=pane.querySelector('[role=tablist]');const p=pane.getBoundingClientRect(),b=bar.getBoundingClientRect();const buttons=[...bar.querySelectorAll('[role=tab]')].map(e=>e.getBoundingClientRect());const content=pane.querySelector('.comic-pane-scroll');return {top:p.top,barTop:b.top,barBottom:b.bottom,rows:[...new Set(buttons.map(r=>Math.round(r.top)))].length,contentTop:content?.getBoundingClientRect().top};}));
   report.push({width,scroll,panes:facts});await page.screenshot({path:`${dir}/${width}-scroll-${scroll}.png`});
   assert(facts.every(p=>Math.abs(p.barTop-p.top)<2),'subtabs must stay at the pane header');
   assert(Math.abs(facts[0].barTop-facts[1].barTop)<2,'left/right subtabs must align');
   assert(facts.every(p=>p.rows===1),'subtabs must not wrap');
   assert(facts.every(p=>p.contentTop>=p.barBottom-1),'content must start below subtabs');
  }
  for(const label of ['左栏分区','漫画工作台视图']){
   const tabs=page.getByRole('tablist',{name:label}).getByRole('tab');for(let i=0;i<await tabs.count();i++){await tabs.nth(i).click();assert.equal(await tabs.nth(i).getAttribute('aria-selected'),'true');}
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS comic subtabs: 3 PC widths × 3 scroll positions; aligned headers, single-row tabs, no content overlap; console errors=0');
}finally{writeFileSync(`${dir}/report.json`,JSON.stringify({report,errors},null,2));await browser.close();}
