/**
 * 统一配置。唯一用户配置在 `<root>/config.json`（可用 LOCAL_AI_CONFIG 覆盖）。
 *
 * 这里不读 DSH 插件配置：`configureCore` 的 bootstrap 值由调用方传进来，
 * 文件里没写的字段才用 bootstrap。这样 CLI、测试、插件共用同一套规则。
 */

import fs from "node:fs";
import path from "node:path";
import type { ServiceId } from "./types.ts";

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

const SERVICE_IDS: ServiceId[] = ["comfyui", "indextts", "indextts-worker", "rvc", "uvr", "gptsovits", "lyricgrid"];

const DEFAULT_SERVICES: Record<ServiceId, ServiceSetting> = {
  comfyui: { port: 8188, enabled: true },
  indextts: { port: 7860, enabled: true },
  "indextts-worker": { port: 7861, enabled: true },
  rvc: { port: 7865, enabled: true },
  uvr: { port: 9873, enabled: true },
  gptsovits: { port: 9874, enabled: true },
  lyricgrid: { port: 3100, enabled: true },
};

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
    root = path.resolve(raw.root);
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
  const rawUi = raw && typeof raw.ui === "object" && raw.ui ? (raw.ui as Record<string, unknown>) : {};

  const settings: LocalAiSettings = {
    version: 1,
    root,
    workstation: path.resolve(asString(raw?.workstation, bootstrap.workstation || path.join(root, "workstation"))),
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
