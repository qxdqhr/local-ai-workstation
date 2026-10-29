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

function res() {
  return {
    statusCode: 0,
    body: '',
    setHeader() {},
    write() {},
    end(t) {
      this.body = t ?? '';
    },
    on() {},
  };
}

async function call(method, url, body) {
  const r = res();
  await route.handler(
    {
      method,
      url,
      socket: { remoteAddress: '127.0.0.1' },
      headers: { host: '127.0.0.1' },
      on() {},
      async *[Symbol.asyncIterator]() {
        if (body !== undefined) yield Buffer.from(JSON.stringify(body));
      },
    },
    r,
  );
  return { status: r.statusCode, body: r.body.slice(0, 200) };
}

console.log('空 url:', JSON.stringify(await call('POST', '/dsh-local/ws/loras/import', {})));
console.log('错域名:', JSON.stringify(await call('POST', '/dsh-local/ws/loras/import', { url: 'https://example.com/x' })));
const reveal = await call('POST', '/dsh-local/ws/jobs/20261021-043728-u4yo/reveal', {});
console.log('目录(旧作业):', JSON.stringify(reveal));
