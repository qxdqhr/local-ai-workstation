/**
 * 一次性迁移：把组件里写死的 `/api/...` 换成 `api('/...')`。
 *
 *   node packages/ui/scripts/migrate-api-base.mjs           # 只报告，不写文件
 *   node packages/ui/scripts/migrate-api-base.mjs --apply    # 写入
 *
 * 幂等：迁移过的文件里不再有 `/api<引号>` 字面量，重跑是空操作。
 * 只处理 workstation/components/*.tsx；页面（app/**）属于壳，另行处置。
 */

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const apply = process.argv.includes('--apply');
const workstation = process.cwd();
const componentsDir = join(workstation, 'components');

const PATTERNS = [
  { name: 'fetch', re: /(\bfetch\()\s*(["'`])\/api(\/[^"'`\n]*)\2/g, to: '$1api($2$3$2)' },
  { name: 'eventsource', re: /(\bEventSource\()\s*(["'`])\/api(\/[^"'`\n]*)\2/g, to: '$1api($2$3$2)' },
  { name: 'jsx-attr', re: /\b(src|href)=\{\s*(["'`])\/api(\/[^"'`\n]*)\2\s*\}/g, to: '$1={api($2$3$2)}' },
  { name: 'assign', re: /\b(const|let)\s+(\w+)\s*=\s*(["'`])\/api(\/[^"'`\n]*)\3/g, to: '$1 $2 = api($3$4$3)' },
];

function addImport(source) {
  const existing = /^import \{([^}]*)\} from '@ws\/ui';\s*$/m.exec(source);
  if (existing) {
    const names = existing[1]
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (names.includes('api')) return source;
    return source.replace(existing[0], `import { ${[...names, 'api'].join(', ')} } from '@ws/ui';`);
  }
  const line = "import { api } from '@ws/ui';";
  const directive = /^"use client";\s*\n/m.exec(source);
  if (directive) return source.replace(directive[0], `${directive[0]}\n${line}\n`);
  return `${line}\n${source}`;
}

const files = readdirSync(componentsDir)
  .filter((name) => name.endsWith('.tsx'))
  .map((name) => join(componentsDir, name))
  .filter((file) => statSync(file).isFile());

const report = [];
let total = 0;

for (const file of files) {
  const original = readFileSync(file, 'utf8');
  let next = original;
  const hits = {};

  for (const { name, re, to } of PATTERNS) {
    const before = next;
    next = next.replace(re, to);
    if (next !== before) {
      hits[name] = (before.match(re) ?? []).length;
    }
  }

  const changed = next !== original;
  if (!changed) continue;

  if (next.includes('api(') && !next.includes("from '@ws/ui'")) next = addImport(next);
  else if (next.includes('api(')) next = addImport(next);

  const leftovers = [...next.matchAll(/["'`]\/api\//g)].length;
  report.push({ file: relative(workstation, file), hits, leftovers });

  if (apply) writeFileSync(file, next, 'utf8');
}

for (const entry of report) {
  total += Object.values(entry.hits).reduce((sum, value) => sum + value, 0);
  console.log(
    `${entry.file.padEnd(38)} ${Object.entries(entry.hits)
      .map(([key, value]) => `${key}:${value}`)
      .join(' ')
      .padEnd(34)} 剩余字面量:${entry.leftovers}`,
  );
}

console.log(`\n${report.length} 个文件，${total} 处替换${apply ? '（已写入）' : '（dry-run，未写入）'}`);