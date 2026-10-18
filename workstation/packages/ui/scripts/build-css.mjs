/**
 * 给 Next 壳生成 Tailwind 产物。
 *
 *   node packages/ui/scripts/build-css.mjs
 *
 * 输出 `workstation/app/ws-tailwind.css`（入库）。之所以要一个独立文件而不是走
 * PostCSS：插件壳用同一份 CSS 入口却是 esbuild 打包，两条链共用同一份源码更省事。
 *
 * 两条硬校验与插件构建一致：不许出现 preflight，`@theme` 变量必须收进 `.ws-app`。
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const uiDir = resolve(here, '..');
const workstation = resolve(uiDir, '..', '..');
const input = join(uiDir, 'src/styles.css');
const output = join(workstation, 'app/ws-tailwind.css');

function fail(message) {
  console.error(`\n[css] ${message}\n`);
  process.exit(1);
}

function tailwindCli() {
  const manifestPath = require.resolve('@tailwindcss/cli/package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.tailwindcss;
  if (!bin) fail('@tailwindcss/cli 没有声明 bin');
  return join(dirname(manifestPath), bin);
}

mkdirSync(dirname(output), { recursive: true });

try {
  execFileSync(process.execPath, [tailwindCli(), '-i', input, '-o', output, '--minify'], {
    cwd: workstation,
    stdio: 'inherit',
  });
} catch (error) {
  fail(`Tailwind 编译失败：${String(error)}`);
}

let css = readFileSync(output, 'utf8');
if (!css.includes('--color-ws-bg')) fail('产物里找不到 @theme token');
if (css.includes('*, ::before, ::after') || css.includes('*,::before,::after')) {
  fail('产物里出现了 preflight 通配重置');
}
if (css.includes('@layer theme{:root,:host{')) {
  css = css.replace('@layer theme{:root,:host{', '@layer theme{.ws-app,.ws-scope{');
}
if (css.includes(':root,:host')) fail('主题变量没有收进 .ws-app');
writeFileSync(output, css, 'utf8');

console.log(`[css] ok  app/ws-tailwind.css  ${(css.length / 1024).toFixed(1)} KB`);
