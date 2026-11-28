/**
 * 验证改造后的设置面：没有 ffmpegDir / python / features，且 ffmpeg 指向 tools/ffmpeg/bin。
 * node packages/plugin/scripts/build.mjs; node scripts/check-settings-shape.mjs
 */
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ws = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const host = await import(pathToFileURL(path.join(ws, 'packages/plugin/dist/host.js')).href);

let route = null;
host.apply(
  {
    effect: (f) => {
      f();
      return () => {};
    },
    webServer: {
      register: (r) => {
        route = r;
        return () => {};
      },
    },
    tools: { register: () => () => {} },
  },
  { root: 'D:\\Local_AI', workstation: ws, manageProcesses: false },
);

function fakeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader() {},
    write() {},
    end(text) {
      this.body = text ?? '';
    },
    on() {},
  };
}

async function get(url) {
  const res = fakeRes();
  await route.handler({ method: 'GET', url, socket: { remoteAddress: '127.0.0.1' }, headers: { host: '127.0.0.1' }, on() {} }, res);
  return { status: res.statusCode, body: JSON.parse(res.body) };
}

const cfg = await get('/dsh-local/ws/config');
const s = cfg.body.settings ?? {};
console.log('config 字段:', Object.keys(s).join(', '));
console.log('还有 ffmpegDir?', 'ffmpegDir' in s ? '是（未清干净）' : '否');
console.log('还有 python?', 'python' in s ? '是（未清干净）' : '否');
console.log('还有 features?', 'features' in s ? '是（未清干净）' : '否');

const doc = await get('/dsh-local/ws/doctor');
const checks = doc.body.checks ?? [];
for (const c of checks.filter((x) => /ffmpeg|Python/i.test(x.label))) {
  console.log(`- ${c.label}: [${c.level}] ${c.detail}`);
}

const live2d = await get('/dsh-local/ws/live2d');
console.log('live2d 路由:', live2d.status);
