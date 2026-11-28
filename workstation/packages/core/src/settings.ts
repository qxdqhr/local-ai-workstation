/**
 * 统一配置。唯一用户配置在 `<root>/config.json`（可用 LOCAL_AI_CONFIG 覆盖）。
 *
 * 这里不读 DSH 插件配置：`configureCore` 的 bootstrap 值由调用方传进来，
 * 文件里没写的字段才用 bootstrap。这样 CLI、测试、插件共用同一套规则。
 */

import fs from "node:fs";
import path from "node:path";
import type { ServiceId } from "./types.ts";
import { SERVICE_DEFAULTS, SERVICE_IDS as SERVICE_IDS_SOURCE } from "./types.ts";

export interface ServiceSetting {
  port: number;
  enabled: boolean;
}

export interface LocalAiSettings {
  version: 1;
  root: string;
  workstation: string;
  device: string;
  services: Record<ServiceId, ServiceSetting>;
  download: {
    proxy: string;
    hfEndpoint: string;
    concurrency: number;
  };
  ui: {
    locale: string;
  };
  /**
   * 字体候选（按顺序取第一个存在的）。出图/字幕都用这份。
   * 不填就用按平台猜的默认清单（Windows msyh/simhei、macOS PingFang、Linux Noto CJK）。
   */
  fonts?: string[];
  /**
   * conda 的 envs 根目录候选（`<envs>/<环境名>/python.exe`）。
   * 迁移到新机器、conda 装在非常规位置时填这里，或设环境变量 `CONDA_ENVS_DIRS`。
   */
  condaEnvs?: string[];
  /** 有声漫画用的 GPT-SoVITS api_v2（默认 9880）；端口被占时改这里。 */
  dub?: { apiPort: number };
}

export interface SettingsIssue {
  level: "error" | "warn";
  field: string;
  message: string;
}

export interface LoadedSettings {
  settings: LocalAiSettings;
  issues: SettingsIssue[];
  file: string;
  exists: boolean;
}

export interface SettingsBootstrap {
  root?: string;
  workstation?: string;
}

/** 服务清单不再在这里重复（AUDIT-002）：id 与默认端口都来自 types.ts 的 SERVICE_DEFAULTS。 */
const SERVICE_IDS: ServiceId[] = [...SERVICE_IDS_SOURCE];

const DEFAULT_SERVICES: Record<ServiceId, ServiceSetting> = Object.fromEntries(
  SERVICE_DEFAULTS.map((item) => [item.id, { port: item.port, enabled: true }]),
) as Record<ServiceId, ServiceSetting>;

/** 测试误写 `process.env.LOCAL_AI_HOME = undefined` 时 Node 会落成字面量 "undefined"。 */
function localAiHomeFromEnv(): string | undefined {
  const env = process.env.LOCAL_AI_HOME?.trim();
  if (!env || env === "undefined") return undefined;
  return env;
}

function defaultRoot(): string {
  const env = localAiHomeFromEnv();
  if (env) return path.resolve(env);
  const cwd = process.cwd();
  return path.basename(cwd).toLowerCase() === "workstation" ? path.resolve(cwd, "..") : path.resolve(cwd);
}

function asStringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const list = value.filter((item): item is string => typeof item === "string" && Boolean(item.trim()));
  return list.length ? list.map((item) => item.trim()) : undefined;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asPort(value: unknown, fallback: number): number {
  const port = typeof value === "number" ? value : Number(value);
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : fallback;
}

function readJson(file: string, issues: SettingsIssue[]): Record<string, unknown> | null {
  if (!fs.existsSync(file)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      issues.push({ level: "error", field: "$", message: "config.json 必须是对象" });
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    issues.push({
      level: "error",
      field: "$",
      message: `config.json 不是合法 JSON：${error instanceof Error ? error.message : String(error)}`,
    });
    return null;
  }
}

/** 配置文件位置。root 用绝对路径；LOCAL_AI_CONFIG 优先。 */
export function settingsFileFor(root: string): string {
  const explicit = process.env.LOCAL_AI_CONFIG?.trim();
  return path.resolve(explicit || path.join(root, "config.json"));
}

export function loadSettings(bootstrap: SettingsBootstrap = {}): LoadedSettings {
  const issues: SettingsIssue[] = [];
  let root = path.resolve(localAiHomeFromEnv() || bootstrap.root || defaultRoot());
  let file = settingsFileFor(root);
  const raw = readJson(file, issues);
  const exists = fs.existsSync(file);

  if (raw && typeof raw.root === "string" && raw.root.trim()) {
    root = path.resolve(path.dirname(file), raw.root);
    // 文件里换了 root，但配置本身仍在原位置；不跟着换，避免“文件搬走”的歧义。
  }

  const rawServices = raw && typeof raw.services === "object" && raw.services ? (raw.services as Record<string, unknown>) : {};
  const services = {} as Record<ServiceId, ServiceSetting>;
  const usedPorts = new Map<number, ServiceId>();
  for (const id of SERVICE_IDS) {
    const item = rawServices[id] && typeof rawServices[id] === "object" ? (rawServices[id] as Record<string, unknown>) : {};
    const fallback = DEFAULT_SERVICES[id];
    const port = asPort(item.port, fallback.port);
    if (port !== fallback.port && (port < 1 || port > 65535)) {
      issues.push({ level: "error", field: `services.${id}.port`, message: `端口 ${String(item.port)} 不在 1–65535` });
    }
    if (usedPorts.has(port)) {
      issues.push({
        level: "error",
        field: `services.${id}.port`,
        message: `端口 ${port} 与 ${usedPorts.get(port)} 重复，已回退默认值`,
      });
      services[id] = { ...fallback };
      usedPorts.set(fallback.port, id);
    } else {
      services[id] = { port, enabled: asBool(item.enabled, fallback.enabled) };
      usedPorts.set(port, id);
    }
  }

  const rawDownload = raw && typeof raw.download === "object" && raw.download ? (raw.download as Record<string, unknown>) : {};
  const rawDub = raw && typeof raw.dub === "object" && raw.dub ? (raw.dub as Record<string, unknown>) : {};
  const rawUi = raw && typeof raw.ui === "object" && raw.ui ? (raw.ui as Record<string, unknown>) : {};

  const settings: LocalAiSettings = {
    version: 1,
    root,
    workstation: path.resolve(root, asString(raw?.workstation, bootstrap.workstation || "workstation")),
    device: asString(raw?.device, "cuda:0"),
    services,
    download: {
      proxy: asString(rawDownload.proxy, ""),
      hfEndpoint: asString(rawDownload.hfEndpoint, "https://hf-mirror.com"),
      concurrency: Math.max(1, Math.min(4, Number(rawDownload.concurrency) || 2)),
    },
    ui: {
      locale: asString(rawUi.locale, "zh-CN"),
    },
    fonts: asStringList(raw?.fonts),
    condaEnvs: asStringList(raw?.condaEnvs),
    dub: { apiPort: asPort(rawDub.apiPort, 9880) },
  };

  if (!exists) {
    issues.push({ level: "warn", field: "$", message: `还没有配置文件，已用默认值：${file}` });
  }
  if (!fs.existsSync(settings.root)) {
    issues.push({ level: "warn", field: "root", message: `root 不存在：${settings.root}` });
  }
  if (!fs.existsSync(settings.workstation)) {
    issues.push({ level: "warn", field: "workstation", message: `workstation 不存在：${settings.workstation}` });
  }

  return { settings, issues, file, exists };
}

/** PUT /config 的合并与校验：只接受已知字段；端口冲突/越界返回 issues。 */
export function mergeSettings(current: LocalAiSettings, raw: unknown): { next: LocalAiSettings; issues: string[] } {
  const issues: string[] = [];
  const body = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const bodyServices = body.services && typeof body.services === "object" ? (body.services as Record<string, unknown>) : {};
  const bodyDownload = body.download && typeof body.download === "object" ? (body.download as Record<string, unknown>) : {};
  const bodyUi = body.ui && typeof body.ui === "object" ? (body.ui as Record<string, unknown>) : {};

  const rootText = String(body.root ?? current.root).trim() || current.root;
  const root = path.resolve(rootText);
  const workstationText =
    String(body.workstation ?? current.workstation ?? path.join(root, "workstation")).trim() ||
    path.join(root, "workstation");
  const next: LocalAiSettings = {
    version: 1,
    root,
    workstation: path.resolve(workstationText),
    device: typeof body.device === "string" ? body.device : current.device,
    services: { ...current.services },
    download: {
      proxy: typeof bodyDownload.proxy === "string" ? bodyDownload.proxy : current.download.proxy,
      hfEndpoint:
        typeof bodyDownload.hfEndpoint === "string" ? bodyDownload.hfEndpoint : current.download.hfEndpoint,
      concurrency: Math.max(1, Math.min(4, Number(bodyDownload.concurrency) || current.download.concurrency)),
    },
    ui: {
      locale: typeof bodyUi.locale === "string" ? bodyUi.locale : current.ui.locale,
    },
    fonts: Array.isArray(body.fonts) ? body.fonts.filter((item): item is string => typeof item === "string" && Boolean(item.trim())) : current.fonts,
    condaEnvs: Array.isArray(body.condaEnvs)
      ? body.condaEnvs.filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
      : current.condaEnvs,
    dub: {
      apiPort: asPort(
        (body.dub && typeof body.dub === "object" ? (body.dub as Record<string, unknown>).apiPort : undefined) ??
          current.dub?.apiPort,
        9880,
      ),
    },
  };

  const used = new Set<number>();
  for (const id of Object.keys(next.services) as Array<keyof typeof next.services>) {
    const item =
      bodyServices[id] && typeof bodyServices[id] === "object" ? (bodyServices[id] as Record<string, unknown>) : {};
    const old = current.services[id];
    const port = Number(item.port ?? old.port);
    const enabled = typeof item.enabled === "boolean" ? item.enabled : old.enabled;
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      issues.push(`${id} 端口需是 1–65535 的整数`);
      continue;
    }
    if (used.has(port)) {
      issues.push(`${id} 端口 ${port} 与其他服务重复`);
      continue;
    }
    used.add(port);
    next.services[id] = { port, enabled };
  }
  return { next, issues };
}

/** 原子保存。只写 schema 字段；调用方应先用 loadSettings 合并。 */
export function saveSettings(next: LocalAiSettings, file?: string): string {
  const target = file ? path.resolve(file) : settingsFileFor(next.root);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  fs.renameSync(tmp, target);
  return target;
}

export function defaultSettings(): LocalAiSettings {
  return loadSettings().settings;
}

export { DEFAULT_SERVICES, SERVICE_IDS };

/**
 * 字体 / conda / dub 端口的便捷读取。
 *
 * 注意：这几个函数**不**走 config.ts 的缓存（那会形成 settings → config → settings 的循环），
 * 直接用文件里的值，没有就回默认。渲染一帧才读一次，开销可以忽略。
 */
/**
 * 这几项读取要跟着「调用方注入的 root」走（测试用 configureCore、插件用 bootstrap）。
 * settings.ts 不能 import config.ts（那会循环），所以由 config.ts 把 bootstrap 推过来。
 */
let settingsBootstrap: SettingsBootstrap = {};

export function setSettingsBootstrap(next: SettingsBootstrap): void {
  settingsBootstrap = { ...next };
}

function readSettings(): LocalAiSettings {
  try {
    return loadSettings(settingsBootstrap).settings;
  } catch {
    return loadSettings({}).settings;
  }
}

/** 字体候选（设置里没写就返回空数组，由 comic/paths.ts 决定平台默认值）。 */
export function configuredFonts(): string[] {
  const list = readSettings().fonts;
  return Array.isArray(list) ? list.filter((item) => typeof item === 'string' && item.trim()) : [];
}

/** conda envs 根目录候选（设置优先，其次是环境变量 `CONDA_ENVS_DIRS`，最后是平台默认）。 */
export function configuredCondaEnvs(): string[] {
  const list = readSettings().condaEnvs;
  const fromFile = Array.isArray(list) ? list.filter((item) => typeof item === 'string' && item.trim()) : [];
  if (fromFile.length) return fromFile;
  const env = (process.env.CONDA_ENVS_DIRS ?? '').trim();
  return env ? env.split(path.delimiter).map((item) => item.trim()).filter(Boolean) : [];
}

/** 有声漫画 api_v2 端口（默认 9880，可用 `DUB_API_PORT` 覆盖）。 */
export function configuredDubPort(): number {
  const fromEnv = Number(process.env.DUB_API_PORT);
  if (Number.isInteger(fromEnv) && fromEnv > 0 && fromEnv < 65536) return fromEnv;
  const port = Number(readSettings().dub?.apiPort);
  return Number.isInteger(port) && port > 0 && port < 65536 ? port : 9880;
}
