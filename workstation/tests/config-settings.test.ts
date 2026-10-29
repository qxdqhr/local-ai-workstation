/**
 * 统一配置。运行：node tests/config-settings.test.ts
 *
 * 钉住：文件优先、缺失回退、端口校验、保存 round-trip。
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { loadSettings, mergeSettings, saveSettings, settingsFileFor } from '../packages/core/src/settings.ts';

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

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-settings-'));
const previousConfig = process.env.LOCAL_AI_CONFIG;
const previousHome = process.env.LOCAL_AI_HOME;
delete process.env.LOCAL_AI_CONFIG;
delete process.env.LOCAL_AI_HOME;

try {
  console.log('缺失配置');
  const missing = loadSettings({ root, ffmpegDir: 'fallback' });
  check('root 用 bootstrap', missing.settings.root, path.resolve(root));
  check('配置文件路径', missing.file, path.join(root, 'config.json'));
  check('不存在标记', missing.exists, false);
  check('仍有 warn', missing.issues.some((item) => item.level === 'warn'), true);
  check('ffmpeg 回退', missing.settings.ffmpegDir, 'fallback');
  check('默认端口', missing.settings.services.comfyui.port, 8188);

  console.log('\n文件优先');
  fs.writeFileSync(
    path.join(root, 'config.json'),
    JSON.stringify({
      root,
      python: { rvc: 'E:\\envs\\rvc\\python.exe' },
      services: {
        comfyui: { port: 9100, enabled: false },
        indextts: { port: 9100 },
      },
      features: { model3d: false },
      download: { concurrency: 99 },
    }),
    'utf8',
  );
  const loaded = loadSettings({ root, ffmpegDir: 'fallback' });
  check('文件 root', loaded.settings.root, path.resolve(root));
  check('文件 python', loaded.settings.python.rvc, 'E:\\envs\\rvc\\python.exe');
  check('文件端口', loaded.settings.services.comfyui.port, 9100);
  check('文件启用开关', loaded.settings.services.comfyui.enabled, false);
  check('重复端口回退', loaded.settings.services.indextts.port, 7860);
  check('端口重复报错', loaded.issues.some((item) => item.level === 'error' && item.field.includes('indextts')), true);
  check('功能开关', loaded.settings.features.model3d, false);
  check('并发钳制', loaded.settings.download.concurrency, 4);

  console.log('\nPUT 合并');
  const changed = mergeSettings(loaded.settings, {
    root,
    python: { rvc: 'F:\\rvc\\python.exe' },
    services: { comfyui: { port: 9200, enabled: false } },
  });
  check('合并端口', changed.next.services.comfyui.port, 9200);
  check('合并启用', changed.next.services.comfyui.enabled, false);
  check('合并 Python', changed.next.python.rvc, 'F:\\rvc\\python.exe');
  const badPort = mergeSettings(loaded.settings, { services: { comfyui: { port: 70000 } } });
  check('越界端口报错', badPort.issues.length > 0, true);
  const dupPort = mergeSettings(loaded.settings, { services: { comfyui: { port: 7860 } } });
  check('重复端口报错', dupPort.issues.some((item) => item.includes('重复')), true);

  console.log('\n保存 round-trip');
  const target = path.join(root, 'saved.json');
  saveSettings(loaded.settings, target);
  const saved = JSON.parse(fs.readFileSync(target, 'utf8')) as { services: { comfyui: { port: number } } };
  check('保存端口', saved.services.comfyui.port, 9100);
  check('settingsFileFor', settingsFileFor(root), path.join(root, 'config.json'));

  console.log(`\n${pass} 通过 / ${fail} 失败`);
  process.exit(fail ? 1 : 0);
} finally {
  if (previousConfig === undefined) delete process.env.LOCAL_AI_CONFIG;
  else process.env.LOCAL_AI_CONFIG = previousConfig;
  if (previousHome === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = previousHome;
  fs.rmSync(root, { recursive: true, force: true });
}
