import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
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
    chunks: [],
    setHeader() {},
    write(chunk) {
      this.chunks.push(chunk);
    },
    end(text) {
      if (typeof text === 'string') this.body = text;
      else if (text) this.chunks.push(text);
      if (!this.body) this.body = Buffer.concat(this.chunks.map((c) => Buffer.from(c))).toString('utf8');
    },
    on() {},
  };
}

async function call(method, url, body) {
  const res = fakeRes();
  await route.handler(
    {
      method,
      url,
      socket: { remoteAddress: '127.0.0.1' },
      headers: { host: '127.0.0.1' },
      on() {},
      async *[Symbol.asyncIterator]() {
        if (body !== undefined) yield Buffer.from(body);
      },
    },
    res,
  );
  let parsed;
  try {
    parsed = JSON.parse(res.body);
  } catch {
    parsed = res.body.slice(0, 120);
  }
  return { status: res.statusCode, body: parsed };
}

const project = 'hanami_training_8p';
const name = 'zz-upload-test.mp3';

const up = await call('POST', `/dsh-local/ws/bgm/upload?project=${encodeURIComponent(project)}&name=${encodeURIComponent(name)}`, 'ID3fake');
console.log('上传:', up.status, JSON.stringify(up.body).slice(0, 160));

const list = await call('GET', `/dsh-local/ws/bgm?project=${encodeURIComponent(project)}`);
console.log('列表里有没有:', (list.body.files ?? []).map((f) => f.name).join(', '));

const rev = await call('POST', `/dsh-local/ws/bgm/reveal?project=${encodeURIComponent(project)}`, '');
console.log('打开目录:', rev.status, JSON.stringify(rev.body).slice(0, 120));

const bad = await call('POST', `/dsh-local/ws/bgm/upload?project=${encodeURIComponent(project)}&name=evil.exe`, 'x');
console.log('非法扩展名:', bad.status, JSON.stringify(bad.body).slice(0, 120));

const file = path.join('D:\\Local_AI\\projects\\comic', project, 'media', 'bgm', name);
if (fs.existsSync(file)) {
  fs.unlinkSync(file);
  console.log('已清理测试文件');
}
