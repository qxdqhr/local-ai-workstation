import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
const root = fs.mkdtempSync(path.resolve('tests/store-fixture-'));
let queue;
const errors=[];
const originalError=console.error;
console.error=(...args)=>errors.push(args.join(' '));
try {
 const result=await build({stdin:{contents:`export * from './packages/core/src/store.ts'; export * from './packages/core/src/queue.ts';`,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm',plugins:[{name:'controlled-io',setup(b){
 b.onResolve({filter:/^\.\/(paths\.ts|review|runners|voices|services)$/},a=>({path:a.path,namespace:'fixture'}));
 b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:a.path==='./paths.ts'?`export const PATHS=${JSON.stringify({jobsDir:root,logsDir:root,workJobs:root})}; export function jobDir(){return ${JSON.stringify(root)}}`:a.path==='./review'?'export function continueCharacter(){}':a.path==='./voices'?'export function ensureCharacterDefaults(){}':a.path==='./services'?'export class GpuLeaseBusyError extends Error{};export async function withGpuLease(x,fn){return fn()} export async function gpuBlocker(){return null} export async function releaseIdle(){} export async function stopOwnedAll(){}':`import {updateJob} from '${path.resolve('packages/core/src/store.ts').replaceAll('\\','/')}'; async function run(j){await updateJob(j.id,x=>({...x,status:'succeeded'}))} export {run as runImage,run as runModel,run as runTts,run as runAnimate,run as runCharacterPrepare,run as runCharacterTrain};`,loader:'js',resolveDir:process.cwd()}));
 }}]});
 queue=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
 const good={id:'healthy',type:'image',status:'queued',title:'healthy',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),input:{}};
 queue.writeJob(good);
 fs.writeFileSync(path.join(root,'truncated.json'),'{"id":');
 fs.writeFileSync(path.join(root,'invalid.json'),JSON.stringify({...good,id:'invalid',input:[]}));
 assert.equal(queue.listJobs().length,1);
 assert.deepEqual(queue.scanJobs().diagnostics.map(x=>path.basename(x.file)).sort(),['invalid.json','truncated.json']);
 assert.throws(()=>queue.writeJob({...good,id:'truncated'}),/truncated.json/);
 assert.throws(()=>queue.readJob('invalid'),/invalid.json/);
 queue.boot();
 for(let i=0;i<30;i++) await new Promise(r=>setImmediate(r));
 assert.equal(queue.readJob('healthy').status,'succeeded');
 assert.equal(fs.readFileSync(path.join(root,'truncated.json'),'utf8'),'{"id":');
 assert(errors.some(x=>x.includes('truncated.json')));
 console.log('PASS A08: truncated JSON + invalid structure isolated; healthy job listed and scheduled to succeeded; diagnostic paths available; corrupt bytes unchanged; overwrite rejected');
} finally {
 await queue?.dispose(); console.error=originalError;
 // Remove only files created by this test, without recursive deletion.
 for(const name of fs.readdirSync(root)) fs.unlinkSync(path.join(root,name));
 fs.rmdirSync(root);
}
