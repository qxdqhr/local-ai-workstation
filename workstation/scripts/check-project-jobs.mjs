import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ws = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const host = await import(pathToFileURL(path.join(ws, 'packages/plugin/dist/host.js')).href);

let route = null;
const tools = [];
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
    tools: {
      register: (definition) => {
        tools.push(definition);
        return () => {};
      },
    },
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

async function call(method, url) {
  const res = fakeRes();
  await route.handler({ method, url, socket: { remoteAddress: '127.0.0.1' }, headers: { host: '127.0.0.1' }, on() {} }, res);
  try {
    return { status: res.statusCode, body: JSON.parse(res.body) };
  } catch {
    return { status: res.statusCode, body: res.body };
  }
}

const comic = tools.find((t) => t.name === 'ws_comic');
const submitted = await comic.execute({
  action: 'animate',
  project: 'hanami_training_8p',
  panels: ['p09'],
  seconds: 1.5,
  audio: 'none',
  subtitle: 'none',
  interp: 'none',
});
const id = submitted?.job?.id;
console.log('job', id);
if (!id) process.exit(1);

for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 2000));
  const status = await call('GET', `/dsh-local/ws/jobs/${encodeURIComponent(id)}`);
  const job = status.body?.job;
  if (job?.status === 'succeeded' || job?.status === 'failed') {
    console.log('status', job.status, job.error ?? '');
    console.log('output.dir', job.output?.dir);
    break;
  }
}

const projectJobs = path.join('D:\\Local_AI\\projects\\comic\\hanami_training_8p\\jobs', id);
console.log('项目内作业目录存在:', fs.existsSync(projectJobs));
if (fs.existsSync(projectJobs)) {
  console.log('里面的文件:', fs.readdirSync(path.join(projectJobs, 'output')).slice(0, 5));
}
console.log('projects/simple 里有没有误放:', fs.existsSync(path.join('D:\\Local_AI\\projects\\simple\\jobs', id)));

const media = await call('GET', `/dsh-local/ws/media?job=${encodeURIComponent(id)}&kind=output&name=animate.mp4`);
console.log('媒体接口:', media.status, typeof media.body === 'string' ? `bytes=${media.body.length}` : JSON.stringify(media.body).slice(0, 120));
