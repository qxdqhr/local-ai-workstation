/**
 * 换机器自检（2026-11-20）。
 *
 * 目的：`npm run doctor` 一条命令看清「这台机器上路径解析成什么」，
 * 迁移到新电脑时第一步就跑它，比对着报错猜快得多。
 *
 * 输出分三段：
 * 1. 根与数据目录（root 从哪来、各目录存不存在）
 * 2. 外部程序（python / ffmpeg / bili CLI / 词格工具）解析到哪个路径
 * 3. 需要人工带过去的文件（config.json / secrets / credentials / 计划文件）
 */
import fs from 'node:fs';
import path from 'node:path';
import { PATHS, localAiRoot, workstationRoot } from '../packages/core/src/paths.ts';
import { resolvePython } from '../packages/core/src/comic/python.ts';
import { resolveUserPython } from '../packages/core/src/proc.ts';
import { BILI_EXE_OR_ENV, biliHints } from '../packages/core/src/publish/providers/bilibili.ts';

const mark = (ok) => (ok ? '✔' : '✘');
const line = (ok, label, value) => console.log(`${mark(ok)} ${label.padEnd(18)} ${value}`);
const exists = (p) => Boolean(p) && fs.existsSync(p);

console.log('\n== 根目录 ==');
const root = localAiRoot();
line(exists(root), 'LOCAL_AI_HOME', root);
line(exists(workstationRoot()), 'workstation', workstationRoot());
for (const key of ['jobsDir', 'logsDir', 'workJobs', 'comfy', 'indexTts', 'rvc', 'gptsovits', 'lyricGrid']) {
  const value = PATHS[key];
  if (typeof value !== 'string') continue;
  line(exists(value), key, value);
}

console.log('\n== 外部程序 ==');
const python = (() => {
  try {
    return resolvePython();
  } catch (error) {
    return `(解析失败: ${error instanceof Error ? error.message : String(error)})`;
  }
})();
line(exists(python), 'comic python', python);
// ComfyUI 实际用的是 resolveUserPython()（config.comfyPython 只是可选项，常常是空）
const comfyPython = (() => {
  try { return PATHS.comfyPython || resolveUserPython(); } catch { return ''; }
})();
line(exists(comfyPython), 'comfy python', comfyPython || '(未找到)');
line(exists(PATHS.gptsovitsPython), 'gptsovits python', PATHS.gptsovitsPython || '(空)');
line(exists(PATHS.rvcPython), 'rvc python', PATHS.rvcPython || '(空)');
const ffmpeg = path.join(PATHS.ffmpegDir || '', 'ffmpeg.exe');
line(exists(ffmpeg), 'ffmpeg', PATHS.ffmpegDir || '(未找到 ffmpeg 目录)');
line(exists(BILI_EXE_OR_ENV()), 'bili CLI', BILI_EXE_OR_ENV());
line(exists(path.join(PATHS.lyricGrid, 'node_modules', 'next')), '词格工具依赖', PATHS.lyricGrid);

console.log('\n== 需要人工带过去的文件 ==');
const must = [
  path.join(root, 'config.json'),
  path.join(root, 'workstation', 'data', 'secrets', 'civitai-token.json'),
  path.join(root, 'workstation', 'data', 'schedule', 'plans.json'),
  path.join(root, 'workstation', 'data', 'prompts', 'prompts.json'),
  path.join(root, 'scripts', 'comic', 'promptlib.json'),
  path.join(process.env.USERPROFILE ?? process.env.HOME ?? '', '.dsh', '.credentials.yaml'),
];
for (const file of must) line(exists(file), path.basename(file), file);

console.log('\n== bili CLI 查找说明 ==');
for (const hint of biliHints()) console.log(`  · ${hint}`);
console.log('');
