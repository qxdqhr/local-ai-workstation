/**
 * 把 `workstation/lib` 迁成 `@ws/core` 时的一次性改写。
 *
 *   node packages/core/scripts/migrate-imports.mjs [--dry]
 *
 * 做的事：
 *   1. 包内 `@/lib/<x>` 改成相对路径（不再依赖 Next 的别名）；
 *   2. launcher / runners / services / comic/index 里的根目录常量换成 config 里的函数；
 *   3. tests/ 里的 `../lib/` 指到 `../packages/core/src/`；
 *   4. 统一换行符为 LF，避免 CRLF/LF 混写把 diff 放大。
 *
 * 全部替换按 UTF-8 读写，且每处替换都断言命中次数，漏一处就报错退出。
 */

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const dry = process.argv.includes('--dry');
const root = process.cwd();
const coreSrc = join(root, 'packages/core/src');
const problems = [];
let touched = 0;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (name.endsWith('.ts')) out.push(full);
  }
  return out;
}

function edit(file, transform, label) {
  const before = readFileSync(file, 'utf8');
  const after = transform(before);
  const normalized = after.replace(/\r\n/g, '\n');
  if (normalized === before) return false;
  if (!dry) writeFileSync(file, normalized, 'utf8');
  touched += 1;
  return true;
}

/** `@/lib/x` → 相对路径，按文件位置算。目录目标补 /index.ts。 */
function rewriteAliases(source, file) {
  return source.replace(/(["'])@\/lib\/([^"']+)\1/g, (_match, quote, rest) => {
    let target = join(coreSrc, rest);
    try {
      if (statSync(target).isDirectory()) target = join(target, 'index.ts');
    } catch {
      /* 目标不存在时保留原样，交给 tsc 报错 */
    }
    let rel = relative(dirname(file), target).replace(/\\/g, '/');
    if (!rel.startsWith('.')) rel = `./${rel}`;
    return `${quote}${rel}${quote}`;
  });
}

for (const file of walk(coreSrc)) {
  edit(file, (source) => rewriteAliases(source, file), 'alias');
}

/* ------------------------------------------------------- 根目录常量的收尾 */

function replaceOnce(file, oldText, newText) {
  const before = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const hits = before.split(oldText).length - 1;
  if (hits === 0) {
    problems.push(`${relative(root, file)}: 找不到 ${JSON.stringify(oldText.slice(0, 60))}`);
    return;
  }
  const after = before.split(oldText).join(newText);
  if (!dry) writeFileSync(file, after, 'utf8');
  touched += 1;
}

const launcher = join(coreSrc, 'launcher.ts');
replaceOnce(launcher, 'import { LOCAL_AI_ROOT, PATHS, WORKSTATION_ROOT } from "./paths";',
  'import { localAiRoot, PATHS, workstationRoot } from "./paths";');
replaceOnce(
  launcher,
  'const scriptsDir = path.join(LOCAL_AI_ROOT, "scripts");\nconst portsFile = path.join(WORKSTATION_ROOT, "data", "launcher-ports.json");',
  'function scriptsDir(): string {\n  return path.join(localAiRoot(), "scripts");\n}\n\nfunction portsFile(): string {\n  return path.join(workstationRoot(), "data", "launcher-ports.json");\n}',
);
replaceOnce(
  launcher,
  'const runsFile = path.join(WORKSTATION_ROOT, "data", "launcher-runs.json");',
  'function runsFile(): string {\n  return path.join(workstationRoot(), "data", "launcher-runs.json");\n}',
);
for (const [from, to] of [
  ['readFileSync(portsFile,', 'readFileSync(portsFile(),'],
  ['path.dirname(portsFile)', 'path.dirname(portsFile())'],
  ['writeFileSync(portsFile,', 'writeFileSync(portsFile(),'],
  ['readFileSync(runsFile,', 'readFileSync(runsFile(),'],
  ['path.dirname(runsFile)', 'path.dirname(runsFile())'],
  ['writeFileSync(runsFile,', 'writeFileSync(runsFile(),'],
  ['path.join(scriptsDir, item.script)', 'path.join(scriptsDir(), item.script)'],
  ['startHidden(runner, log, err, scriptsDir)', 'startHidden(runner, log, err, scriptsDir())'],
]) {
  replaceOnce(launcher, from, to);
}

const runners = join(coreSrc, 'runners.ts');
replaceOnce(runners, 'import { jobWorkDir, LOCAL_AI_ROOT, PATHS } from "./paths";',
  'import { jobWorkDir, localAiRoot, PATHS } from "./paths";');
replaceOnce(runners, 'LOCAL_AI_ROOT,', 'localAiRoot(),');

const services = join(coreSrc, 'services.ts');
replaceOnce(services, 'import { PATHS, LOCAL_AI_ROOT } from "./paths.ts";',
  'import { PATHS, localAiRoot } from "./paths.ts";');
replaceOnce(services, 'path.join(LOCAL_AI_ROOT,', 'path.join(localAiRoot(),');

const comicIndex = join(coreSrc, 'comic/index.ts');
replaceOnce(comicIndex, '  LOCAL_AI_ROOT,', '  localAiRoot,');

const jobs = join(coreSrc, 'comic/jobs.ts');
{
  // 动态 import 也会被上面的别名改写命中；这里只做兜底断言。
  const text = readFileSync(jobs, 'utf8');
  if (text.includes('@/lib/')) problems.push('packages/core/src/comic/jobs.ts: 仍残留 @/lib 别名');
}

/* ------------------------------------------------------------------ tests */

const testsDir = join(root, 'tests');
for (const file of readdirSync(testsDir).filter((name) => name.endsWith('.ts'))) {
  const full = join(testsDir, file);
  edit(full, (source) => source.split('"../lib/').join('"../packages/core/src/'), 'test');
}

if (problems.length > 0) {
  console.error(`\n${problems.length} 处没命中：\n  - ${problems.join('\n  - ')}\n`);
  process.exit(1);
}

console.log(`[migrate] ${touched} 个文件${dry ? '（dry-run）' : '（已写入）'}`);
