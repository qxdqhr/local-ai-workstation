/**
 * 模型目录扫描。运行：node tests/model-catalog.test.ts
 *
 * 不联网：只验证 catalog -> 本机文件状态的映射、目标路径约束。
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { configureCore, resetCoreConfig } from '../packages/core/src/config.ts';
import { catalogView, loadCatalog } from '../packages/core/src/models/catalog.ts';

let pass = 0;
let fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}\n      期望 ${e}\n      实际 ${a}`);
  }
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-models-'));
const catalogFile = path.join(root, 'scripts', 'comic', 'catalog.json');
fs.mkdirSync(path.dirname(catalogFile), { recursive: true });
fs.mkdirSync(path.join(root, 'models', 'comfyui', 'checkpoints'), { recursive: true });
fs.writeFileSync(
  path.join(root, 'models', 'comfyui', 'checkpoints', 'ok.safetensors'),
  Buffer.alloc(4),
);
fs.writeFileSync(
  path.join(root, 'models', 'comfyui', 'checkpoints', 'bad.safetensors.part'),
  Buffer.alloc(2),
);

fs.writeFileSync(
  catalogFile,
  JSON.stringify({
    schema: 1,
    items: [
      { id: 'ok', label: 'OK', kind: 'checkpoint', target: 'comfyui/checkpoints/ok.safetensors', bytes: 4, urls: [] },
      { id: 'bad', label: 'BAD', kind: 'checkpoint', target: 'comfyui/checkpoints/bad.safetensors', bytes: 8, urls: [] },
      { id: 'missing', label: 'MISSING', kind: 'vae', target: 'comfyui/vae/none.safetensors', bytes: 8, urls: [] },
      { id: 'escape', label: 'ESCAPE', kind: 'vae', target: '../escape.safetensors', bytes: 1, urls: [] },
    ],
  }),
  'utf8',
);

configureCore({ root, workstation: root, ffmpegDir: '' });
try {
  console.log('catalog');
  const items = loadCatalog();
  check('条目数', items.length, 4);
  const view = catalogView();
  check('已安装', view.find((item) => item.id === 'ok')?.status, 'installed');
  check('不完整（.part）', view.find((item) => item.id === 'bad')?.status, 'partial');
  check('缺失', view.find((item) => item.id === 'missing')?.status, 'missing');
  check('越界目标不读盘', view.find((item) => item.id === 'escape')?.status, 'missing');
  check('实际大小', view.find((item) => item.id === 'ok')?.actualBytes, 4);
} finally {
  resetCoreConfig();
  fs.rmSync(root, { recursive: true, force: true });
}

if (fail) {
  console.error(`\n${fail} 失败 / ${pass} 通过`);
  process.exit(1);
}
console.log(`\n全部通过（${pass} 项）`);
