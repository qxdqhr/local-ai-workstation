import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ws = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const host = await import(pathToFileURL(path.join(ws, 'packages/plugin/dist/host.js')).href);

let route = null;
host.apply(
  {
    effect: (factory) => {
      factory();
      return () => {};
    },
    webServer: {
      register: (registered) => {
        route = registered;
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
    end(text) {
      this.body = text ?? '';
    },
    on() {},
  };
}

async function call(url) {
  const res = fakeRes();
  await route.handler({ method: 'GET', url, socket: { remoteAddress: '127.0.0.1' }, headers: { host: '127.0.0.1' }, on() {} }, res);
  try {
    return JSON.parse(res.body);
  } catch {
    return res.body;
  }
}

const plain = await call('/dsh-local/ws/bgm');
console.log('无 project:', JSON.stringify(plain.dirs), '文件数', plain.files?.length);

const scoped = await call('/dsh-local/ws/bgm?project=' + encodeURIComponent('hanami_training_8p'));
console.log('带 project 原始:', JSON.stringify(scoped).slice(0, 400));
console.log('文件:', JSON.stringify((scoped.files ?? []).map((f) => `${f.name}(${f.scope})`)));
