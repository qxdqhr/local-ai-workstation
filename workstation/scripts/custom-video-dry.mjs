/**
 * dryRun 冒烟：验证「自定义主题 + 指定角色」能生成脚本（不出图、不花钱太多）。
 * 用法：node scripts/custom-video-dry.mjs --title "..." --cast a,b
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

const title = arg('title', '测试题目');
const castKeys = arg('cast').split(',').map((s) => s.trim()).filter(Boolean);
const pages = Number(arg('pages', '16')) || 16;

const entry = path.join(root, '.runtime', 'dry-entry.ts');
fs.mkdirSync(path.dirname(entry), { recursive: true });
fs.writeFileSync(
  entry,
  `import { createHotComic } from '../packages/core/src/comic/hot-auto.ts';
export async function dry(hot, castKeys, pages) {
  return createHotComic({ dryRun: true, pages, shotStyle: 'balanced', hot, castKeys });
}
`,
  'utf8',
);

const out = path.join(root, '.runtime', 'dry.mjs');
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
const hot = {
  id: `custom-dry-${Date.now()}`,
  source: 'custom',
  title,
  url: '',
  date: new Date().toISOString().slice(0, 10),
  state: 'pending',
};
const result = await mod.dry(hot, castKeys, pages);
console.log('项目名:', result.projectName);
console.log('角色:', result.castPicked.join(', '));
console.log('页数:', result.script.pages.length);
console.log('标题:', result.script.title);
const first = result.script.pages[0]?.panels?.[0];
console.log('第1页第1格场景:', String(first?.scene ?? '').slice(0, 120));
console.log('第1页第1格提示词:', String(first?.prompt ?? '').slice(0, 160));
console.log('对白示例:', JSON.stringify(result.script.pages[0]?.panels?.[0]?.dialogue ?? []).slice(0, 200));
