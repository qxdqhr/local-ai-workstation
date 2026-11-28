/**
 * 有声漫画带背景音乐验证：给 hanami_training_8p 设 bgm，再导出字幕版成片。
 * node packages/plugin/scripts/build.mjs; node scripts/verify-dub-bgm.mjs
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
const bgm = {
  mode: 'file',
  file: 'test-tone.wav',
  volume: 0.3,
  loop: true,
  fadeIn: 1,
  fadeOut: 1,
  duck: true,
};

const set = await call('POST', `/dsh-local/ws/dub/${encodeURIComponent(project)}/bgm`, { bgm });
console.log('set bgm', JSON.stringify(set.body));

const started = await call('POST', `/dsh-local/ws/dub/${encodeURIComponent(project)}/export`, { mode: 'subtitle' });
console.log('export', JSON.stringify(started.body).slice(0, 300));
if (!started.body?.job?.id) process.exit(1);
const id = started.body.job.id;

const deadline = Date.now() + 15 * 60 * 1000;
for (;;) {
  await new Promise((r) => setTimeout(r, 2000));
  const status = await call('GET', `/dsh-local/ws/dub/jobs/${encodeURIComponent(id)}`);
  const job = status.body?.job;
  if (job?.status === 'succeeded' || job?.status === 'failed') {
    console.log('status', job.status, job.error ?? '');
    break;
  }
  if (Date.now() > deadline) {
    console.error('超时');
    process.exit(1);
  }
}

const video = path.join('D:\\Local_AI\\projects\\comic', project, 'dub', 'video_subtitle.mp4');
console.log('exists', fs.existsSync(video), video);
if (fs.existsSync(video)) {
  const stat = fs.statSync(video);
  console.log('bytes', stat.size);
  const out = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1', video], { encoding: 'utf8' });
  console.log(out.stdout.trim());
}
