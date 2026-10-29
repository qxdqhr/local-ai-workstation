/**
 * 带配音+字幕验证：ws_comic animate + audio=reuse + subtitle=dub，hanami p09/p12/p13。
 * node packages/plugin/scripts/build.mjs; node scripts/verify-animate.mjs
 */
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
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

const comic = tools.find((t) => t.name === 'ws_comic');
if (!comic) throw new Error('ws_comic 未注册');

const submitted = await comic.execute({
  action: 'animate',
  project: 'hanami_training_8p',
  panels: ['p09', 'p12', 'p13'],
  seconds: 2.6,
  fps: 24,
  strength: 30,
  zoom: 1.055,
  transition: 0.5,
  audio: 'reuse',
  gap: 0.15,
  overflow: 'trim',
  subtitle: 'dub',
  showSpeaker: true,
  interp: 'mci',
  interpFps: 60,
  bgm: { mode: 'file', file: 'test-tone.wav', volume: 0.3, loop: true, fadeIn: 1, fadeOut: 1, duck: true },
});
console.log('submit', JSON.stringify(submitted, null, 2));
if (!submitted?.ok || !submitted.job?.id) {
  console.error('提交失败');
  process.exit(1);
}

const id = submitted.job.id;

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

const deadline = Date.now() + 10 * 60 * 1000;
for (;;) {
  await new Promise((r) => setTimeout(r, 2000));
  const res = fakeRes();
  await route.handler(
    { method: 'GET', url: `/dsh-local/ws/jobs/${encodeURIComponent(id)}`, socket: { remoteAddress: '127.0.0.1' } },
    res,
  );
  const body = JSON.parse(res.body || '{}');
  const job = body.job;
  const last = String(body.log ?? '')
    .trim()
    .split(/\n/)
    .pop();
  process.stdout.write(`\r${String(job?.status).padEnd(12)} ${last ?? ''}`.slice(0, 140));
  if (!job) {
    console.error('\njob missing', body);
    process.exit(1);
  }
  if (job.status === 'succeeded' || job.status === 'failed' || job.status === 'cancelled') {
    console.log('\n');
    console.log(JSON.stringify({ id: job.id, status: job.status, error: job.error, output: job.output }, null, 2));
    const outDir =
  job.output?.dir ||
  path.join('D:\\Local_AI\\projects\\simple\\jobs', id, 'output');
    const mp4 = path.join(outDir, 'animate.mp4');
    console.log('mp4', mp4, 'exists=', fs.existsSync(mp4));
    if (fs.existsSync(mp4)) {
      const probe = spawnSync(
        'ffprobe',
        ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,sample_rate,channels', '-of', 'json', mp4],
        { encoding: 'utf8' },
      );
      console.log('ffprobe', probe.stdout);
    }
    const framesDir = path.join(outDir, 'frames');
    const frames = fs.existsSync(framesDir)
      ? fs.readdirSync(framesDir).filter((n) => n.endsWith('.png')).map((n) => path.join(framesDir, n))
      : [];
    console.log('subtitle frames', frames);
    console.log('subtitle meta', job.output?.subtitle);
    process.exit(job.status === 'succeeded' ? 0 : 1);
  }
  if (Date.now() > deadline) {
    console.error('\ntimeout');
    process.exit(1);
  }
}
