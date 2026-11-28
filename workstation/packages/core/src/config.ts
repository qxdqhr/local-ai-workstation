/**
 * 引擎配置入口。
 *
 * 唯一用户配置是 `<root>/config.json`（LOCAL_AI_CONFIG 可覆盖）。
 * 插件的 DSH Config 只作为 bootstrap：文件里没写的字段才用它。
 * 不再写个人默认路径；空值表示“未配置/自动探测”，由 doctor 给出可操作错误。
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  setSettingsBootstrap,
  loadSettings,
  mergeSettings,
  saveSettings,
  settingsFileFor,
  type LoadedSettings,
  type LocalAiSettings,
  type SettingsBootstrap,
} from './settings.ts';

export interface CoreConfig extends SettingsBootstrap {
  /** 根目录，含 models/ tools/ projects/ config.json。 */
  root?: string;
  /** workstation 目录；默认 root/workstation。 */
  workstation?: string;
}

let override: CoreConfig = {};
let cached: LoadedSettings | null = null;
let cachedKey = '';

function localAiHomeFromEnv(): string | undefined {
  const env = process.env.LOCAL_AI_HOME?.trim();
  if (!env || env === 'undefined') return undefined;
  return env;
}

function defaultRoot(): string {
  const env = localAiHomeFromEnv();
  if (env) return path.resolve(env);
  const cwd = process.cwd();
  return path.basename(cwd).toLowerCase() === 'workstation' ? path.resolve(cwd, '..') : path.resolve(cwd);
}

function bootstrapRoot(): string {
  return path.resolve(localAiHomeFromEnv() || override.root || defaultRoot());
}

/** 覆盖推导出的根目录。插件在 apply 里调用；可多次调用，后写的字段生效。 */
export function configureCore(next: CoreConfig): void {
  override = { ...override, ...next };
  setSettingsBootstrap(override);
  cached = null;
  cachedKey = '';
}

/** 主要给测试/设置页用：恢复默认推导并清缓存。 */
export function resetCoreConfig(): void {
  override = {};
  setSettingsBootstrap({});
  cached = null;
  cachedKey = '';
}

function mtimeOf(file: string): number {
  try {
    return fs.statSync(file).mtimeMs;
  } catch {
    return 0;
  }
}

/** 当前配置（含问题列表）。文件改动或 configureCore 后自动重读。 */
export function currentSettings(): LoadedSettings {
  const root = bootstrapRoot();
  const file = settingsFileFor(root);
  const key = `${JSON.stringify(override)}|${process.env.LOCAL_AI_CONFIG ?? ''}|${file}|${mtimeOf(file)}`;
  if (cached === null || key !== cachedKey) {
    cached = loadSettings(override);
    cachedKey = key;
  }
  return cached;
}

export function getSettings(): LocalAiSettings {
  return currentSettings().settings;
}

export function getSettingsIssues() {
  return currentSettings().issues;
}

/** 设置页保存后调用，下一次读取会重新加载。 */
export function reloadSettings(): void {
  cached = null;
  cachedKey = '';
}

export function localAiRoot(): string {
  return getSettings().root;
}

/** Source files can be checked out separately from local projects and runtime files. */
export function localAiSourceRoot(): string {
  return path.resolve(process.env.LOCAL_AI_SOURCE_ROOT?.trim() || localAiRoot());
}

export function workstationRoot(): string {
  return getSettings().workstation;
}

export function configuredDevice(): string {
  return getSettings().device;
}

export function configuredServices() {
  return getSettings().services;
}

/** 写配置文件；保存成功后清缓存。 */
export function persistSettings(next: LocalAiSettings): string {
  const file = saveSettings(next);
  reloadSettings();
  return file;
}

export { loadSettings, mergeSettings, saveSettings, settingsFileFor };
export type { LocalAiSettings, LoadedSettings, SettingsBootstrap };
