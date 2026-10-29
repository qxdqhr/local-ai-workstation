import assert from 'node:assert/strict';
import { build } from 'esbuild';

const state = globalThis.__addressTest = { probes: [], args: [], requests: [] };
const result = await build({
  stdin: { contents: `export * from './packages/core/src/services.ts';
    export * as core from './packages/core/src/comfy.ts';
    export * as comic from './packages/core/src/comic/comfy.ts';`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm',
  plugins: [{ name: 'os-io', setup(b) {
    b.onResolve({filter: /^fs$/}, () => ({path:'fs',namespace:'fixture'}));
    b.onResolve({filter: /\/(config|paths|proc)\.ts$/}, a => ({path: a.path.split('/').at(-1), namespace: 'fixture'}));
    b.onLoad({filter: /.*/, namespace: 'fixture'}, a => ({contents: {
      'fs': `export default {readFileSync(){throw Error('absent')},mkdirSync(){},writeFileSync(){}};`,
      'config.ts': `export const configuredServices=()=>({comfyui:{port:18188}}); export const configuredDevice=()=> 'cpu';`,
      'paths.ts': `export const PATHS={logsDir:'unused',comfy:'unused'}; export const localAiRoot=()=>'';`,
      'proc.ts': `const s=globalThis.__addressTest; export const baseEnv=()=>({}); export const resolveUserPython=()=>'';
        export async function portOpen(p){s.probes.push(p); return p===18188 && s.started;}
        export const listeningPid=async()=>1; export const processImage=()=>''; export const killPid=async()=>{};
        export function spawnService(_,args){s.args=args;s.started=true;return {pid:1};} export const waitForPort=async()=>{};`,
    }[a.path], loader: 'js'}));
  }}],
});
const api = await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const original = globalThis.fetch;
globalThis.fetch = async (url) => {
  state.requests.push(String(url));
  return Response.json(String(url).endsWith('/prompt') ? {prompt_id:'p1'} : {});
};
try {
  await api.startService('comfyui');
  assert.equal(state.args[state.args.indexOf('--port')+1],'18188');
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
} finally {globalThis.fetch=original; delete globalThis.__addressTest;}
