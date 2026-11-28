import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

// Exercise the real scheduler; controlled IO/runner failures need no GPU or user data.
const state = globalThis.__queueTest = {
  jobs: [], preflightError: false, updateError: false, runnerError: false,
  blocked: false, runs: [], idleError: false, reports: [],
};
const result = await build({
  entryPoints: ['packages/core/src/queue.ts'], bundle: true, write: false, platform: 'node', format: 'esm',
  plugins: [{ name: 'scheduler-io', setup(build) {
    // 只替换 queue.ts 自己那一层的 ./store 等依赖。
    // 2026-11-19：不过滤 importer 时，prompts/import-comic.ts 里的 `./store.ts`
    // 也会被当成 fixture:store，缺 PromptStore/validateContent 直接打包失败。
    build.onResolve({ filter: /^\.\/(review|runners|voices|services|store|proc|comfy-cancellation)(\.ts)?$/ }, args => {
      if (!/packages[\\/]core[\\/]src[\\/]queue\.ts$/.test(args.importer ?? '')) return undefined;
      return { path: args.path.replace(/\.ts$/, ''), namespace: 'fixture' };
    });
    build.onLoad({ filter: /.*/, namespace: 'fixture' }, args => {
      const sources = {
        './proc': 'export class Cancelled extends Error {}; export async function runCommand(){throw new Error("runCommand 不该在夹具里被调用")}',
        './review': 'export function continueCharacter() {}',
        './voices': 'export function ensureCharacterDefaults() {}',
        './services': `export class GpuLeaseBusyError extends Error {} export async function withGpuLease(lease, fn) {return fn();} export async function stopOwnedAll() {s.stops=(s.stops||0)+1;}
          export async function gpuBlocker() {if(s.preflightWait) await s.preflightWait; if(s.preflightError) {s.preflightError=false; throw Error('preflight');} return s.blocked ? 'busy' : null; }
          export async function releaseIdle() {if(s.idleError) {s.idleError=false; throw Error('idle');}}`,
        './store': `export function listJobs() {return s.jobs;}
          export function readJob(id) {return s.jobs.find(j=>j.id===id);}
          export function appendLog() {}
          export async function updateJob(id, fn) {const i=s.jobs.findIndex(j=>j.id===id); const next=fn(s.jobs[i]);
            if(s.updateError && next.status==='running') {s.updateError=false; throw Error('write running');}
            s.jobs[i]=next; return next;}`,
        './comfy-cancellation': `export class ComfyExecutionUnknown extends Error {}
          export function observeComfy(_signal, fn) { return fn(); }
          export function ownedPrompts() { return []; }`,
        './runners': `async function run(job, signal) {s.runs.push(job.id);
          if(s.holdRunner) {await new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true})); s.aborted=true; await s.runnerDrain; throw Error('aborted');}
          if(s.runnerError) {s.runnerError=false; throw Error('runner');}
          s.jobs=s.jobs.map(j=>j.id===job.id ? {...j,status:'succeeded'} : j);}
          export {run as runImage,run as runModel,run as runTts,run as runAnimate,run as runCharacterTrain,run as runCharacterPrepare};`,
      };
      return { contents: 'const s=globalThis.__queueTest;\n' + sources[args.path], loader: 'js' };
    });
  }}],
});
let interval;
const realInterval = globalThis.setInterval;
const realClear = globalThis.clearInterval;
let cleared = 0;
const realError = console.error;
globalThis.setInterval = callback => { interval = callback; return 1; };
globalThis.clearInterval = () => {cleared++;};
console.error = (...args) => state.reports.push(args);
const unhandled = [];
const onUnhandled = error => unhandled.push(error);
process.on('unhandledRejection', onUnhandled);
const settle = async () => { for (let i=0; i<10; i++) await new Promise(resolve => setImmediate(resolve)); };
const bundleDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-queue-'));
const bundlePath = path.join(bundleDir, 'queue.mjs');
fs.writeFileSync(bundlePath, result.outputFiles[0].text);
const importBundle = (suffix = 'queue') => import(pathToFileURL(path.join(bundleDir, `${suffix}.mjs`)).href);
try {
  const queue = await importBundle();
  queue.boot();
  await settle();
  for (const flag of ['preflightError', 'updateError', 'runnerError']) {
    state[flag] = true;
    state.jobs = [{id: flag, type:'image', status:'queued', createdAt:'1'}];
    interval(); await settle();
    assert.equal(state.jobs[0].status, 'failed');
    state.jobs.push({id:flag+'-next', type:'image', status:'queued', createdAt:'2'});
    interval(); await settle();
    assert.equal(state.jobs[1].status, 'succeeded');
    console.log(`${flag}: job failed, next job completed`);
  }
  state.blocked = true;
  state.jobs = [{id:'blocked', type:'image', status:'queued', createdAt:'1'}];
  interval(); await settle();
  assert.equal(state.jobs[0].waitReason, 'busy');
  state.blocked = false;
  interval(); await settle();
  assert.equal(state.jobs[0].status, 'succeeded');
  console.log('blocked job: queued without spin, completed after unblock');
  state.jobs = []; state.idleError = true;
  interval(); await settle();
  assert.equal(state.reports.length, 1);
  assert.equal(unhandled.length, 0);
  console.log('detached idle rejection: reported, 0 unhandled rejections');
  console.log('scheduler: 5 passed, 0 failed');
  await queue.dispose();
  for (const phase of ['preflight', 'runner']) {
    state.jobs = [];
    let drain;
    const gate = new Promise(resolve => {drain=resolve;});
    state.preflightWait = phase==='preflight' ? gate : null;
    state.holdRunner = phase==='runner';
    state.runnerDrain = gate;
    state.aborted = false;
    const phaseBundle = path.join(bundleDir, `queue-${phase}.mjs`);
    fs.writeFileSync(phaseBundle, result.outputFiles[0].text);
    const instance = await import(pathToFileURL(phaseBundle).href);
    instance.boot(); await settle();
    state.jobs = [{id:'dispose-'+phase, type:'image', status:'queued', createdAt:'1'}];
    interval(); await settle();
    const stopsBefore = state.stops;
    const runsBefore = state.runs.length;
    const done = instance.dispose();
    assert.equal(instance.dispose(), done);
    instance.boot(); interval(); await settle();
    assert.equal(state.stops, stopsBefore, 'must wait before releasing services');
    if (phase==='runner') assert.equal(state.aborted, true);
    drain(); await done; await settle();
    assert.equal(state.jobs[0].status, 'cancelled');
    assert.equal(state.stops, stopsBefore+1);
    assert.equal(state.runs.length, runsBefore, 'no new runner after dispose');
    console.log(`dispose during ${phase}: cancelled, drained, services released once; no restart`);
  }
  assert.equal(cleared, 3);
  assert.equal(unhandled.length, 0);
  console.log('dispose: 2 passed, 0 failed; intervals cleared: 3');
} finally {
  globalThis.setInterval = realInterval;
  globalThis.clearInterval = realClear;
  console.error = realError;
  process.off('unhandledRejection', onUnhandled);
  delete globalThis.__queueTest;
  delete globalThis.__wsBooted;
  fs.rmSync(bundleDir, { recursive: true, force: true });
}
