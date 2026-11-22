/**
 * 只重跑成片后处理（不重做 animate），用来快速迭代音效/拟声字/立体声。
 * 用法：node scripts/recompose.mjs --project hot-1122-161359 [--video animate.1080x1920.mp4]
 */
import path from 'node:path';
import fs from 'node:fs';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const arg = (name, fallback = '') => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

const project = arg('project');
if (!project) {
  console.error('缺少 --project');
  process.exit(2);
}
const dir = path.join('D:/Local_AI/projects/comic', project);
const videoName = arg('video', 'animate.1080x1920.mp4');
const mainVideo = path.join(dir, 'animate', videoName);
if (!fs.existsSync(mainVideo)) {
  console.error('找不到主片:', mainVideo);
  process.exit(2);
}

const entry = path.join(root, '.runtime', 'recompose-entry.ts');
fs.mkdirSync(path.dirname(entry), { recursive: true });
fs.writeFileSync(
  entry,
  `import { composeHotVideo } from '../packages/core/src/schedule/hot-compose.ts';
import { loadScript } from '../packages/core/src/script/disk.ts';
export async function run(mainVideo, project, panelDurations) {
  const script = loadScript(project).script;
  const outVideo = mainVideo.replace(/\\.mp4$/i, '.hot.mp4');
  await composeHotVideo({
    mainVideo,
    outVideo,
    script,
    panelDurations,
    transition: 0.18,
    log: (line) => console.log('[compose]', line),
  });
  return outVideo;
}
`,
  'utf8',
);

const out = path.join(root, '.runtime', 'recompose.mjs');
await build({
  entryPoints: [entry],
  outfile: out,
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  tsconfig: path.join(root, 'tsconfig.json'),
  logLevel: 'warning',
});
const mod = await import(`file://${out.replaceAll('\\', '/')}`);

// 格时长：优先用 shots.json 里的 seconds，没有就按 32 格均分主片时长
const spec = JSON.parse(fs.readFileSync(path.join(dir, 'comic.json'), 'utf8'));
const shotFile = path.join(dir, 'shots.json');
const durations = [];
const probe = await import('node:child_process');
const ffprobe = 'D:/Local_AI/tools/ffmpeg/bin/ffprobe.exe';
const dur = Number(
  probe
    .execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mainVideo])
    .toString()
    .trim(),
);
const ids = spec.panels.map((p) => p.id);
const per = dur / ids.length;
for (let i = 0; i < ids.length; i += 1) durations.push(Number(per.toFixed(3)));
if (fs.existsSync(shotFile)) console.log('[recompose] shots.json 存在，但时长仍按主片均分（动画已是既成事实）');
const result = await mod.run(mainVideo, project, durations);
console.log('OUT=', result);
