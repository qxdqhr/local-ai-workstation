/**
 * 下载器。运行：node tests/model-download.test.ts
 *
 * 本地 HTTP 小文件，验证：下载 -> SHA256 -> 原子落盘 -> verify。
 */
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { configureCore, resetCoreConfig } from '../packages/core/src/config.ts';
import { catalogView } from '../packages/core/src/models/catalog.ts';
import { downloadJob, startDownload, verifyItem } from '../packages/core/src/models/downloader.ts';

let pass = 0;
let fail = 0;
function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}${detail ? `  ${detail}` : ''}`);
  }
}

const body = Buffer.from('local-ai-model-download-test');
const sha = crypto.createHash('sha256').update(body).digest('hex');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-download-'));
const catalogFile = path.join(root, 'scripts', 'comic', 'catalog.json');
fs.mkdirSync(path.dirname(catalogFile), { recursive: true });

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': body.length });
  res.end(body);
});

await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
const port = (server.address() as { port: number }).port;

fs.writeFileSync(
  catalogFile,
  JSON.stringify({
    schema: 1,
    items: [
      {
        id: 'tiny',
        label: 'Tiny',
        kind: 'test',
        target: 'test/tiny.bin',
        bytes: body.length,
        sha256: sha,
        urls: [`http://127.0.0.1:${port}/tiny.bin`],
      },
    ],
  }),
);
configureCore({ root, workstation: root, ffmpegDir: '' });

try {
  console.log('download');
  const job = startDownload('tiny');
  check('任务进入队列/运行', job.state === 'queued' || job.state === 'running', job.state);
  let final = downloadJob('tiny');
  for (let i = 0; i < 100 && (!final || final.state === 'queued' || final.state === 'running'); i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    final = downloadJob('tiny');
  }
  check('下载完成', final?.state === 'done', final?.state ?? 'null');
  const target = path.join(root, 'models', 'test', 'tiny.bin');
  check('文件落盘', fs.existsSync(target));
  check('内容正确', fs.readFileSync(target).equals(body));
  check('扫描为已安装', catalogView().find((item) => item.id === 'tiny')?.status === 'installed');
  const verified = await verifyItem('tiny');
  check('verify 通过', verified.ok, verified.actual);
} finally {
  server.close();
  resetCoreConfig();
  fs.rmSync(root, { recursive: true, force: true });
}

if (fail) {
  console.error(`\n${fail} 失败 / ${pass} 通过`);
  process.exit(1);
}
console.log(`\n全部通过（${pass} 项）`);
