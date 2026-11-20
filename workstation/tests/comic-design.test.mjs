import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const stage=process.argv[2]||'after';const dir=`tests/review-evidence/${process.env.WS_COMIC_REVIEW||'comic-design'}/${stage}`;mkdirSync(dir,{recursive:true});
const base=process.env.WS_TEST_URL||'http://127.0.0.1:3000';
const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();
const errors=[],writes=[],previews=[],states=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).pathname.endsWith('/preview'))previews.push(r.url());else if(!['GET','HEAD','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+r.url());});
async function shot(name,width){
 await page.waitForTimeout(200);
 await page.evaluate(async()=>{
  const images=[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0;});
  await Promise.race([Promise.all(images.map(i=>i.complete?Promise.resolve():new Promise(done=>{i.addEventListener('load',done,{once:true});i.addEventListener('error',done,{once:true});}))),new Promise(done=>setTimeout(done,5000))]);
 });
 await page.screenshot({path:`${dir}/${name}-${width}.png`});const facts=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,primaryVisible:[...document.querySelectorAll('[aria-label="漫画主操作"]')].filter(e=>e.getClientRects().length).every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;})}));states.push({name,width,...facts});
}
try{
 for(const width of [1440,1920]){
  await page.setViewportSize({width,height:1080});await page.goto(base+'/#/ws/comic');
  const create=page.getByRole('button',{name:/新建漫画项目/});await create.waitFor();await shot('list',width);await create.click();await page.getByPlaceholder('my_comic').waitFor();await shot('new-project',width);await page.getByRole('button',{name:'收起',exact:true}).click();
  await page.goto(base+'/#/ws/comic/miku_luka_earphone');
  await page.getByRole('tablist',{name:'左栏分区'}).waitFor({timeout:60000});
  await page.getByRole('tablist',{name:'漫画工作台视图'}).waitFor();
  const left=page.getByRole('tablist',{name:'左栏分区'}).getByRole('tab');const right=page.getByRole('tablist',{name:'漫画工作台视图'}).getByRole('tab');
  for(let i=0;i<await left.count();i++){
   await left.nth(i).click();await shot(`left-${i}`,width);
   if(i===0){const group=page.getByRole('button',{name:/按 LoRA 组合建组/});await group.click();await page.getByRole('dialog',{name:'按 LoRA 组合建组'}).waitFor();await shot('create-group',width);await page.getByRole('dialog',{name:'按 LoRA 组合建组'}).getByRole('button',{name:'取消',exact:true}).click();}
   if(i===2){
    assert.equal(await page.locator('#leftpanel-lora').getByRole('button',{name:'添加 LoRA',exact:true}).count(),0);
    const presets=page.getByRole('combobox',{name:'选择 LoRA 组合'});if(await presets.locator('option').count()>1){await presets.selectOption({index:1});await shot('lora-preset-preview',width);await page.locator('#leftpanel-lora').getByRole('button',{name:'取消',exact:true}).click();}
   }
   if(i===4){
    const expand=page.getByTitle('展开高级操作',{exact:true});if(await expand.count())await expand.click();
    const rerun=page.locator('#leftpanel-actions').getByRole('button',{name:/重跑 \/ 换种子/});assert.equal(await rerun.getAttribute('aria-expanded'),'true');await shot('rerun-options',width);await rerun.click();await rerun.click();
    assert.equal(await page.locator('#leftpanel-actions').getByRole('button',{name:/诊断|校验|漂移/}).count(),0);
   }
  }
  await left.nth(0).click();
  for(let i=0;i<await right.count();i++){await right.nth(i).click();await shot(`view-${i}`,width);}
  await right.nth(0).click();await page.getByRole('button',{name:'全选',exact:true}).click();await shot('panel-selection',width);await page.getByRole('button',{name:'清空选择',exact:true}).click();
  await right.nth(0).click();await page.getByRole('button',{name:/打开第 1 格/}).click();await page.locator('.detail-layout').waitFor();await shot('panel-editor',width);
  await page.getByTitle('回概览',{exact:true}).click();
  const historic=page.locator('.ov-card').filter({has:page.locator('.ov-takes')}).first();
  if(await historic.count()){
   await historic.locator('.ov-thumb').click();const previous=page.getByRole('button',{name:'上一版',exact:true});await previous.waitFor();await previous.click();await shot('panel-history',width);
   const compare=page.getByRole('button',{name:'并排',exact:true});if(await compare.isVisible()){await compare.click();await shot('panel-compare',width);}
  }
  await page.goto(base+'/#/ws/comic/temari_diet_10p');await page.getByRole('tablist',{name:'左栏分区'}).waitFor({timeout:60000});
  const variants=page.getByRole('group',{name:'风格分组',exact:true}).getByRole('button');if(await variants.count()>1){await variants.nth(1).click();await page.waitForFunction(()=>document.querySelector('[role=group][aria-label="风格分组"] button:nth-child(2)')?.getAttribute('aria-current')==='true');await shot('variant-group',width);await page.getByRole('tablist',{name:'漫画工作台视图'}).getByRole('tab').nth(3).click();await shot('variant-matrix',width);}
 }
 writeFileSync(`${dir}/report.json`,JSON.stringify({states,errors,writes,previews},null,2));assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
 if(stage==='after'){assert.deepEqual(states.filter(s=>s.overflow),[]);assert.deepEqual(states.filter(s=>!s.primaryVisible),[]);}
 console.log(`PASS comic-design ${stage}: ${states.length} desktop states, console errors=0, project mutations=0, render previews=${previews.length}`);
}finally{await browser.close();}
