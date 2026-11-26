import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const state = globalThis.__addressTest = { probes: [], args: [], requests: [] };
state.root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-comfy-address-'));
fs.writeFileSync(path.join(state.root, 'output'), 'default output path is unavailable');
const result = await build({
  stdin: { contents: `export * from './packages/core/src/services.ts';
    export * as core from './packages/core/src/comfy.ts';
    export * as comic from './packages/core/src/comic/comfy.ts';`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm',
  plugins: [{ name: 'os-io', setup(b) {
    b.onResolve({filter: /^fs$/}, () => ({path:'fs',namespace:'fixture'}));
    b.onResolve({filter: /\/(config|paths|proc)\.ts$/}, a => ({path: a.path.split('/').at(-1), namespace: 'fixture'}));
    b.onLoad({filter: /.*/, namespace: 'fixture'}, a => ({contents: {
      'fs': `import real from 'node:fs'; export default {...real,readFileSync(){throw Error('absent')},mkdirSync(){},writeFileSync(){}};`,
      'config.ts': `export const configuredServices=()=>({comfyui:{port:18188}}); export const configuredDevice=()=> 'cpu';`,
      'paths.ts': `import path from 'node:path';
        const root=globalThis.__addressTest.root;
        export const PATHS={logsDir:root,comfy:root};
        export const localAiRoot=()=>root;
        export const managedComfyOutputDir=()=>path.join(root,'fallback-output');`,
      'proc.ts': `import { EventEmitter } from 'node:events'; const s=globalThis.__addressTest; export const baseEnv=()=>({}); export const resolveUserPython=()=>'';
        export async function portOpen(p){s.probes.push(p); return p===18188 && s.started;}
        export const listeningPid=async()=>1; export const processImage=()=>''; export const killPid=async()=>{};
        export function spawnService(_,args){
          s.args=args;const child=Object.assign(new EventEmitter(), {pid:1,exitCode:null});
          if(s.failLaunch)queueMicrotask(()=>{child.exitCode=23;child.emit("exit",23);});
          else s.started=true;
          return child;
        } export const waitForPort=async()=>{};`,
    }[a.path], loader: 'js'}));
  }}],
});
const api = await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const original = globalThis.fetch;
globalThis.fetch = async (url) => {
  if (state.failLaunch) throw Error('fixture has no listener');
  state.requests.push(String(url));
  return Response.json(String(url).endsWith('/prompt') ? {prompt_id:'p1'} : {});
};
try {
  state.failLaunch = true;
  await assert.rejects(api.startService('comfyui'), /提前退出（23）/);
  state.failLaunch = false;
  await api.startService('comfyui');
  assert.equal(state.args[state.args.indexOf('--port')+1],'18188');
  assert.equal(state.args[state.args.indexOf('--output-directory')+1],path.join(state.root,'fallback-output'));
  assert.equal(await api.openService('comfyui'), 'http://127.0.0.1:18188');
  assert.equal((await api.serviceViews()).find(s=>s.id==='comfyui').port,18188);
  await api.core.comfyPrompt({},new AbortController().signal);
  await api.comic.comfyAlive();
  await api.comic.comfyLoraNames();
  await api.comic.comfyAlive({baseUrl:'http://test-injection:19188'});
  assert.ok(state.requests.slice(0,-1).every(u=>u.startsWith('http://127.0.0.1:18188/')));
  assert.ok(state.requests.at(-1).startsWith('http://test-injection:19188/'));
  assert.ok(state.probes.includes(18188));
  assert.ok(!state.probes.includes(8188));
  console.log('PASS: ComfyUI 18188: launch --port, open link, service view, probes, core/comic default requests; baseUrl injection retained; 8188 visits=0');
} finally {globalThis.fetch=original; delete globalThis.__addressTest; fs.rmSync(state.root,{recursive:true,force:true});}
