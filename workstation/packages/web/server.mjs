import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { openSync, closeSync, unlinkSync, readFileSync, writeFileSync } from 'node:fs';
import next from 'next';
import { buildRuntime } from './build.mjs';
const dev=process.argv.includes('--dev');
const manageProcesses=!process.argv.includes('--no-reconcile');
const desktopStdio=process.argv.includes('--desktop-stdio');
process.env.NODE_ENV=dev?'development':'production';
const sourceRoot=fileURLToPath(new URL('../../..',import.meta.url));
const root=resolve(process.env.LOCAL_AI_HOME || sourceRoot);
process.env.LOCAL_AI_SOURCE_ROOT=sourceRoot;
const port=Number(process.env.PORT || 3000);
if(!Number.isInteger(port)||port<1||port>65535) throw Error('PORT 必须在 1–65535 之间');
const lock=resolve(root,'.workstation-web.lock');
function acquire() {
 try { const fd=openSync(lock,'wx'); writeFileSync(fd,String(process.pid)); closeSync(fd); }
 catch(error) {
  if(error.code!=='EEXIST') throw error;
  const pid=Number(readFileSync(lock,'utf8'));
  if(!Number.isInteger(pid)||pid<=0) throw Error('工作站锁文件无效，请确认旧服务已停止后清理 '+lock);
  try { process.kill(pid,0); } catch(e) { if(e.code==='ESRCH'){unlinkSync(lock);return acquire();} throw e; }
  throw Error(`工作站服务已运行 (PID ${pid})，请先停止旧实例`);
 }
}
acquire();
let runtime,server,app;
let ready=false;
let closing=false;
let shutdownRequested=false;
function requestShutdown() {
 if(!ready) { shutdownRequested=true; return; }
 if(runtime.currentGpuLease()) {
  if(desktopStdio) console.log('[desktop] shutdown-blocked');
  return;
 }
 void shutdown();
}
async function shutdown(code=0) {
 if(closing)return; closing=true;
 const deadline=setTimeout(()=>process.exit(1),15000); deadline.unref();
 server?.close(); server?.closeAllConnections();
 try { if(manageProcesses) await runtime?.releaseManaged(); await app?.close(); }
 catch(error) { console.error('工作站关闭失败：',error); code=1; }
 finally { try{if(readFileSync(lock,'utf8')===String(process.pid))unlinkSync(lock);}catch{} clearTimeout(deadline); process.exit(code); }
}
process.on('SIGINT',()=>void shutdown()); process.on('SIGTERM',()=>void shutdown());
if(desktopStdio) {
 process.stdout.on('error',()=>{});
 process.stderr.on('error',()=>{});
 const control=createInterface({input:process.stdin});
 control.on('line',line=>{if(line==='shutdown') requestShutdown();});
 control.on('close',requestShutdown);
}
try {
 if(dev) await buildRuntime();
 runtime=await import('./.runtime/index.js');
 runtime.configureRuntime({root,workstation:resolve(root,'workstation')});
 app=next({dev,dir:fileURLToPath(new URL('.',import.meta.url)),hostname:'127.0.0.1',port});
 await app.prepare();
 const handle=app.getRequestHandler();
 /*
  * 安全响应头（2026-11-20 优化项）。
  * 工作站是本机应用，但页面里会嵌 iframe（ComfyUI / 词格工具）和本地媒体；
  * 加一层 CSP 主要是挡住「外站脚本被引进来」和「页面被别的站点框住」。
  * 刻意保留 'unsafe-inline' / 'unsafe-eval'：Next 运行时与 Tailwind 内联样式需要，
  * 收紧到 nonce 的改造成本远大于本机单用户场景的收益。
  */
 const securityHeaders = {
  'content-security-policy': [
   "default-src 'self'",
   "img-src 'self' data: blob:",
   "media-src 'self' data: blob:",
   "style-src 'self' 'unsafe-inline'",
   "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
   "connect-src 'self' http://127.0.0.1:* ws://127.0.0.1:*",
   "frame-src http://127.0.0.1:* http://localhost:*",
   "frame-ancestors 'self'",
   "base-uri 'self'",
   "form-action 'self'",
  ].join('; '),
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
 };
 server=createServer((req,res)=>{
  for(const [key,value] of Object.entries(securityHeaders)) res.setHeader(key,value);
  if(!ready){res.writeHead(503,{'retry-after':'1'});res.end('工作站正在恢复任务，请稍后重试');return;}
  const path=new URL(req.url,'http://localhost').pathname;
  if(req.method==='GET'&&path==='/api/workstation-instance') {
   if (req.headers.host !== new URL(`http://127.0.0.1:${port}`).host || req.headers['sec-fetch-site']==='cross-site') {
    res.writeHead(403); res.end(); return;
   }
   res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
   res.end(JSON.stringify({root,pid:process.pid}));
   return;
  }
  if(path==='/api'||path.startsWith('/api/')) {req.wsPrefix='/api';void runtime.handler(req,res);}
  else void handle(req,res).catch(error=>{console.error(error);if(!res.headersSent)res.writeHead(500);res.end();});
 });
 await new Promise((done,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',done);});
 if(manageProcesses) await runtime.startupReconcile();
 ready=true;
 if(shutdownRequested) requestShutdown();
 console.log(`工作站已启动：http://127.0.0.1:${port} (${dev?'development':'production'})`);
} catch(error) { console.error(error); await shutdown(1); }
