import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const stage=process.argv[2]||'after';
const dir=`tests/review-evidence/${process.env.WS_ROUTES_REVIEW||'routes-design'}/${stage}`;mkdirSync(dir,{recursive:true});
const base=process.env.WS_TEST_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext();const page=await context.newPage();
const report=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const comic=await(await fetch(base+'/api/comic')).json();
const script=await(await fetch(base+'/api/script')).json();
const dub=await(await fetch(base+'/api/dub')).json();
const project=comic.projects?.find(p=>p.name==='miku_luka_earphone')?.name||comic.projects?.[0]?.name;
const cases=[['overview','/'],['jobs','/jobs'],['script','/script'],['comic','/comic'],['dub','/dub'],['animate','/animate'],['mocap','/mocap'],['remix','/remix'],['cloud','/cloud'],['models','/models'],['settings','/settings'],['prompts','/prompts']];
if(project)cases.push(['comic-editor','/comic/'+encodeURIComponent(project)],['animate-editor','/animate/'+encodeURIComponent(project)]);
if(script.scripts?.[0])cases.push(['script-editor','/script/'+encodeURIComponent(script.scripts[0].name)]);
if(dub.projects?.[0])cases.push(['dub-editor','/dub/'+encodeURIComponent(dub.projects[0].name)]);
async function capture(name,width){
 await page.waitForTimeout(250);
 const facts=await page.evaluate(()=>{
  const root=document.querySelector('.ws-section:not([hidden])')||document.body;
  const nodes=[...root.querySelectorAll('*')].filter(e=>e.getClientRects().length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
  return {sizes:[...new Set(nodes.map(e=>parseFloat(getComputedStyle(e).fontSize)))].sort((a,b)=>a-b),overflow:document.documentElement.scrollWidth>innerWidth};
 });
 await page.screenshot({path:`${dir}/${name}-${width}.png`});report.push({name,width,...facts});
}
try{
 for(const width of [1440]){
  await page.setViewportSize({width,height:960});
  for(const [name,route]of cases.filter(([name])=>!process.env.WS_DESIGN_CASE||process.env.WS_DESIGN_CASE===name)){
   await page.goto(base+'/#/ws'+route);await page.getByRole('tablist',{name:'工作站分区'}).waitFor();await page.waitForTimeout(700);
   if(name==='animate-editor')await page.getByRole('tablist',{name:'动画生成分区'}).waitFor({timeout:30000});
   await capture(name,width);
   if(stage==='after'&&name==='overview'){
    assert.equal(await page.getByRole('navigation',{name:'开始制作'}).count(),0);
    const summaries=page.locator('summary[aria-label$="技术路线"]');assert.equal(await summaries.count(),5);
    for(let i=0;i<5;i++){const summary=summaries.nth(i);assert.equal(await summary.locator('..').getAttribute('open'),null);await summary.click();assert.notEqual(await summary.locator('..').getAttribute('open'),null);}
    await capture('overview-expanded',width);
    const colors=await summaries.first().evaluate(e=>({parent:getComputedStyle(e).backgroundColor,child:getComputedStyle(e.parentElement.lastElementChild).backgroundColor}));
    assert.notEqual(colors.parent,colors.child,'parent and child backgrounds must be distinct');
    for(let i=0;i<5;i++)await summaries.nth(i).click();
   }
   const groups=page.locator('.ws-section:not([hidden]) [role=tablist]:visible');
   // Visit each existing read-only tab. Generation, save and delete controls are never clicked.
   for(let g=0;g<await groups.count();g++){
    const tabs=groups.nth(g).getByRole('tab');const count=await tabs.count();
    for(let t=0;t<count;t++){const tab=tabs.nth(t);if(!await tab.isVisible()||await tab.isDisabled())continue;await tab.click();await capture(`${name}-tab-${g}-${t}`,width);}
   }
  }
 }
 writeFileSync(`${dir}/report${process.env.WS_DESIGN_CASE?'-'+process.env.WS_DESIGN_CASE:''}.json`,JSON.stringify({cases:report,errors},null,2));
 if(stage==='after'){
  assert.deepEqual(errors,[]);
  assert.deepEqual(report.filter(r=>r.overflow),[],'page overflow');
  assert.deepEqual(report.filter(r=>r.sizes.some(n=>n<12)||r.sizes.length>4),[],'type scale');
 }
 console.log(`routes-design ${stage}: ${report.length} states; overflow=${report.filter(r=>r.overflow).length}; console errors=${errors.length}`);
}finally{await browser.close();}
