/**
 * 运镜风格对比：p09 × push/left/breathe/still，无配音无字幕无补帧。
 * node packages/plugin/scripts/build.mjs; node scripts/verify-motion-styles.mjs
 */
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

const comic = tools.find((t) => t.name === 'ws_comic');
if (!comic) throw new Error('ws_comic 未注册');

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

async function waitJob(id) {
  const deadline = Date.now() + 8 * 60 * 1000;
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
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
    process.stdout.write(`\r[${id}] ${String(job?.status).padEnd(12)} ${last ?? ''}`.slice(0, 140));
    if (!job) throw new Error(`job missing ${id}`);
    if (job.status === 'succeeded' || job.status === 'failed' || job.status === 'cancelled') {
      console.log('');
      return job;
    }
    if (Date.now() > deadline) throw new Error(`timeout ${id}`);
  }
}

const motions = ['push', 'left', 'breathe', 'still'];
const results = [];

for (const motion of motions) {
  const submitted = await comic.execute({
    action: 'animate',
    project: 'hanami_training_8p',
    panels: ['p09'],
    seconds: 2.6,
    fps: 24,
    strength: 30,
    zoom: 1.055,
    transition: 0,
    motion,
    ease: 'smooth',
    dof: 0.5,
    handheld: 0,
    audio: 'none',
    subtitle: 'none',
    interp: 'none',
  });
  if (!submitted?.ok || !submitted.job?.id) {
    console.error('submit fail', motion, submitted);
    process.exit(1);
  }
  const job = await waitJob(submitted.job.id);
  if (job.status !== 'succeeded') {
    console.error('failed', motion, job.error);
    process.exit(1);
  }
  const mp4 = path.join(job.output?.dir || '', 'animate.mp4');
  const size = fs.existsSync(mp4) ? fs.statSync(mp4).size : 0;
  results.push({ motion, id: job.id, mp4, bytes: size });
  console.log(JSON.stringify(results[results.length - 1]));
}

console.log('\n=== motion style clips ===');
for (const row of results) {
  console.log(`${row.motion.padEnd(8)} ${row.id}  ${(row.bytes / 1024).toFixed(1)} KB  ${row.mp4}`);
}
