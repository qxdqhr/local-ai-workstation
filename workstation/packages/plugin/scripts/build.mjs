/**
 * 构建 `@local/local-ai-workstation` 的两个半身。
 *
 *   node packages/plugin/scripts/build.mjs        # 构建
 *   node packages/plugin/scripts/build.mjs --check # 只构建并检查产物
 *
 * 产出：
 *   dist/host.js     ESM，跑在宿主进程里（注册 webServer 路由、工具）
 *   dist/client.js   lazy-CJS 工厂，由 /plugins 下发给浏览器
 *   .build/styles.ts Tailwind 编译结果，作为字符串被 client 打包进去
 *
 * 客户端产物必须长成 `window.__ModuleLoader__.load({ id, factory(require) })`：
 * 模块表里的 `react` 只能通过 factory 的 require 拿到，不能自带一份 React。
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const pkgDir = resolve(here, '..');
const workstation = resolve(pkgDir, '..', '..');

const buildDir = join(pkgDir, '.build');
const distDir = join(pkgDir, 'dist');
const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));

const fail = (message) => {
  console.error(`\n[build] ${message}\n`);
  process.exit(1);
};

// Direct invocation must also pass before touching artifacts.
for (const [label, cli, args] of [
  ['boundaries', 'dependency-cruiser/bin/dependency-cruiser.mjs', ['packages', '--config', '.dependency-cruiser.cjs']],
  ['types', 'typescript/bin/tsc', ['--noEmit', '--incremental', 'false']],
]) {
  console.log('[build] checking ' + label);
  execFileSync(process.execPath, [join(workstation, 'node_modules', cli), ...args], { cwd: workstation, stdio: 'inherit' });
}

rmSync(buildDir, { recursive: true, force: true });
rmSync(distDir, { recursive: true, force: true });
mkdirSync(buildDir, { recursive: true });
mkdirSync(distDir, { recursive: true });

/* ---------------------------------------------------------------- styles */

function tailwindCli() {
  const manifestPath = require.resolve('@tailwindcss/cli/package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.tailwindcss;
  if (!bin) fail('@tailwindcss/cli 没有声明 bin');
  return join(dirname(manifestPath), bin);
}

const cssOut = join(buildDir, 'tailwind.css');
try {
  execFileSync(
    process.execPath,
    [tailwindCli(), '-i', join(pkgDir, 'src/client/styles.css'), '-o', cssOut, '--minify'],
    { cwd: workstation, stdio: 'inherit' },
  );
} catch (error) {
  fail(`Tailwind 编译失败：${String(error)}`);
}

let css = readFileSync(cssOut, 'utf8');
if (!css.includes('--color-ws-bg')) fail('编译后的 CSS 里找不到 @theme token，Tailwind 没有读到 styles.css');
if (css.includes('*, ::before, ::after') || css.includes('*,::before,::after')) {
  fail('编译后的 CSS 里出现了 preflight 通配重置 —— 这会打坏宿主界面，检查 @import');
}

/*
 * Tailwind 把主题变量写在 `:root, :host` 上。那是全局命名空间：`--spacing`、
 * `--radius-lg` 这类通用名一旦覆盖宿主同名变量，宿主组件会跟着变。
 * 变量收进 `.ws-app` 与 `.ws-scope`。服务台只用 `.ws-scope`，不套 `.ws-app`，
 * 否则 legacy 的 `button {}` 会盖掉 `.ws-btn`。
 */
if (css.includes('@layer theme{:root,:host{')) {
  css = css.replace('@layer theme{:root,:host{', '@layer theme{.ws-app,.ws-scope{');
}
if (css.includes(':root,:host')) fail('主题变量没有被收进 .ws-app，仍会污染宿主 :root');

writeFileSync(join(buildDir, 'styles.ts'), `export const STYLESHEET = ${JSON.stringify(css)};\n`);

/* ------------------------------------------------------------------ host */

/**
 * `@ws/core` / `@ws/ui` 指向工作区里的源码包。
 *
 * 不靠 tsconfig 的 paths：esbuild 对「映射到 tsconfig 目录之外」的 paths 处理不稳，
 * 之前 `@ws/ui` 能过、`@ws/core` 不能过就是这个原因。这里显式解析，规则简单：
 * 有同名文件用文件，否则补 `.ts`，再否则按目录取 index.ts。
 */
const wsWorkspace = {
  name: 'ws-workspace',
  setup(esbuild) {
    esbuild.onResolve({ filter: /^@ws\/(core|ui)(\/.*)?$/ }, (args) => {
      const match = /^@ws\/(core|ui)(?:\/(.*))?$/.exec(args.path);
      if (!match) return null;
      const base = join(pkgDir, '..', match[1], 'src');
      const rest = match[2];
      const candidates = rest
        ? [join(base, rest), join(base, `${rest}.ts`), join(base, rest, 'index.ts')]
        : [join(base, 'index.ts')];
      for (const candidate of candidates) {
        try {
          if (statSync(candidate).isFile()) return { path: candidate };
        } catch {
          /* 试下一个 */
        }
      }
      return { errors: [{ text: `无法解析 ${args.path}（试过 ${candidates.join(', ')}）` }] };
    });
  },
};

await build({
  entryPoints: [join(pkgDir, 'src/host/index.ts')],
  outfile: join(distDir, 'host.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  plugins: [wsWorkspace],
  logLevel: 'warning',
});

/* ---------------------------------------------------------------- client */

const bodyOut = join(buildDir, 'client.body.js');
await build({
  entryPoints: [join(pkgDir, 'src/client/index.tsx')],
  outfile: bodyOut,
  bundle: true,
  platform: 'browser',
  format: 'cjs',
  target: 'es2022',
  jsx: 'automatic',
  plugins: [wsWorkspace],
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
  logLevel: 'warning',
});

const body = readFileSync(bodyOut, 'utf8');
if (/\bimport\s+[^;]*\bfrom\b/.test(body)) fail('客户端产物里还有 ESM import，格式不对');

const wrapped = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(pkg.name)},
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
${body}
    return module.exports;
  },
});
`;

writeFileSync(join(distDir, 'client.js'), wrapped);

/* ------------------------------------------------------- standalone window */

/**
 * 独立浏览器窗口：自带 React，不依赖宿主 ModuleLoader。
 * 这不是 DSH 的第二个面板，而是同一套 API 的另一个视图。
 */
await build({
  entryPoints: [join(pkgDir, 'src/client/window.tsx')],
  outfile: join(distDir, 'window.js'),
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2022',
  jsx: 'automatic',
  plugins: [wsWorkspace],
  logLevel: 'warning',
});

/* ----------------------------------------------------------------- verify */

const hostText = readFileSync(join(distDir, 'host.js'), 'utf8');
const clientText = readFileSync(join(distDir, 'client.js'), 'utf8');
const windowText = readFileSync(join(distDir, 'window.js'), 'utf8');
if (!/export\s*\{[^}]*apply/.test(hostText) && !/export\s+(async\s+)?function\s+apply/.test(hostText))
  fail('dist/host.js 没有导出 apply');
if (!clientText.includes('__ModuleLoader__.load')) fail('dist/client.js 缺少 ModuleLoader 外壳');
if (!clientText.includes('data-plugin-css')) fail('dist/client.js 没有带上样式注入逻辑');
if (clientText.length < 10_000) fail(`dist/client.js 只有 ${clientText.length} 字节，样式可能没打进去`);
if (!windowText.includes('ws-window-root')) fail('dist/window.js 缺少独立窗口挂载点');
if (windowText.length < 20_000) fail(`dist/window.js 只有 ${windowText.length} 字节，React 可能没有打进去`);

console.log(
  [
    '',
    '[build] ok',
    `  dist/host.js    ${(hostText.length / 1024).toFixed(1)} KB`,
    `  dist/client.js  ${(clientText.length / 1024).toFixed(1)} KB`,
    `  dist/window.js  ${(windowText.length / 1024).toFixed(1)} KB`,
    `  tailwind.css    ${(css.length / 1024).toFixed(1)} KB (无 preflight)`,
    '',
  ].join('\n'),
);
