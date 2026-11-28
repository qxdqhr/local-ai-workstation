import fs from 'node:fs';
import http from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';

/**
 * Chrome/Edge 会直接拒绝一部分端口（ERR_UNSAFE_PORT），而 `listen(0)` 是随机端口，
 * 有概率落在其中 —— 2026-11-18 就随机到 6566 导致 comic-primary-browser 假失败。
 * 这里拿一个安全端口再起服务，避开 Chrome 的受限端口表。
 */
const BLOCKED_PORTS = new Set([
  1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79, 87, 95,
  101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137, 138, 139, 143,
  161, 179, 389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532, 540, 548, 554, 556,
  563, 587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723, 2049, 3659, 4045, 4190,
  5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080,
]);

async function listenSafe(server){
  for(let attempt=0;attempt<40;attempt+=1){
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    if(!BLOCKED_PORTS.has(server.address().port)) return server.address().port;
    await new Promise(r=>server.close(r));
  }
  throw new Error('browser fixture: 连续 40 次都拿到 Chrome 受限端口');
}

export async function browserFixture(contents,plugins,run){
 const bundle=await build({stdin:{contents,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',plugins});
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type',req.url==='/app.js'?'application/javascript':'text/html; charset=utf-8');res.end(req.url==='/app.js'?bundle.outputFiles[0].text:'<!doctype html><html><body><div id="root"></div><script src="/app.js"></script></body></html>');});
 const port=await listenSafe(server);
 const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
 const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});const page=await browser.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 try{await page.goto(`http://127.0.0.1:${port}`);await run(page,errors);}finally{await browser.close();await new Promise(r=>server.close(r));}
}
