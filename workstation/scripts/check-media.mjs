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
    webServer: { register: (r) => {
      route = r;
      return () => {};
    } },
    tools: { register: () => () => {} },
  },
  { root: 'D:\\Local_AI', workstation: ws, manageProcesses: false },
);

function fakeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: 0,
    setHeader() {},
    write(chunk) {
      this.body += (chunk?.length ?? 0);
    },
    end(text) {
      if (typeof text === 'string') this.body += text.length;
    },
    on() {},
  };
}

const job = '20261021-055423-ygse';
const res = fakeRes();
await route.handler(
  {
    method: 'GET',
    url: `/dsh-local/ws/media?job=${encodeURIComponent(job)}&kind=output&name=animate.mp4`,
    socket: { remoteAddress: '127.0.0.1' },
    headers: { host: '127.0.0.1' },
    on() {},
  },
  res,
);
console.log('媒体状态', res.statusCode, '字节', res.body);
