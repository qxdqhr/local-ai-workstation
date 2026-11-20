import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const stage=process.argv[2] || 'after';
const dir=`tests/review-evidence/de-slop/${stage}`;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage();const errors=[];const report=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
 await page.goto(process.env.WS_TEST_URL || 'http://127.0.0.1:3000');
 for(const width of [1440]){
  await page.setViewportSize({width,height:960});
  for(const label of ['概览','工作站设置']){
   await page.getByRole('tab',{name:label,exact:true}).click();await page.waitForTimeout(800);
   await page.screenshot({path:`${dir}/${label}-${width}.png`,fullPage:true});
   const facts=await page.evaluate(()=>{
    const visible=[...document.querySelectorAll('body *')].filter(e=>e.getClientRects().length&&[...e.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim()));
    const sizes=[...new Set(visible.map(e=>Number.parseFloat(getComputedStyle(e).fontSize)))].sort((a,b)=>a-b);
    return {sizes,overflow:document.documentElement.scrollWidth>innerWidth};
   });report.push({width,label,...facts});
   if(stage==='after'){assert(facts.sizes.every(n=>n>=12),JSON.stringify({label,facts}));assert(facts.sizes.length<=4,JSON.stringify({label,facts}));assert.equal(facts.overflow,false);}
  }
 }
 await page.getByRole('tab',{name:'概览',exact:true}).click();
 assert.equal(await page.getByRole('navigation',{name:'开始制作'}).count(),0);
 await page.getByRole('tab',{name:'工作站设置',exact:true}).click();
 assert.equal(await page.getByRole('tab',{name:'工作站设置',exact:true}).getAttribute('aria-selected'),'true');
 assert.deepEqual(errors,[]);
 writeFileSync(`${dir}/report.json`,JSON.stringify(report,null,2));
 console.log(`PASS de-slop ${stage}: desktop overview/settings; navigation works; console errors=0`,report);
}finally{await browser.close();}
