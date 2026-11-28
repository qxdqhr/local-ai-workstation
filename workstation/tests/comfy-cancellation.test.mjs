import assert from 'node:assert/strict';
import { build } from 'esbuild';

const s = globalThis.__cancelTest = {};
const result = await build({stdin:{contents:`export * as core from './packages/core/src/comfy.ts';
  export * as comic from './packages/core/src/comic/comfy.ts';
  export * from './packages/core/src/comfy-cancellation.ts';
  export * as jobs from './packages/core/src/comic/jobs.ts';`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',
  plugins:[{name:'io',setup(b){
    b.onResolve({filter:/services(?:\.ts)?$/},()=>({path:'services',namespace:'fixture'}));
    b.onResolve({filter:/^\.\/$/},a=>a.importer.endsWith('jobs.ts')?{path:'comic-runner',namespace:'fixture'}:undefined);
    b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:a.path==='services'
      ? `export const serviceUrl=()=> 'http://fixture'; export const withGpuLease=async(_,fn)=>fn();`
      : `export const runComic=opts=>globalThis.__cancelTest.run(opts.signal); export const composePages=()=>({lines:[],pages:[]}); export const contactSheet=()=>({lines:[],file:''});`,loader:'js'}));
  }}]});
const api=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {resolve,promise};};
const settle=async()=>{for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));};
const original=globalThis.fetch;
const lib={model:{checkpoint:'x',clip_name:'x',vae:'x'},sampling:{},canvas:{width:64,height:64}};
try {
  for(const client of ['core','comic']) for(const phase of ['before-wait','history','download']) {
    const entered=deferred(),remoteStop=deferred();let calls=[],deleted=[];
    globalThis.fetch=async(url,opts={})=>{
      const route=new URL(url).pathname;calls.push(route);
      if(route==='/prompt')return Response.json({prompt_id:'owned'});
      if(route==='/queue' && opts.method==='POST'){deleted.push(...JSON.parse(opts.body).delete);return Response.json({});}
      if(route==='/queue') {await remoteStop.promise;return Response.json({queue_running:[[0,'unrelated']],queue_pending:[]});}
      if(route.startsWith('/history/') || route==='/view') {
        entered.resolve();
        return new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>reject(opts.signal.reason),{once:true}));
      }
      throw Error(route);
    };
    s.run=async signal=>{
      const id=client==='core'?await api.core.comfyPrompt({},signal):await api.comic.comfySubmit(lib,'','',1,{signal});
      if(phase==='before-wait') {entered.resolve();await new Promise(r=>signal.addEventListener('abort',r,{once:true}));}
      if(phase==='download') {
        if(client==='core')await api.core.comfyDownload({filename:'x'},'unused',signal);
        else await api.comic.comfyDownload({filename:'x'},'unused',{signal});
      } else if(client==='core') await api.core.comfyWait(id,signal);
      else await api.comic.comfyWait(id,{signal,pollMs:1});
      throw Error('cancel should reject');
    };
    const job=api.jobs.startJob({project:'fixture',specPath:'fixture',action:'generate'}).job;
    await entered.promise;assert.equal(api.jobs.cancelJob(job.id),true);await settle();
    assert.equal(job.status,'cancelling');assert.equal(job.finishedAt,undefined);
    assert.deepEqual(deleted,['owned']);assert.ok(!calls.includes('/interrupt'));
    remoteStop.resolve();await settle();
    assert.equal(job.status,'cancelled');assert.deepEqual(job.prompts,[{promptId:'owned',baseUrl:'http://fixture'}]);
    console.log(`PASS ${client} ${phase}: cancelling until remote stop; cancelled after stop; owned prompt retained; unrelated untouched`);
  }
  globalThis.fetch=async(url,opts={})=>new URL(url).pathname==='/prompt'?Response.json({prompt_id:'unknown'}):Response.json({}, {status:503});
  const submitted=deferred();s.run=async signal=>{const id=await api.core.comfyPrompt({},signal);submitted.resolve();await new Promise(r=>signal.addEventListener('abort',r,{once:true}));await api.core.comfyWait(id,signal);};
  const job=api.jobs.startJob({project:'fixture',specPath:'fixture',action:'generate'}).job;
  await submitted.promise;api.jobs.cancelJob(job.id);await settle();assert.equal(job.status,'unknown');assert.equal(job.finishedAt,undefined);assert.match(job.error,/unknown|未知/);
  console.log('PASS remote cleanup 503: unknown, never cancelled; prompt ownership retained');
} finally {globalThis.fetch=original;delete globalThis.__cancelTest;}
