/**
 * 整部漫画公用 LoRA 组合的挑选（2026-11-21）。
 *
 * 背景：`scripts/comic/lora-presets.json` 里已经有若干「组合」（可在界面里选），
 * 但自动出片（热点 / 自定义主题）这条路径从来不选组合 → compile 解析出 0 条 LoRA，
 * 出来的图就是裸底模，细节和风格都差一截。
 *
 * 这里负责：从可用组合里挑一组（按项目种子随机，或用指定 id），并做三重体检
 * （底模一致 / 文件在盘上 / 与当前底模兼容），避免挑到"文件缺失"的组合导致整片出图失败。
 */
import fs from 'node:fs';
import path from 'node:path';
import { localAiRoot } from '../config.ts';
import { listLoras } from './loras.ts';
import type { LoraSpec } from './types.ts';

export interface LoraPresetFile {
  version?: number;
  items: Array<{
    id: string;
    name: string;
    modelVersion: string;
    revision?: number;
    note?: string;
    loras: LoraSpec[];
    updatedAt?: string;
  }>;
}

export interface PickedLora {
  /** 命中的组合（none / 无可用组合时为空） */
  preset?: { id: string; name: string; revision: number };
  /** 要写进 comic.json 的公共组合快照 */
  loras: LoraSpec[];
  /** 给人看的一句话（写进日志） */
  label: string;
  /** 被跳过的组合及原因 */
  skipped: { name: string; reason: string }[];
}

export type LoraChoice = 'random' | 'none' | string;

function presetsFile(): string {
  return path.join(localAiRoot(), 'scripts', 'comic', 'lora-presets.json');
}

export function loadLoraPresets(): LoraPresetFile['items'] {
  const file = presetsFile();
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as LoraPresetFile;
    return Array.isArray(parsed?.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

/** 组合能不能用：底模一致、文件在盘上、与目标底模兼容。返回空数组表示可用。 */
export function presetProblems(
  preset: LoraPresetFile['items'][number],
  modelVersion: string,
): string[] {
  const problems: string[] = [];
  if (preset.modelVersion && modelVersion && preset.modelVersion !== modelVersion) {
    problems.push(`底模不同（组合 ${preset.modelVersion} vs 当前 ${modelVersion}）`);
  }
  const catalog = listLoras();
  for (const entry of preset.loras ?? []) {
    const asset = catalog.find((item) => item.name === entry.name);
    if (!asset) problems.push(`清单里没有 ${entry.name}`);
    else if (!asset.present) problems.push(`文件缺失 ${entry.name}`);
    else if (modelVersion && !asset.compatibleWith(modelVersion)) problems.push(`底模不兼容 ${entry.name}`);
  }
  return problems;
}

/**
 * 不适合「整片公用」的组合（2026-11-21）。
 *
 * 随机挑的时候要把这类剔掉，否则整部漫画的身材/年龄会被一条滑块 LoRA 带跑：
 * - 滑块类（kind=slider）：控制身材、年龄、肌肉量 —— 每格都会变
 * - 名字带体型/怀孕/年龄词的
 * 用户手动指定时仍然允许（他就是要这个效果）。
 */
const RISKY_NAME = /sagging|breast|breasts|pregnan|muscle|slider|age[_-]?slider|loli|chubby|fat/i;

function riskyLoras(preset: LoraPresetFile['items'][number]): string[] {
  const catalog = listLoras();
  const hits: string[] = [];
  for (const entry of preset.loras ?? []) {
    const asset = catalog.find((item) => item.name === entry.name);
    if (asset?.kind === 'slider' || RISKY_NAME.test(entry.name)) hits.push(entry.name);
  }
  return hits;
}

/**
 * 挑一组公用 LoRA。
 * - `choice === 'none'`：不挂（用户明确关掉时）
 * - `choice` 是具体 id：用它，不可用则抛错（别静默降级，否则以为挂了其实没挂）
 * - `choice === 'random'`（默认）：在可用组合里按 seed 随机；一个都不可用就返回空并说明原因
 */
export function pickLoraPreset(opts: {
  choice?: LoraChoice;
  seed?: number;
  modelVersion?: string;
}): PickedLora {
  const choice = (opts.choice ?? 'random').trim();
  const modelVersion = opts.modelVersion ?? '';
  if (choice === 'none') return { loras: [], label: '未挂 LoRA（手动关闭）', skipped: [] };

  const all = loadLoraPresets();
  const skipped: { name: string; reason: string }[] = [];
  const usable: LoraPresetFile['items'] = [];
  for (const preset of all) {
    const problems = presetProblems(preset, modelVersion);
    if (problems.length) {
      skipped.push({ name: preset.name, reason: problems.join('；') });
      continue;
    }
    // 随机挑的时候避开身材/年龄滑块类组合（整片公用的东西不能逐格变形）
    if (choice === 'random') {
      const risky = riskyLoras(preset);
      if (risky.length) {
        skipped.push({ name: preset.name, reason: `含体型/年龄类 LoRA（${risky.join('、')}），随机挑不选` });
        continue;
      }
    }
    usable.push(preset);
  }

  if (!usable.length) {
    return {
      loras: [],
      label: `没有可用组合${skipped.length ? `（跳过 ${skipped.length} 组：${skipped[0].reason}）` : ''}`,
      skipped,
    };
  }

  if (choice !== 'random') {
    const hit = usable.find((preset) => preset.id === choice || preset.name === choice);
    if (!hit) {
      const why = skipped.find((item) => item.name === choice);
      throw new Error(why ? `组合「${choice}」不可用：${why.reason}` : `组合「${choice}」不存在`);
    }
    return {
      preset: { id: hit.id, name: hit.name, revision: hit.revision ?? 1 },
      loras: hit.loras.map((item) => ({ ...item })),
      label: `${hit.name}（${hit.loras.length} 条，指定）`,
      skipped,
    };
  }

  const seed = opts.seed ?? Date.now();
  const index = Math.abs(Math.trunc(seed)) % usable.length;
  const hit = usable[index];
  return {
    preset: { id: hit.id, name: hit.name, revision: hit.revision ?? 1 },
    loras: hit.loras.map((item) => ({ ...item })),
    label: `${hit.name}（${hit.loras.length} 条，按种子 ${index + 1}/${usable.length} 选中）`,
    skipped,
  };
}
