import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build, transformSync } from 'esbuild';
import vm from 'node:vm';

// Exercise the real SSE handler, replacing unrelated HTTP routes' dependencies.
const source=fs.readFileSync('packages/core/src/comic/http.ts','utf8');
const imports=new Map();
for(const match of source.matchAll(/import (?!type)(?:\{([\s\S]*?)\}) from "(\.[^"]+)";/g)) {
  const names=match[1].split(',').map(n=>n.trim()).filter(n=>n&&!n.startsWith('type '));
  imports.set(match[2],[...new Set([...(imports.get(match[2])??[]),...names])]);
}
let tick;
globalThis.__streamJob={id:'owned',status:'running',events:[],progress:{done:0,total:1}};
const bundled=await build({entryPoints:['packages/core/src/comic/http.ts'],bundle:true,write:false,platform:'node',format:'esm',plugins:[{name:'other-route-io',setup(b){
  b.onResolve({filter:/^\./},a=>imports.has(a.path)?{path:a.path,namespace:'fixture'}:undefined);
  b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:imports.get(a.path).map(n=>`export const ${n}=${n==='getJob'?'()=>globalThis.__streamJob':'()=>{}'};`).join('\n'),loader:'js'}));
}}]});
const savedInterval=globalThis.setInterval,savedClear=globalThis.clearInterval;
globalThis.setInterval=fn=>{tick=fn;return 1;};globalThis.clearInterval=()=>{};
try {
  const api=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
  const response=api.comicJobStream(new Request('http://fixture/stream'),'owned');const reader=response.body.getReader();
  const read=async()=>new TextDecoder().decode((await reader.read()).value);
  assert.match(await read(),/event: job/);
  globalThis.__streamJob.status='cancelling';tick();const cancelling=await read();assert.match(cancelling,/"status":"cancelling"/);assert.ok(!cancelling.includes('event: end'));
  globalThis.__streamJob.status='cancelled';tick();const stopped=await read();assert.match(stopped,/"status":"cancelled"/);
  assert.match(await read(),/event: end/);await reader.cancel();
  console.log('PASS A07 SSE: cancelling emits progress without end; confirmed cancelled emits end');
} finally {globalThis.setInterval=savedInterval;globalThis.clearInterval=savedClear;delete globalThis.__streamJob;}

// Execute the real progress component; distinguish cancelling and unknown copy.
const compiled=transformSync(fs.readFileSync('packages/ui/src/comic/comic-progress.tsx','utf8'),{loader:'tsx',format:'cjs',jsx:'automatic'}).code;
const context={module:{exports:{}},exports:{},require:name=>{assert.equal(name,'react/jsx-runtime');return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};}};
vm.runInNewContext(compiled,context);
const text=tree=>tree==null?'':typeof tree==='object'?Array.isArray(tree)?tree.map(text).join(''):text(tree.props?.children):String(tree);
for(const status of ['cancelling','unknown']) {
  const tree=context.module.exports.default({job:{action:'generate',status,events:[]},progress:{total:1,done:0,avg:0,etaSec:0},onCancel(){}});
  assert.ok(!text(tree).includes('已取消'));assert.ok(!text(tree).includes('失败'));
  assert.match(text(tree),status==='cancelling'?/等待远端停止/:/执行状态未知/);
}
console.log('PASS A07 UI: cancelling and unknown are distinct from cancelled/failed');
