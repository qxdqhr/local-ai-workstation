import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const settings={version:1,root:'D:/fixture',workstation:'D:/fixture/workstation',device:'cpu',services:{comfyui:{port:18188,enabled:true}},download:{proxy:'',hfEndpoint:'https://example.com',concurrency:2},ui:{locale:'zh'}};
const bundle=await build({stdin:{contents:`import React from 'react'; import {createRoot} from 'react-dom/client';
  import SettingsPage from './packages/ui/src/settings-page.tsx'; import {CloudIndex} from './packages/ui/src/cloud/cloud-index.tsx';
  import {Field,Input,Textarea,Select} from './packages/ui/src/primitives.tsx';
  createRoot(document.getElementById('root')).render(<><section id="settings"><SettingsPage/></section><section id="cloud"><CloudIndex/></section>
  <section id="controls"><p id="external-description">External description</p><Field label="Explicit input" htmlFor="explicit" hint="Helpful hint" error="Required value"><Input aria-describedby="external-description"/></Field>
  <Field label="Repeated"><Input/></Field><Field label="Repeated"><Input/></Field>
  <Field label="Select choice"><Select><option>One</option></Select></Field><Field label="Notes"><Textarea/></Field></section></>);`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',
  plugins:[{name:'read-only-settings',setup(b){
    b.onResolve({filter:/use-domain-resource$/},()=>({path:'resource',namespace:'fixture'}));
    b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`const initial=${JSON.stringify({settings,issues:[{field:'root',level:'error',message:'Root unavailable'}]})}; export const useDomainResource=(loader,domain)=>({data:domain==='settings' && loader.name==='load'?initial:null,refresh(){},loading:false});`,loader:'js'}));
  }}]});
const server=http.createServer((req,res)=>{res.setHeader('Content-Type',req.url==='/app.js'?'application/javascript':'text/html; charset=utf-8');res.end(req.url==='/app.js'?bundle.outputFiles[0].text:'<!doctype html><html><head><style>.hidden{display:none}</style></head><body><div id="root"></div><script src="/app.js"></script></body></html>');});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});const page=await browser.newPage();const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const cdp=await page.context().newCDPSession(page);
const axNode=async(name)=>{const {nodes}=await cdp.send('Accessibility.getFullAXTree');return nodes.find(n=>n.name?.value===name && ['textbox','spinbutton','combobox'].includes(n.role?.value));};
const labelsFocus=async(section)=>{
  for(const label of await section.locator('label[for]').all()){
    if(!await label.isVisible())continue;
    await label.click();
    assert.equal(await label.evaluate(e=>e.control===document.activeElement),true,await label.textContent());
    const id=await label.getAttribute('for');assert.equal(await page.locator('[id]').evaluateAll((els,id)=>els.filter(e=>e.id===id).length,id),1);
  }
};
try {
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await labelsFocus(page.locator('#settings'));await labelsFocus(page.locator('#cloud'));await labelsFocus(page.locator('#controls'));
  const explicit=page.getByRole('textbox',{name:'Explicit input',exact:true});
  assert.equal(await explicit.getAttribute('id'),'explicit');assert.equal(await explicit.getAttribute('aria-invalid'),'true');
  assert.equal(await explicit.getAttribute('aria-describedby'),'external-description explicit-hint explicit-error');
  const explicitAx=await axNode('Explicit input');assert.match(explicitAx.description.value,/External description/);assert.match(explicitAx.description.value,/Helpful hint/);assert.match(explicitAx.description.value,/Required value/);assert.equal(explicitAx.properties.find(p=>p.name==='invalid').value.value,'true');
  assert.equal(await page.getByLabel('Repeated',{exact:true}).count(),2);
  const root=page.locator('#settings').getByRole('textbox',{name:/^根目录/});assert.equal(await root.getAttribute('aria-invalid'),'true');
  const rootAx=await axNode(await root.evaluate(e=>e.labels[0].textContent));assert.match(rootAx.description.value,/Root unavailable/);
  await page.screenshot({path:'tests/review-evidence/u02-settings.png',fullPage:true});
  console.log('PASS U02: Field unique ids, label-click focus, Input/Select/Textarea names; explicit id and existing description preserved; AX name+hint+error+invalid coexist');
  const settingsPage=page.locator('#settings');
  await settingsPage.getByRole('tab',{name:'服务端口'}).click();await labelsFocus(settingsPage);
  assert.equal(await settingsPage.getByRole('spinbutton',{name:'ComfyUI 端口'}).inputValue(),'18188');
  await settingsPage.getByRole('tab',{name:'下载',exact:true}).click();await labelsFocus(settingsPage);
  console.log('PASS U02: real SettingsPage path/download/service-port labels focus their inputs; root issue appears in accessibility description with invalid=true');
  const cloud=page.locator('#cloud');await cloud.getByRole('button',{name:'测连接',exact:true}).click();
  const address=cloud.getByRole('textbox',{name:'ComfyUI 地址',exact:true});assert.equal(await address.getAttribute('aria-invalid'),'true');
  const cloudAx=await axNode('ComfyUI 地址');assert.match(cloudAx.description.value,/先填远端地址/);assert.equal(cloudAx.properties.find(p=>p.name==='invalid').value.value,'true');
  await page.screenshot({path:'tests/review-evidence/u02-cloud-error.png',fullPage:true});
  await address.fill('https://example.com');assert.equal(await address.getAttribute('aria-invalid'),null);
  await cloud.getByRole('button',{name:'展开高级参数',exact:true}).click();await labelsFocus(cloud);
  await page.screenshot({path:'tests/review-evidence/u02-cloud-fields.png',fullPage:true});
  assert.deepEqual(errors,[]);
  console.log('PASS U02: real CloudIndex validation links error+hint+invalid; editing clears invalid; all advanced parameter labels focus inputs; browser console errors=0');
} finally {await browser.close();await new Promise(r=>server.close(r));}
