import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-gpu-lease-'));
const ref = path.join(root, 'ref.wav');
fs.writeFileSync(ref, 'reference');
const state = globalThis.__leaseTest = { root, ref, ports: new Map(), killed: [], nextPid: 100, probes: 0, runs: [], jobs: [] };
const defs = { comfyui:8188, indextts:7860, 'indextts-worker':7861, rvc:7865, uvr:9873, gptsovits:9874 };
state.defs = defs;
state.Child = EventEmitter;
state.children = new Map();
const fixtures = {
  config: `export const configuredDevice=()=> 'cpu'; export const configuredServices=()=>Object.fromEntries(Object.entries(s.defs).map(([id,port])=>[id,{port,enabled:true}])); export const localAiRoot=()=>s.root; export const workstationRoot=()=>s.root;`,
  paths: `export const PATHS={logsDir:s.root,ffmpegDir:s.root,comfy:s.root,gptsovits:s.root,gptsovitsPython:process.execPath}; export const localAiRoot=()=>s.root; export const managedComfyOutputDir=()=>s.root+'/fallback-output'; export function jobWorkDir(){return s.root;} export function jobDir(){return s.root;}`,
  'comic-paths': `export const COMIC_PATHS={scripts:s.root,promptLib:s.root,renderer:s.root,projects:s.root}; export const localAiRoot=()=>s.root; export function resolveSpecPath(){return s.root;} export function panelsDir(){return s.root;} export function pagesDir(){return s.root;} export function specDir(){return s.root;} export function comicProjectDir(){return s.root;} export function fixesPath(){return s.root;} export function takeDir(){return s.root;} export function takeFile(){return s.root;} export function promptDumpFile(){return s.root;} export function panelFile(){return s.root;} export function pythonCandidates(){return [process.execPath];} export function firstExistingFont(){return '';}`,
  proc: `export class Cancelled extends Error {}
    export async function runCommand(){ throw new Error('runCommand 不该在夹具里被调用'); }
    export const baseEnv=()=>({}); export const resolveUserPython=()=>process.execPath;
    export async function portOpen(port) {s.probes++; if(s.probeWait) await s.probeWait; return s.ports.has(port);}
    export async function listeningPid(port) {return s.ports.get(port);}
    export function spawnService(exe,args) {const port=Number(args[args.indexOf(args.includes('--port')?'--port':'-p')+1]); const pid=++s.nextPid; s.ports.set(port,pid); const child=Object.assign(new s.Child(), {pid,spawnfile:exe,exitCode:null}); s.children.set(pid,child); return child;}
    export async function waitForPort() {} export function processImage() {return 'node.exe';}
    export async function killPid(pid) {s.killed.push(pid); for(const [port,p] of s.ports) if(p===pid)s.ports.delete(port); const child=s.children.get(pid); if(child){child.exitCode=0;child.emit('exit',0);}}`,
  comic: `export async function runComic(opts) {s.runs.push('comic'); await s.comicWait; if(opts.signal.aborted) throw Error('cancelled'); if(s.comicFail)throw Error('comic failure'); return {generated:1,failed:0,seconds:1,results:[]};}
    export function composePages(){return {lines:[],pages:[]};} export function contactSheet(){return {lines:[],file:''};}`,
  disk: `export const loadSpeakers=()=>({voice:{gpt:'gpt',sovits:'sovits',refAudioPath:s.ref,promptText:'ref',promptLang:'zh'}}); export const loadInferRef=()=>null;
    export const loadDub=()=>({textLang:'zh'}); export const cachedWav=()=>null; export const linesDir=()=>s.root;
    export const resolvedRef=()=>null; export function rememberWav(){}
    export const projectView=()=>({refMissing:[],blockers:[],rows:[]});
    export const findReadyRow=()=>({panel:'p1',index:0,speaker:'voice',speakerName:'voice',text:'test'});`,
  script: `export const wavFileName=()=> 'preview.wav';`,
  render: `export async function renderVideo(){return 'out.mp4';}`,
  voices: `export function ensureCharacterDefaults() {}`,
  review: `export function continueCharacter() {}`,
  store: `export const listJobs=()=>s.jobs; export const readJob=id=>s.jobs.find(j=>j.id===id); export function appendLog(){}
    export async function updateJob(id,fn){s.jobs=s.jobs.map(j=>j.id===id?fn(j):j);}`,
  runners: `async function run(job,signal){s.runs.push('queue'); if(s.queueWait)await s.queueWait; s.jobs=s.jobs.map(j=>j.id===job.id?{...j,status:signal.aborted?'cancelled':'succeeded'}:j);}
    export {run as runImage,run as runModel,run as runTts,run as runAnimate,run as runCharacterTrain,run as runCharacterPrepare};`,
  'comfy-cancellation': `export class ComfyExecutionUnknown extends Error {}
    export function observeComfy(_signal, fn) { return fn(); }
    export function ownedPrompts() { return []; }
    export function cancelOwnedPrompts() {}
    export async function submitRequest() { return { prompt_id: 'p' }; }
    export function rememberPrompt() {}`,
};
const result = await build({
  stdin: {contents: `export * from './packages/core/src/services.ts';
    export {startJob as startComicJob, cancelJob as cancelComicJob} from './packages/core/src/comic/jobs.ts';
    export {synthesizeLine} from './packages/core/src/dub/engine.ts';
    export {startPreview,dubBusy} from './packages/core/src/dub/jobs.ts';
    export {boot,dispose} from './packages/core/src/queue.ts';`, resolveDir: process.cwd()},
  bundle:true, write:false, platform:'node', format:'esm',
  plugins:[{name:'controlled-io',setup(build){
    build.onResolve({filter: /runners\.ts$/}, () => ({ path: 'runners', namespace: 'fixture' }));
    build.onResolve({filter: /\/runner\.ts$/}, (args) => {
      // 2026-11-23：出图流水线抽到 gen-pipeline 后，那里的 runner 也要换成夹具，
      // 否则会跑真 runner 去读夹具路径（租约断言会看到 null）
      if (/\/comic\/(jobs|gen-pipeline)\.ts$/.test(args.importer.replaceAll('\\', '/'))) return { path: 'comic', namespace: 'fixture' };
    });
    build.onResolve({filter:/.*/},args=>{
      const importer=args.importer.replaceAll('\\','/');
      const rel=args.path.replaceAll('\\','/');
      const name=rel.replace(/^\.\.?\//,'').replace(/\.ts$/,'');
      // 2026-11-19：`store` / `config` 只在 core/src 顶层替换。
      // 不限定目录时，prompts/import-comic.ts 的 `./store.ts` 也会被 stub 掉，
      // 缺 PromptStore/validateContent 会让整份 bundle 打包失败。
      // 其余（paths / proc / voices / review / comfy-cancellation）保持全局替换，
      // 否则 dub 会读到真的 paths 配置，合成用例会挂。
      if (['store','config'].includes(name)) {
        const topLevel = /\/packages\/core\/src\/[^/]+\.ts$/.test(importer);
        if (topLevel) return {path:name,namespace:'fixture'};
      } else if(['proc','voices','review','comfy-cancellation'].includes(name)) return {path:name,namespace:'fixture'};
      if(name==='paths' && /\/comic\//.test(importer)) return {path:'comic-paths',namespace:'fixture'};
      if(name==='paths') return {path:'paths',namespace:'fixture'};
      if(/\/dub\/(engine|jobs)\.ts$/.test(importer) && ['disk','script','render'].includes(name))return {path:name,namespace:'fixture'};
    });
    build.onLoad({filter:/.*/,namespace:'fixture'},args=>({contents:'const s=globalThis.__leaseTest;\n'+fixtures[args.path],loader:'js'}));
  }}],
});
const realFetch=globalThis.fetch;
const realInterval=globalThis.setInterval;
const realClear=globalThis.clearInterval;
let tick;
globalThis.setInterval=fn=>{tick=fn;return 1;};
globalThis.clearInterval=()=>{};
const settle=async()=>{for(let i=0;i<12;i++)await new Promise(r=>setImmediate(r));};
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
const bundleDir=fs.mkdtempSync(path.join(os.tmpdir(),'ws-gpu-lease-'));
const bundleFile=path.join(bundleDir,'api.mjs');
fs.writeFileSync(bundleFile,result.outputFiles[0].text);
try {
  const api=await import(pathToFileURL(bundleFile).href);
  // Create an owned service through the real service manager (only OS IO is controlled).
  globalThis.fetch = async url => String(url).endsWith('/system_stats') ? Response.json({}) : realFetch(url);
  await api.ensureService('comfyui');
  const pid=state.ports.get(8188);
  assert.ok(pid);
  const comicGate=deferred();state.comicWait=comicGate.promise;
  const comic=api.startComicJob({project:'fixture',specPath:'fixture',action:'generate'}).job;
  await settle();
  assert.deepEqual(api.currentGpuLease(),{owner:'comic',task:comic.id,phase:'generate'});
  await api.releaseIdle();assert.ok(state.ports.has(8188));
  await assert.rejects(api.ensureService('indextts'),api.GpuLeaseBusyError);
  await assert.rejects(api.withGpuLease({owner:'dub',task:'competing',phase:'preview'},async()=>{}),api.GpuLeaseBusyError);
  api.boot();await settle();
  state.jobs=[{id:'queued',type:'image',status:'queued',createdAt:'1'}];
  tick();await settle();
  assert.equal(state.jobs[0].status,'queued');assert.match(state.jobs[0].waitReason,/comic/);
  assert.equal(state.runs.includes('queue'),false);
  comicGate.resolve();await settle();assert.equal(comic.status,'succeeded');assert.equal(api.currentGpuLease(),null);
  tick();await settle();assert.equal(state.jobs[0].status,'succeeded');
  console.log('comic lease: owner/task/phase recorded; idle preserves service; queue/dub/service excluded; queue resumes');

  const cancelledGate=deferred();state.comicWait=cancelledGate.promise;
  const cancelled=api.startComicJob({project:'fixture',specPath:'fixture',action:'generate'}).job;
  api.cancelComicJob(cancelled.id);
  assert.ok(api.currentGpuLease(),'cancel request must retain lease until runner settles');
  cancelledGate.resolve();await settle();assert.equal(api.currentGpuLease(),null);
  state.comicFail=true;state.comicWait=Promise.resolve();
  const failed=api.startComicJob({project:'fixture',specPath:'fixture',action:'generate'}).job;
  await settle();assert.equal(failed.status,'failed');assert.equal(api.currentGpuLease(),null);
  console.log('comic cancellation/failure: lease retained until drain, then released');

  // Reserve cleanup before awaiting its first probe: a task cannot enter mid-release.
  const probeGate=deferred();state.probeWait=probeGate.promise;
  const idle=api.releaseIdle();
  await assert.rejects(api.withGpuLease({owner:'queue',task:'race',phase:'image'},async()=>{}),api.GpuLeaseBusyError);
  probeGate.resolve();await idle;state.probeWait=null;
  assert.equal(state.ports.has(8188),false);
  console.log('idle cleanup: lease excludes new tasks during asynchronous shutdown');

  const ttsGate=deferred();
  globalThis.fetch=async url=>{
    if(String(url).endsWith('/tts'))await ttsGate.promise;
    return new Response('wav',{status:200,headers:{'content-type':'audio/wav'}});
  };
  const voice=api.synthesizeLine('voice','text',path.join(root,'voice.wav'));
  await settle();
  assert.equal(api.currentGpuLease().owner,'dub');
  assert.equal(state.ports.has(9880),true);
  await api.releaseIdle();assert.equal(state.ports.has(9880),true);
  await assert.rejects(api.ensureService('comfyui'),api.GpuLeaseBusyError);
  ttsGate.resolve();await voice;
  assert.equal(fs.readFileSync(path.join(root,'voice.wav'),'utf8'),'wav');
  assert.equal(state.ports.has(9880),false);assert.equal(api.currentGpuLease(),null);
  console.log('dub direct synthesis: lease covers API startup, inference and process cleanup; output persisted');
  const previewGate=deferred();
  globalThis.fetch=async url=>{
    if(String(url).endsWith('/tts')) await previewGate.promise;
    return new Response('preview',{headers:{'content-type':'audio/wav'}});
  };
  const preview=api.startPreview('fixture','p1',0);
  await settle();
  assert.deepEqual(api.currentGpuLease(),{owner:'dub',task:preview.id,phase:'preview'});
  assert.equal(api.dubBusy(),true);
  tick();await settle();assert.equal(state.ports.has(9880),true);
  await assert.rejects(api.stopOwnedAll(),api.GpuLeaseBusyError);
  previewGate.resolve();await settle();
  assert.equal(preview.status,'succeeded');assert.equal(api.dubBusy(),false);
  assert.equal(state.ports.has(9880),false);assert.equal(api.currentGpuLease(),null);
  console.log('dub job: task identity retained across synthesis; idle/disposal cannot steal API; finish releases lease');
  globalThis.fetch=async()=>{throw Error('inference fault');};
  const failedPreview=api.startPreview('fixture','p1',0);
  await settle();assert.equal(failedPreview.status,'failed');assert.equal(api.dubBusy(),false);
  assert.equal(state.ports.has(9880),false);assert.equal(api.currentGpuLease(),null);
  console.log('dub inference failure: process cleaned, job failed, lease released');
  await api.dispose();
  console.log('GPU lease integration: 6 passed, 0 failed');
} finally {
  globalThis.fetch=realFetch;globalThis.setInterval=realInterval;globalThis.clearInterval=realClear;
  delete globalThis.__leaseTest;delete globalThis.__comicJobs;delete globalThis.__dubApi;delete globalThis.__dubJobs;delete globalThis.__wsGpuLease;delete globalThis.__wsBooted;
  // 清理是尽力而为：Windows 上刚 import 过的 .mjs 可能还被句柄占着（EPERM），
  // 不能因为删临时目录失败就把整轮测试判红（2026-11-19）
  for (const target of [root, bundleDir]) {
    try { fs.rmSync(target, { recursive: true, force: true }); } catch { /* 留给系统临时目录自己回收 */ }
  }
}
