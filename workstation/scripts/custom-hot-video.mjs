/**
 * 自定义主题一键出有声漫画（2026-11-21）。
 *
 * 用途：用户给一个题目（不是热点），走与「热点成片」完全相同的管线：
 *   写稿（DeepSeek 两段式）→ 出图 32 格 → 拼 16 页 → 绑定声线 → 配音 → 2.5D 成片 → 字幕
 *
 * 与正式管线的唯一差别：选题和角色由参数指定，不读热点池、不抽签。
 *
 * 用法：
 *   node scripts/custom-hot-video.mjs --title "题目" --pages 16 --cast shinosawa_hiro,kuramoto_china
 *   （--note 可放故事设定，会拼进选题摘要给模型）
 */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

function arg(name, fallback = '') {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const title = arg('title');
if (!title) {
  console.error('缺少 --title（主题）');
  process.exit(2);
}
const note = arg('note');
const pages = Number(arg('pages', '16')) || 16;
const castKeys = arg('cast')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const shotStyle = arg('shotStyle', 'balanced');
const loraPreset = arg('lora', 'random'); // random | none | 组合 id/名称
const maxPanels = Math.max(2, Math.min(4, Number(arg('maxPanels', '4')) || 4));
const flipArg = arg('flip', 'on');
const flipSeconds = flipArg === 'off' ? 0 : Number(arg('flipSeconds', '0.35')) || 0.35;
const layout = arg('layout', 'auto'); // auto=LLM 逐页定格数；fixed=每页 maxPanels

// 把入口写成一个临时 TS 文件再用 esbuild 打包：这样能直接复用 core 里的模块与 tsconfig paths
const entryFile = path.join(root, '.runtime', 'custom-video-entry.ts');
fs.mkdirSync(path.dirname(entryFile), { recursive: true });
fs.writeFileSync(
  entryFile,
  `import { runHotVideoOnce } from '../packages/core/src/schedule/runner-hot-video.ts';
import { createHotComic } from '../packages/core/src/comic/hot-auto.ts';
export async function run(plan, hot, castKeys, loraPreset, maxPanels, flipSeconds, layout) {
  return runHotVideoOnce(plan, {
    createHotComic: (opts) => createHotComic({
      ...opts,
      hot,
      castKeys,
      loraPreset,
      maxPanels,
    }),
  });
}
`,
  'utf8',
);

const outFile = path.join(root, '.runtime', 'custom-video.mjs');
await build({
  entryPoints: [entryFile],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  tsconfig: path.join(root, 'tsconfig.json'),
  logLevel: 'warning',
});

const { run } = await import(`file://${outFile.replaceAll('\\', '/')}`);

const hot = {
  id: `custom-${Date.now()}`,
  source: 'custom',
  title,
  url: '',
  date: new Date().toISOString().slice(0, 10),
  state: 'pending',
  heat: 0,
};

const plan = {
  id: 'custom-video',
  kind: 'hot-video',
  enabled: true,
  intervalHours: 12,
  videoSize: 'vertical',
  pages,
  shotStyle,
  maxPanels: layout === 'fixed' ? maxPanels : maxPanels,
  flipSeconds,
};

console.log(`[custom] 主题：${title}`);
console.log(`[custom] 角色：${castKeys.join(', ') || '(随机)'} | 页数：${pages} | 景别：${shotStyle} | LoRA 组合：${loraPreset}`);
if (note) console.log(`[custom] 设定：${note.slice(0, 120)}…`);

// 设定作为「选题摘要」喂给模型：hot.title 是主题，note 追加到标题后面当补充说明
if (note) hot.title = `${title}\n\n【设定补充】${note}`;

console.log(`[custom] 分镜：每页 1~${maxPanels} 格（${layout}）| 翻页 ${flipSeconds ? flipSeconds + 's' : '关'}`);
const result = await run(plan, hot, castKeys, loraPreset, maxPanels, flipSeconds, layout);
const summary = result.summary ?? {};
console.log(JSON.stringify({ ok: result.ok, error: result.error, summary }, null, 2));
if (summary.videoPath) console.log(`VIDEO=${summary.videoPath}`);
process.exit(result.ok ? 0 : 1);
