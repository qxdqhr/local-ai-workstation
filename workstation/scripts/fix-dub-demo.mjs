/**
 * 修复 hanami_training_8p 的过期配音绑定，然后带背景音乐导出一版 demo。
 * node packages/plugin/scripts/build.mjs; node scripts/fix-dub-demo.mjs
 */
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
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
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    end(text) {
      this.body = text ?? '';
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
        if (body !== undefined) yield Buffer.from(JSON.stringify(body));
      },
    },
    res,
  );
  let parsed = null;
  try {
    parsed = JSON.parse(res.body);
  } catch {
    parsed = res.body;
  }
  return { status: res.statusCode, body: parsed };
}

const project = 'hanami_training_8p';

// 需要重新确认的行：格子 + 序号 + 说话人
const rebind = [
  { panel: 'p05', index: 1, speaker: 'saki' },
  { panel: 'p06', index: 0, speaker: 'ume' },
  { panel: 'p07', index: 0, speaker: 'ume' },
  { panel: 'p08', index: 0, speaker: 'saki' },
  { panel: 'p09', index: 0, speaker: 'saki' },
  { panel: 'p10', index: 0, speaker: 'ume' },
  { panel: 'p13', index: 0, speaker: 'saki' },
  { panel: 'p14', index: 0, speaker: 'ume' },
  { panel: 'p15', index: 0, speaker: 'saki' },
];

for (const item of rebind) {
  const res = await call('POST', `/dsh-local/ws/dub/${encodeURIComponent(project)}`, item);
  const blockers = res.body?.blockers ?? [];
  console.log(`bind ${item.panel}#${item.index} -> ${item.speaker}`, res.status, blockers.length ? `blockers=${blockers.length}` : 'ok');
}

const view = await call('GET', `/dsh-local/ws/dub/${encodeURIComponent(project)}`);
console.log('blockers:', JSON.stringify(view.body?.blockers ?? []));

const bgm = {
  mode: 'file',
  file: 'saki-birthday.mp3',
  volume: 0.55,
  loop: true,
  fadeIn: 1,
  fadeOut: 1,
  duck: true,
};
console.log('set bgm', JSON.stringify((await call('POST', `/dsh-local/ws/dub/${encodeURIComponent(project)}/bgm`, { bgm })).body));

const started = await call('POST', `/dsh-local/ws/dub/${encodeURIComponent(project)}/export`, { mode: 'subtitle' });
console.log('export', JSON.stringify(started.body).slice(0, 200));
if (!started.body?.job?.id) process.exit(1);
const id = started.body.job.id;

const deadline = Date.now() + 20 * 60 * 1000;
let job = null;
for (;;) {
  await new Promise((r) => setTimeout(r, 3000));
  const status = await call('GET', `/dsh-local/ws/dub/jobs/${encodeURIComponent(id)}`);
  job = status.body?.job;
  if (job?.status === 'succeeded' || job?.status === 'failed') break;
  if (Date.now() > deadline) {
    console.error('超时');
    process.exit(1);
  }
}

console.log('status', job?.status, job?.error ?? '');
if (job?.logs?.length) console.log('all logs\n' + job.logs.join('\n'));

const video = path.join('D:\\Local_AI\\projects\\comic', project, 'dub', 'video_subtitle.mp4');
console.log('exists', fs.existsSync(video), video);
if (fs.existsSync(video)) {
  console.log('bytes', fs.statSync(video).size);
  const probe = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1', video],
    { encoding: 'utf8' },
  );
  console.log(probe.stdout.trim());
}
