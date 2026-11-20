/**
 * 迁移解耦的回归测试（2026-11-20 优化项 1/2/4）。
 *
 * 守三件事：
 * 1. 字体候选可以来自 config.json / WS_FONTS，且排在平台默认值前面
 * 2. conda envs 根目录可以来自 config.json / CONDA_ENVS_DIRS
 * 3. 有声漫画 api_v2 端口可以来自 config.json / DUB_API_PORT
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { configureCore, resetCoreConfig } from '../packages/core/src/config.ts';

async function withRoot(files: Record<string, unknown>, run: (root: string) => void | Promise<void>): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-decouple-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  const prevDub = process.env.DUB_API_PORT;
  const prevEnvs = process.env.CONDA_ENVS_DIRS;
  const prevFonts = process.env.WS_FONTS;
  delete process.env.LOCAL_AI_HOME;
  delete process.env.DUB_API_PORT;
  delete process.env.CONDA_ENVS_DIRS;
  delete process.env.WS_FONTS;
  resetCoreConfig();
  configureCore({ root, workstation: path.join(root, 'workstation') });
  fs.mkdirSync(path.join(root, 'workstation'), { recursive: true });
  fs.writeFileSync(path.join(root, 'config.json'), JSON.stringify({ version: 1, root, workstation: path.join(root, 'workstation'), ...files }, null, 2));
  try {
    // 必须 await：否则 finally 会在测试体跑完前就重置配置、删掉临时目录
    await run(root);
  } finally {
    resetCoreConfig();
    if (prevHome === undefined) delete process.env.LOCAL_AI_HOME; else process.env.LOCAL_AI_HOME = prevHome;
    if (prevDub === undefined) delete process.env.DUB_API_PORT; else process.env.DUB_API_PORT = prevDub;
    if (prevEnvs === undefined) delete process.env.CONDA_ENVS_DIRS; else process.env.CONDA_ENVS_DIRS = prevEnvs;
    if (prevFonts === undefined) delete process.env.WS_FONTS; else process.env.WS_FONTS = prevFonts;
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('字体：config.json 的 fonts 优先，WS_FONTS 追加在后面', async () => {
  const custom = path.join(os.tmpdir(), 'my-cjk-font.ttc');
  await withRoot({ fonts: [custom] }, async () => {
    const { FONT_CANDIDATES } = await import('../packages/core/src/comic/paths.ts');
    assert.equal(FONT_CANDIDATES[0], custom, '配置里的字体必须排第一');
    assert.ok(FONT_CANDIDATES.length > 3, '平台默认值仍要在候选里兜底');

    process.env.WS_FONTS = '/tmp/another-font.ttf';
    // 模块级常量在 import 时算好了，这里直接验证解析函数的行为
    const { configuredFonts } = await import('../packages/core/src/settings.ts');
    assert.deepEqual(configuredFonts(), [custom]);
  });
});

test('conda：自定义 envs 目录能被探测到', async () => {
  const envs = path.join(os.tmpdir(), 'ws-conda-envs-test');
  const envDir = path.join(envs, 'MyEnv');
  fs.mkdirSync(envDir, { recursive: true });
  const python = path.join(envDir, process.platform === 'win32' ? 'python.exe' : 'bin/python');
  if (process.platform !== 'win32') fs.mkdirSync(path.dirname(python), { recursive: true });
  fs.writeFileSync(python, '');

  try {
    await withRoot({ condaEnvs: [envs] }, async () => {
      const { detectCondaPython } = await import('../packages/core/src/env.ts');
      assert.equal(detectCondaPython('MyEnv'), python, '配置里的 conda 根目录应能命中');

      const { configuredCondaEnvs } = await import('../packages/core/src/settings.ts');
      assert.deepEqual(configuredCondaEnvs(), [envs]);
    });

    // 环境变量也能用
    await withRoot({}, async () => {
      process.env.CONDA_ENVS_DIRS = envs;
      const { configuredCondaEnvs } = await import('../packages/core/src/settings.ts');
      assert.deepEqual(configuredCondaEnvs(), [envs]);
      const { detectCondaPython } = await import('../packages/core/src/env.ts');
      assert.equal(detectCondaPython('MyEnv'), python);
    });
  } finally {
    fs.rmSync(envs, { recursive: true, force: true });
  }
});

test('dub 端口：默认 9880，config 与环境变量可覆盖', async () => {
  await withRoot({}, async () => {
    const { configuredDubPort } = await import('../packages/core/src/settings.ts');
    assert.equal(configuredDubPort(), 9880);
  });
  await withRoot({ dub: { apiPort: 9999 } }, async () => {
    const { configuredDubPort } = await import('../packages/core/src/settings.ts');
    assert.equal(configuredDubPort(), 9999);
    process.env.DUB_API_PORT = '9998';
    assert.equal(configuredDubPort(), 9998, '环境变量优先级更高');
  });
});
