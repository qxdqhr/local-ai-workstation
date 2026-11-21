/**
 * 续跑已有项目（2026-11-21）。
 *
 * 场景：custom-hot-video 跑到一半被 45 分钟作业超时掐断（32 格按 2 分钟/格算要 64 分钟），
 * 但图还在断点续跑地生成。这个脚本复用 runHotVideoOnce，把「建项目」换成「直接用已有项目」，
 * 于是剩下没出的格补完 → 拼页 → 配音 → 2.5D → 成片。
 *
 * 用法：node scripts/custom-video-resume.mjs --project hot-1121-161174 --pages 16
 */
import fs from 'node:fs';
import path from 'node:path';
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
const pages = Number(arg('pages', '16')) || 16;
const videoSize = arg('videoSize', 'vertical');

const entry = path.join(root, '.runtime', 'resume-entry.ts');
fs.mkdirSync(path.dirname(entry), { recursive: true });
fs.writeFileSync(
  entry,
  `import { runHotVideoOnce } from '../packages/core/src/schedule/runner-hot-video.ts';
import { loadSpec } from '../packages/core/src/comic/spec.ts';
export async function run(plan, project) {
  const { specPath } = loadSpec(project);
  return runHotVideoOnce(plan, {
    // 已经有项目了：直接返回它的名字与规格路径，跳过写稿与建项目
    createHotComic: async () => ({
      dryRun: false,
      name: project,
      specPath,
      hot: { id: 'resume', source: 'custom', title: '', url: '', date: '', state: 'pending' },
      script: { title: '', theme: '', pages: [] },
      projectName: project,
    }),
  });
}
`,
  'utf8',
);

const out = path.join(root, '.runtime', 'resume.mjs');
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
const plan = { id: 'custom-resume', kind: 'hot-video', enabled: true, intervalHours: 12, videoSize, pages };
console.log(`[resume] project=${project} pages=${pages} size=${videoSize}`);
const result = await mod.run(plan, project);
console.log(JSON.stringify({ ok: result.ok, error: result.error, summary: result.summary }, null, 2));
if (result.summary?.videoPath) console.log(`VIDEO=${result.summary.videoPath}`);
process.exit(result.ok ? 0 : 1);
