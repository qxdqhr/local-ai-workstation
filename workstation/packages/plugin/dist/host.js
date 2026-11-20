var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// packages/core/src/settings.ts
import fs from "node:fs";
import path from "node:path";
function defaultRoot() {
  const env = process.env.LOCAL_AI_HOME?.trim();
  if (env) return path.resolve(env);
  const cwd = process.cwd();
  return path.basename(cwd).toLowerCase() === "workstation" ? path.resolve(cwd, "..") : path.resolve(cwd);
}
function asString(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}
function asBool(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}
function asPort(value, fallback) {
  const port = typeof value === "number" ? value : Number(value);
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : fallback;
}
function readJson(file2, issues) {
  if (!fs.existsSync(file2)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(file2, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      issues.push({ level: "error", field: "$", message: "config.json \u5FC5\u987B\u662F\u5BF9\u8C61" });
      return null;
    }
    return parsed;
  } catch (error) {
    issues.push({
      level: "error",
      field: "$",
      message: `config.json \u4E0D\u662F\u5408\u6CD5 JSON\uFF1A${error instanceof Error ? error.message : String(error)}`
    });
    return null;
  }
}
function settingsFileFor(root) {
  const explicit = process.env.LOCAL_AI_CONFIG?.trim();
  return path.resolve(explicit || path.join(root, "config.json"));
}
function loadSettings(bootstrap = {}) {
  const issues = [];
  let root = path.resolve(process.env.LOCAL_AI_HOME?.trim() || bootstrap.root || defaultRoot());
  let file2 = settingsFileFor(root);
  const raw = readJson(file2, issues);
  const exists = fs.existsSync(file2);
  if (raw && typeof raw.root === "string" && raw.root.trim()) {
    root = path.resolve(raw.root);
  }
  const rawServices = raw && typeof raw.services === "object" && raw.services ? raw.services : {};
  const services = {};
  const usedPorts = /* @__PURE__ */ new Map();
  for (const id of SERVICE_IDS) {
    const item = rawServices[id] && typeof rawServices[id] === "object" ? rawServices[id] : {};
    const fallback = DEFAULT_SERVICES[id];
    const port = asPort(item.port, fallback.port);
    if (port !== fallback.port && (port < 1 || port > 65535)) {
      issues.push({ level: "error", field: `services.${id}.port`, message: `\u7AEF\u53E3 ${String(item.port)} \u4E0D\u5728 1\u201365535` });
    }
    if (usedPorts.has(port)) {
      issues.push({
        level: "error",
        field: `services.${id}.port`,
        message: `\u7AEF\u53E3 ${port} \u4E0E ${usedPorts.get(port)} \u91CD\u590D\uFF0C\u5DF2\u56DE\u9000\u9ED8\u8BA4\u503C`
      });
      services[id] = { ...fallback };
      usedPorts.set(fallback.port, id);
    } else {
      services[id] = { port, enabled: asBool(item.enabled, fallback.enabled) };
      usedPorts.set(port, id);
    }
  }
  const rawDownload = raw && typeof raw.download === "object" && raw.download ? raw.download : {};
  const rawUi = raw && typeof raw.ui === "object" && raw.ui ? raw.ui : {};
  const settings = {
    version: 1,
    root,
    workstation: path.resolve(asString(raw?.workstation, bootstrap.workstation || path.join(root, "workstation"))),
    device: asString(raw?.device, "cuda:0"),
    services,
    download: {
      proxy: asString(rawDownload.proxy, ""),
      hfEndpoint: asString(rawDownload.hfEndpoint, "https://hf-mirror.com"),
      concurrency: Math.max(1, Math.min(4, Number(rawDownload.concurrency) || 2))
    },
    ui: {
      locale: asString(rawUi.locale, "zh-CN")
    }
  };
  if (!exists) {
    issues.push({ level: "warn", field: "$", message: `\u8FD8\u6CA1\u6709\u914D\u7F6E\u6587\u4EF6\uFF0C\u5DF2\u7528\u9ED8\u8BA4\u503C\uFF1A${file2}` });
  }
  if (!fs.existsSync(settings.root)) {
    issues.push({ level: "warn", field: "root", message: `root \u4E0D\u5B58\u5728\uFF1A${settings.root}` });
  }
  if (!fs.existsSync(settings.workstation)) {
    issues.push({ level: "warn", field: "workstation", message: `workstation \u4E0D\u5B58\u5728\uFF1A${settings.workstation}` });
  }
  return { settings, issues, file: file2, exists };
}
function mergeSettings(current3, raw) {
  const issues = [];
  const body = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const bodyServices = body.services && typeof body.services === "object" ? body.services : {};
  const bodyDownload = body.download && typeof body.download === "object" ? body.download : {};
  const bodyUi = body.ui && typeof body.ui === "object" ? body.ui : {};
  const rootText = String(body.root ?? current3.root).trim() || current3.root;
  const root = path.resolve(rootText);
  const workstationText = String(body.workstation ?? current3.workstation ?? path.join(root, "workstation")).trim() || path.join(root, "workstation");
  const next = {
    version: 1,
    root,
    workstation: path.resolve(workstationText),
    device: typeof body.device === "string" ? body.device : current3.device,
    services: { ...current3.services },
    download: {
      proxy: typeof bodyDownload.proxy === "string" ? bodyDownload.proxy : current3.download.proxy,
      hfEndpoint: typeof bodyDownload.hfEndpoint === "string" ? bodyDownload.hfEndpoint : current3.download.hfEndpoint,
      concurrency: Math.max(1, Math.min(4, Number(bodyDownload.concurrency) || current3.download.concurrency))
    },
    ui: {
      locale: typeof bodyUi.locale === "string" ? bodyUi.locale : current3.ui.locale
    }
  };
  const used = /* @__PURE__ */ new Set();
  for (const id of Object.keys(next.services)) {
    const item = bodyServices[id] && typeof bodyServices[id] === "object" ? bodyServices[id] : {};
    const old = current3.services[id];
    const port = Number(item.port ?? old.port);
    const enabled = typeof item.enabled === "boolean" ? item.enabled : old.enabled;
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      issues.push(`${id} \u7AEF\u53E3\u9700\u662F 1\u201365535 \u7684\u6574\u6570`);
      continue;
    }
    if (used.has(port)) {
      issues.push(`${id} \u7AEF\u53E3 ${port} \u4E0E\u5176\u4ED6\u670D\u52A1\u91CD\u590D`);
      continue;
    }
    used.add(port);
    next.services[id] = { port, enabled };
  }
  return { next, issues };
}
function saveSettings(next, file2) {
  const target = file2 ? path.resolve(file2) : settingsFileFor(next.root);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(next, null, 2)}
`, "utf8");
  fs.renameSync(tmp, target);
  return target;
}
var SERVICE_IDS, DEFAULT_SERVICES;
var init_settings = __esm({
  "packages/core/src/settings.ts"() {
    "use strict";
    SERVICE_IDS = ["comfyui", "indextts", "indextts-worker", "rvc", "uvr", "gptsovits"];
    DEFAULT_SERVICES = {
      comfyui: { port: 8188, enabled: true },
      indextts: { port: 7860, enabled: true },
      "indextts-worker": { port: 7861, enabled: true },
      rvc: { port: 7865, enabled: true },
      uvr: { port: 9873, enabled: true },
      gptsovits: { port: 9874, enabled: true }
    };
  }
});

// packages/core/src/config.ts
import fs2 from "node:fs";
import path2 from "node:path";
function defaultRoot2() {
  const env = process.env.LOCAL_AI_HOME?.trim();
  if (env) return path2.resolve(env);
  const cwd = process.cwd();
  return path2.basename(cwd).toLowerCase() === "workstation" ? path2.resolve(cwd, "..") : path2.resolve(cwd);
}
function bootstrapRoot() {
  return path2.resolve(process.env.LOCAL_AI_HOME?.trim() || override.root || defaultRoot2());
}
function configureCore(next) {
  override = { ...override, ...next };
  cached = null;
  cachedKey = "";
}
function mtimeOf(file2) {
  try {
    return fs2.statSync(file2).mtimeMs;
  } catch {
    return 0;
  }
}
function currentSettings() {
  const root = bootstrapRoot();
  const file2 = settingsFileFor(root);
  const key = `${JSON.stringify(override)}|${process.env.LOCAL_AI_CONFIG ?? ""}|${file2}|${mtimeOf(file2)}`;
  if (cached === null || key !== cachedKey) {
    cached = loadSettings(override);
    cachedKey = key;
  }
  return cached;
}
function getSettings() {
  return currentSettings().settings;
}
function reloadSettings() {
  cached = null;
  cachedKey = "";
}
function localAiRoot() {
  return getSettings().root;
}
function workstationRoot() {
  return getSettings().workstation;
}
function configuredDevice() {
  return getSettings().device;
}
function configuredServices() {
  return getSettings().services;
}
var override, cached, cachedKey;
var init_config = __esm({
  "packages/core/src/config.ts"() {
    "use strict";
    init_settings();
    override = {};
    cached = null;
    cachedKey = "";
  }
});

// packages/core/src/models/lora-store.ts
import fs3 from "node:fs";
import path3 from "node:path";
import { randomUUID } from "node:crypto";
function loraIndexFile() {
  return path3.join(localAiRoot(), "work", "loras-index.json");
}
function readLoraIndex() {
  try {
    const raw = JSON.parse(fs3.readFileSync(loraIndexFile(), "utf8").replace(/^\uFEFF/, ""));
    return { items: raw.items ?? raw, deleted: Array.isArray(raw.deleted) ? raw.deleted : [] };
  } catch (e) {
    if (e.code === "ENOENT") return { items: {}, deleted: [] };
    throw e;
  }
}
function atomicWrite(file2, bytes) {
  fs3.mkdirSync(path3.dirname(file2), { recursive: true });
  const temporary = `${file2}.${randomUUID()}.tmp`;
  try {
    fs3.writeFileSync(temporary, bytes, { flag: "wx" });
    fs3.renameSync(temporary, file2);
  } finally {
    fs3.rmSync(temporary, { force: true });
  }
}
function changeLoraIndex(change) {
  const file2 = loraIndexFile();
  fs3.mkdirSync(path3.dirname(file2), { recursive: true });
  const lock = `${file2}.lock`;
  const fd = fs3.openSync(lock, "wx");
  try {
    const index = readLoraIndex();
    const result = change(index);
    atomicWrite(file2, JSON.stringify(index, null, 2));
    return result;
  } finally {
    fs3.closeSync(fd);
    fs3.rmSync(lock, { force: true });
  }
}
function validLoraName(name2) {
  return typeof name2 === "string" && name2.length < 220 && !/[<>:"/\\|?*\x00-\x1f]/.test(name2) && !name2.includes("..") && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name2) && /\.(safetensors|ckpt|pt)$/i.test(name2);
}
function loraDirs() {
  return [path3.join(localAiRoot(), "work", "loras"), path3.join(localAiRoot(), "models", "comfyui", "loras")];
}
function localLoraFiles() {
  const files = /* @__PURE__ */ new Map();
  for (const dir of loraDirs()) {
    if (!fs3.existsSync(dir)) continue;
    for (const name2 of fs3.readdirSync(dir)) {
      if (!validLoraName(name2)) continue;
      const file2 = path3.join(dir, name2);
      const stat = fs3.lstatSync(file2);
      if (stat.isFile()) files.set(name2, { file: file2, stat });
    }
  }
  return files;
}
function previewFile(name2) {
  if (!validLoraName(name2)) return;
  const extension = readLoraIndex().items[name2]?.previewExt;
  if (["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(extension)) {
    const file2 = path3.join(loraDirs()[0], `${name2}.preview.${extension}`);
    try {
      if (fs3.lstatSync(file2).isFile()) return file2;
    } catch {
    }
  }
  for (const dir of loraDirs()) for (const ext of ["jpg", "jpeg", "png", "webp", "gif", "avif"]) {
    const file2 = path3.join(dir, `${name2}.preview.${ext}`);
    try {
      if (fs3.lstatSync(file2).isFile()) return file2;
    } catch {
    }
  }
}
var init_lora_store = __esm({
  "packages/core/src/models/lora-store.ts"() {
    "use strict";
    init_config();
  }
});

// packages/core/src/env.ts
import fs4 from "node:fs";
import os from "node:os";
import path4 from "node:path";
function ffmpegBinDir(root) {
  return path4.join(root, "tools", "ffmpeg", "bin");
}
function ffmpegPath(root) {
  const candidate = path4.join(ffmpegBinDir(root), exe("ffmpeg"));
  return fs4.existsSync(candidate) ? candidate : exe("ffmpeg");
}
function firstExisting(candidates) {
  for (const candidate of candidates) {
    if (candidate && fs4.existsSync(candidate)) return candidate;
  }
  return "";
}
function envOverride(name2) {
  return (process.env[name2] ?? "").trim();
}
function condaEnvRoots() {
  const roots = [];
  const prefix = (process.env.CONDA_PREFIX ?? "").trim();
  if (prefix) {
    const envsDir = path4.dirname(prefix);
    if (path4.basename(envsDir).toLowerCase() === "envs") roots.push(envsDir);
  }
  roots.push(
    "D:\\anaconda3\\envs",
    path4.join(os.homedir(), "anaconda3", "envs"),
    path4.join(os.homedir(), "miniconda3", "envs"),
    "C:\\ProgramData\\anaconda3\\envs"
  );
  return roots;
}
function detectCondaPython(envName) {
  const candidates = [];
  for (const root of condaEnvRoots()) {
    candidates.push(path4.join(root, envName, IS_WIN ? "python.exe" : "bin/python"));
  }
  return firstExisting(candidates);
}
function detectComfyPython(root) {
  return envOverride("COMFY_PYTHON") || firstExisting([
    path4.join(root, "tools", "ComfyUI", ".venv", "Scripts", exe("python")),
    path4.join(root, "tools", "ComfyUI", "venv", "Scripts", exe("python")),
    path4.join(root, "tools", "ComfyUI", ".venv", "bin", "python")
  ]);
}
function detectIndexPython(root) {
  return envOverride("INDEXTTS_PYTHON") || firstExisting([
    path4.join(root, "tools", "IndexTTS", ".venv", "Scripts", exe("python")),
    path4.join(root, "tools", "IndexTTS", "venv", "Scripts", exe("python")),
    path4.join(root, "tools", "IndexTTS", ".venv", "bin", "python")
  ]);
}
function detectRvcPython() {
  return envOverride("RVC_PYTHON") || detectCondaPython("rvc");
}
function detectGptsovitsPython() {
  return envOverride("GPTSOVITS_PYTHON") || detectCondaPython("GPTSoVits") || detectCondaPython("GPT-SoVITS");
}
var IS_WIN, exe;
var init_env = __esm({
  "packages/core/src/env.ts"() {
    "use strict";
    IS_WIN = process.platform === "win32";
    exe = (name2) => IS_WIN ? `${name2}.exe` : name2;
  }
});

// packages/core/src/comic/paths.ts
import fs5 from "node:fs";
import path5 from "node:path";
function current() {
  const root = localAiRoot();
  if (cached2 === null || cachedKey2 !== root) {
    cachedKey2 = root;
    cached2 = {
      scripts: path5.join(root, "scripts", "comic"),
      promptLib: path5.join(root, "scripts", "comic", "promptlib.json"),
      renderer: path5.join(root, "scripts", "comic", "comic.py"),
      projects: path5.join(root, "projects", "comic")
    };
  }
  return cached2;
}
function firstExistingFont() {
  const found = FONT_CANDIDATES.filter((p) => fs5.existsSync(p));
  return found.length ? found : FONT_CANDIDATES;
}
function pythonCandidates() {
  const root = localAiRoot();
  const candidates = [
    // 项目自带的 venv：仓库内的解释器不会随机器 PATH 变化而失效。
    // IndexTTS 环境里实测带 Pillow，拼页/联络表够用。
    detectIndexPython(root),
    detectComfyPython(root),
    path5.join(root, "tools", "IndexTTS", ".venv", "Scripts", "python.exe"),
    "python",
    "py"
  ].filter(Boolean);
  return candidates.filter((p) => !p.includes(":") || fs5.existsSync(p));
}
function comicProjectDir(name2) {
  if (!/^[A-Za-z0-9_\u4e00-\u9fa5-]+$/.test(name2)) throw new Error(`\u975E\u6CD5\u9879\u76EE\u540D: ${name2}`);
  return path5.join(COMIC_PATHS.projects, name2);
}
function resolveSpecPath(projectOrSpec) {
  if (projectOrSpec.endsWith(".json")) return path5.resolve(projectOrSpec);
  return path5.join(comicProjectDir(projectOrSpec), "comic.json");
}
function specDir(specPath) {
  return path5.dirname(path5.resolve(specPath));
}
function panelsDir(specPath) {
  return path5.join(specDir(specPath), "panels");
}
function pagesDir(specPath) {
  return path5.join(specDir(specPath), "pages");
}
function fixesPath(specPath) {
  return path5.join(specDir(specPath), "fixes.json");
}
function panelFile(specPath, panelId) {
  return path5.join(panelsDir(specPath), `${panelId}.png`);
}
function takesDir(specPath) {
  return path5.join(panelsDir(specPath), ".takes");
}
function takeDir(specPath, panelId) {
  return path5.join(takesDir(specPath), panelId);
}
function takeFile(specPath, panelId, stamp3, seed) {
  return path5.join(takeDir(specPath, panelId), `${stamp3}-${panelId}-seed${seed}.png`);
}
function promptDumpFile(specPath, panelId) {
  return path5.join(panelsDir(specPath), `${panelId}.prompt.txt`);
}
var cachedKey2, cached2, COMIC_PATHS, FONT_CANDIDATES;
var init_paths = __esm({
  "packages/core/src/comic/paths.ts"() {
    "use strict";
    init_config();
    init_env();
    cachedKey2 = "";
    cached2 = null;
    COMIC_PATHS = new Proxy({}, {
      get(_target, key) {
        return current()[key];
      },
      ownKeys() {
        return Reflect.ownKeys(current());
      },
      getOwnPropertyDescriptor() {
        return { enumerable: true, configurable: true };
      }
    });
    FONT_CANDIDATES = [
      "C:\\Windows\\Fonts\\msyhbd.ttc",
      "C:\\Windows\\Fonts\\msyh.ttc",
      "C:\\Windows\\Fonts\\simhei.ttf",
      "C:\\Windows\\Fonts\\simsun.ttc"
    ];
  }
});

// packages/core/src/comic/loras.ts
import fs6 from "node:fs";
import path6 from "node:path";
function lorasFile() {
  return path6.join(COMIC_PATHS.scripts, "loras.json");
}
function lorasWeightDir() {
  return path6.join(localAiRoot(), "models", "comfyui", "loras");
}
function readCatalog() {
  const file2 = lorasFile();
  if (!fs6.existsSync(file2)) return {};
  const raw = JSON.parse(fs6.readFileSync(file2, "utf8"));
  return raw.items ?? {};
}
function compatibleWith(baseModels, modelId) {
  const list = baseModels ?? [];
  return list.includes("*") || list.includes(modelId);
}
function specFiles() {
  const root = COMIC_PATHS.projects;
  if (!fs6.existsSync(root)) return [];
  const out = [];
  for (const entry of fs6.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const spec = path6.join(root, entry.name, "comic.json");
    if (fs6.existsSync(spec)) out.push({ project: entry.name, file: spec });
    const runs = path6.join(root, entry.name, "runs");
    if (!fs6.existsSync(runs)) continue;
    for (const run5 of fs6.readdirSync(runs, { withFileTypes: true })) {
      if (!run5.isDirectory()) continue;
      const nested = path6.join(runs, run5.name, "comic.json");
      if (fs6.existsSync(nested)) out.push({ project: `${entry.name}/${run5.name}`, file: nested });
    }
  }
  return out;
}
function readSpecRefs() {
  const refs = [];
  const presetFile = path6.join(COMIC_PATHS.scripts, "lora-presets.json");
  if (fs6.existsSync(presetFile)) {
    const presets = JSON.parse(fs6.readFileSync(presetFile, "utf8"));
    for (const preset of presets.items ?? []) refs.push({ project: "LoRA\u7EC4\u5408\uFF1A" + preset.name, modelVersion: preset.modelVersion, names: preset.loras.map((l) => l.name) });
  }
  for (const { project, file: file2 } of specFiles()) {
    try {
      const raw = JSON.parse(fs6.readFileSync(file2, "utf8"));
      const names = (raw.loras ?? []).map((item) => item?.name).filter((name2) => typeof name2 === "string" && !!name2);
      refs.push({
        project,
        modelVersion: typeof raw.modelVersion === "string" ? raw.modelVersion : void 0,
        names
      });
    } catch {
    }
  }
  return refs;
}
function loraProjectRefs() {
  const entries = listLoras();
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  return readSpecRefs().map((ref) => ({
    project: ref.project,
    modelVersion: ref.modelVersion,
    loras: ref.names.map((name2) => byName.get(name2)).filter((entry) => !!entry)
  }));
}
function listLoras() {
  const index = readLoraIndex();
  const legacy = readCatalog();
  const catalog = { ...legacy, ...index.items };
  const files = localLoraFiles();
  const refs = readSpecRefs();
  const used = /* @__PURE__ */ new Map();
  for (const ref of refs) {
    for (const name2 of ref.names) {
      const list = used.get(name2) ?? [];
      list.push(ref.project);
      used.set(name2, list);
    }
  }
  const names = /* @__PURE__ */ new Set([...Object.keys(catalog), ...used.keys()]);
  for (const name2 of files.keys()) names.add(name2);
  return [...names].filter((name2) => validLoraName(name2) && !index.deleted.includes(name2)).sort((a, b) => a.localeCompare(b)).map((name2) => {
    const meta = catalog[name2] ? { ...legacy[name2], ...catalog[name2] } : void 0;
    const baseModels = meta ? Array.isArray(meta.baseModels) ? meta.baseModels.map(String) : [] : ["*"];
    const entry = {
      name: name2,
      createdAt: meta?.createdAt ?? files.get(name2)?.stat.birthtime.toISOString() ?? (fs6.existsSync(lorasFile()) ? fs6.statSync(lorasFile()).birthtime.toISOString() : (/* @__PURE__ */ new Date(0)).toISOString()),
      updatedAt: meta?.updatedAt ?? files.get(name2)?.stat.mtime.toISOString() ?? (fs6.existsSync(lorasFile()) ? fs6.statSync(lorasFile()).mtime.toISOString() : (/* @__PURE__ */ new Date(0)).toISOString()),
      sizeBytes: files.get(name2)?.stat.size ?? 0,
      source: meta?.source ?? (meta?.downloadUrl ? "remote" : "local"),
      downloads: meta?.downloads ?? 0,
      label: meta?.label,
      kind: meta?.kind,
      trigger: meta?.trigger,
      baseModels,
      strengthHint: meta?.strengthHint,
      note: meta?.note ?? (meta ? void 0 : "\u6E05\u5355\u672A\u767B\u8BB0\uFF0C\u6309\u901A\u7528 LoRA \u5904\u7406"),
      downloadUrl: meta?.downloadUrl,
      downloadNote: meta?.downloadNote,
      preview: meta?.previewRemoved ? false : !!previewFile(name2),
      present: files.has(name2),
      catalogued: !!meta,
      usedBy: used.get(name2) ?? [],
      compatibleWith(modelId) {
        return compatibleWith(baseModels, modelId);
      }
    };
    return entry;
  });
}
var init_loras = __esm({
  "packages/core/src/comic/loras.ts"() {
    "use strict";
    init_config();
    init_lora_store();
    init_paths();
  }
});

// packages/core/src/comic/lora-presets.ts
import fs7 from "node:fs";
import path7 from "node:path";
import { randomUUID as randomUUID2 } from "node:crypto";
function file() {
  return path7.join(localAiRoot(), "scripts", "comic", "lora-presets.json");
}
function listLoraPresets() {
  return fs7.existsSync(file()) ? JSON.parse(fs7.readFileSync(file(), "utf8")).items : [];
}
function presetIssues(preset, modelVersion = preset.modelVersion) {
  const catalog = listLoras();
  const issues = [];
  if (modelVersion !== preset.modelVersion) issues.push("\u7EC4\u5408\u5E95\u6A21\u4E0E\u5F53\u524D\u5E95\u6A21\u4E0D\u540C");
  for (const entry of preset.loras) {
    const asset2 = catalog.find((a) => a.name === entry.name);
    if (!asset2?.present) issues.push("\u6587\u4EF6\u7F3A\u5931\uFF1A" + entry.name);
    else if (!asset2.compatibleWith(modelVersion)) issues.push("\u5E95\u6A21\u4E0D\u517C\u5BB9\uFF1A" + entry.name);
  }
  return issues;
}
function saveUnlocked(body) {
  const b = body;
  if (!b || typeof b.name !== "string" || !b.name.trim() || b.name.length > 80 || typeof b.modelVersion !== "string" || !b.modelVersion.trim() || !Array.isArray(b.loras)) throw Error("\u8BF7\u586B\u5199\u7EC4\u5408\u540D\u79F0\u3001\u5E95\u6A21\u548C LoRA");
  const catalog = listLoras();
  const loras = b.loras.map((l) => {
    if (!l || typeof l.name !== "string" || !l.name || !Number.isFinite(l.strength_model) || !Number.isFinite(l.strength_clip) || Math.abs(l.strength_model) > 4 || Math.abs(l.strength_clip) > 4) throw Error("LoRA \u540D\u79F0\u6216\u5F3A\u5EA6\u4E0D\u5408\u6CD5");
    return { name: l.name, strength_model: l.strength_model, strength_clip: l.strength_clip, enabled: l.enabled !== false, trigger: typeof l.trigger === "string" ? l.trigger : catalog.find((a) => a.name === l.name)?.trigger ?? "" };
  });
  if (new Set(loras.map((l) => l.name)).size !== loras.length) throw Error("\u7EC4\u5408\u542B\u91CD\u590D LoRA");
  const items = listLoraPresets();
  const previous = b.id ? items.find((p) => p.id === b.id) : void 0;
  if (b.id && !previous) throw Error("\u6765\u6E90\u7EC4\u5408\u5DF2\u5220\u9664\uFF0C\u8BF7\u53E6\u5B58");
  if (previous && b.revision !== previous.revision) throw Error("\u7EC4\u5408\u5DF2\u88AB\u4FEE\u6539\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5");
  const next = { id: previous?.id ?? randomUUID2(), name: b.name.trim(), modelVersion: b.modelVersion, revision: (previous?.revision ?? 0) + 1, note: typeof b.note === "string" ? b.note : "", loras, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  const all = previous ? items.map((p) => p.id === next.id ? next : p) : [...items, next];
  fs7.mkdirSync(path7.dirname(file()), { recursive: true });
  fs7.writeFileSync(file() + ".tmp", JSON.stringify({ version: 1, items: all }, null, 2));
  fs7.renameSync(file() + ".tmp", file());
  return next;
}
function loraPresetUsage(id) {
  const root = path7.join(localAiRoot(), "projects", "comic");
  if (!fs7.existsSync(root)) return [];
  const used = [];
  function inspect(dir, label) {
    const spec = path7.join(dir, "comic.json");
    if (!fs7.existsSync(spec)) return;
    try {
      if (JSON.parse(fs7.readFileSync(spec, "utf8")).loraPreset?.id === id) used.push(label);
    } catch {
    }
  }
  for (const entry of fs7.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path7.join(root, entry.name);
    inspect(dir, entry.name);
    const runs = path7.join(dir, "runs");
    if (fs7.existsSync(runs)) {
      for (const run5 of fs7.readdirSync(runs, { withFileTypes: true })) if (run5.isDirectory()) inspect(path7.join(runs, run5.name), entry.name + "/" + run5.name);
    }
  }
  return used;
}
function saveLoraPreset(body) {
  const target = file();
  fs7.mkdirSync(path7.dirname(target), { recursive: true });
  const lock = target + ".lock";
  let fd;
  try {
    fd = fs7.openSync(lock, "wx");
  } catch {
    throw Error("\u53E6\u4E00\u7A97\u53E3\u6B63\u5728\u4FDD\u5B58\u7EC4\u5408\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
  }
  try {
    return saveUnlocked(body);
  } finally {
    fs7.closeSync(fd);
    fs7.rmSync(lock, { force: true });
  }
}
var init_lora_presets = __esm({
  "packages/core/src/comic/lora-presets.ts"() {
    init_config();
    init_loras();
  }
});

// packages/core/src/comfy-cancellation.ts
async function submitRequest(baseUrl, body) {
  try {
    return await fetch(`${baseUrl}/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(3e4)
    });
  } catch (error) {
    throw new ComfyExecutionUnknown(`\u63D0\u4EA4\u54CD\u5E94\u4E22\u5931\uFF0C\u65E0\u6CD5\u53D6\u5F97 promptId (${String(error)})`);
  }
}
function rememberPrompt(signal, promptId, baseUrl) {
  if (!signal) return;
  const owned = prompts.get(signal) ?? [];
  owned.push({ promptId, baseUrl });
  prompts.set(signal, owned);
}
function ownedPrompts(signal) {
  return [...prompts.get(signal) ?? []];
}
function cancelOwnedPrompts(signal) {
  const previous = cleanups.get(signal);
  if (previous) return previous;
  const cleanup = (async () => {
    for (const { promptId, baseUrl } of ownedPrompts(signal)) {
      const request = async (suffix, init) => {
        const res = await fetch(`${baseUrl}${suffix}`, { ...init, signal: AbortSignal.timeout(5e3) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res;
      };
      try {
        await request("/queue", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ delete: [promptId] }) });
        const deadline = Date.now() + 3e4;
        while (true) {
          const queue = await (await request("/queue")).json();
          if (!Array.isArray(queue.queue_running) || !Array.isArray(queue.queue_pending)) throw new Error("\u961F\u5217\u54CD\u5E94\u4E0D\u5B8C\u6574");
          if (![...queue.queue_running, ...queue.queue_pending].some((row) => row[1] === promptId)) break;
          if (Date.now() >= deadline) throw new Error(`\u4EFB\u52A1 ${promptId} \u4ECD\u5728\u6267\u884C`);
          await new Promise((resolve3) => setTimeout(resolve3, 100));
        }
      } catch (error) {
        throw new ComfyExecutionUnknown(`${promptId}: ${error instanceof Error ? error.message : error}`);
      }
    }
  })();
  cleanups.set(signal, cleanup);
  return cleanup;
}
async function observeComfy(signal, operation) {
  try {
    signal?.throwIfAborted();
    const result = await operation();
    signal?.throwIfAborted();
    return result;
  } catch (error) {
    if (error instanceof ComfyExecutionUnknown) throw error;
    if (signal?.aborted) {
      await cancelOwnedPrompts(signal);
      throw new DOMException("\u5DF2\u53D6\u6D88", "AbortError");
    }
    throw error;
  }
}
var prompts, cleanups, ComfyExecutionUnknown;
var init_comfy_cancellation = __esm({
  "packages/core/src/comfy-cancellation.ts"() {
    "use strict";
    prompts = /* @__PURE__ */ new WeakMap();
    cleanups = /* @__PURE__ */ new WeakMap();
    ComfyExecutionUnknown = class extends Error {
      constructor(message) {
        super(`ComfyUI \u6267\u884C\u72B6\u6001\u672A\u77E5\uFF1A${message}\u3002\u8BF7\u68C0\u67E5\u539F\u9875\u9762\u961F\u5217\u540E\u518D\u91CD\u8BD5\u3002`);
      }
    };
  }
});

// packages/core/src/paths.ts
import path10 from "node:path";
import { fileURLToPath } from "node:url";
function compute() {
  const root = localAiRoot();
  const ws = workstationRoot();
  return {
    jobsDir: path10.join(ws, "data", "jobs"),
    logsDir: path10.join(ws, "data", "logs"),
    // 单次作业（单图、念稿）的产物：projects\simple\jobs\<id>
    // 不再使用 D:\Local_AI\work —— 所有产物都在 projects 下，随工程一起管理。
    workJobs: path10.join(root, "projects", "simple", "jobs"),
    voices: path10.join(root, "models", "voices"),
    rvcWeights: path10.join(root, "models", "rvc", "weights"),
    rvcIndexes: path10.join(root, "models", "rvc", "indexes"),
    uvrWeights: path10.join(root, "models", "uvr"),
    comfy: path10.join(root, "tools", "ComfyUI"),
    comfyPython: detectComfyPython(root),
    indexTts: path10.join(root, "tools", "IndexTTS"),
    indexPython: detectIndexPython(root) || path10.join(root, "tools", "IndexTTS", ".venv", "Scripts", "python.exe"),
    rvc: path10.join(root, "tools", "RVC"),
    rvcPython: detectRvcPython(),
    gptsovits: path10.join(root, "tools", "GPT-SoVITS"),
    gptsovitsPython: detectGptsovitsPython(),
    pythonDir: fileURLToPath(new URL("../python", import.meta.url)),
    ffmpegDir: ffmpegBinDir(root)
  };
}
function current2() {
  const key = `${localAiRoot()}|${workstationRoot()}`;
  if (cached3 === null || key !== cachedKey3) {
    cached3 = compute();
    cachedKey3 = key;
  }
  return cached3;
}
function jobWorkDir(id, projectDir) {
  if (projectDir) return path10.join(projectDir, "jobs", id);
  return path10.join(PATHS.workJobs, id);
}
function jobDir(job) {
  const raw = job.input?.projectDir;
  const projectDir = typeof raw === "string" && raw.trim() ? raw : null;
  return jobWorkDir(job.id, projectDir);
}
var cachedKey3, cached3, PATHS;
var init_paths2 = __esm({
  "packages/core/src/paths.ts"() {
    init_env();
    init_config();
    cachedKey3 = "";
    cached3 = null;
    PATHS = new Proxy({}, {
      get(_target, key) {
        return current2()[key];
      },
      ownKeys() {
        return Reflect.ownKeys(current2());
      },
      getOwnPropertyDescriptor() {
        return { enumerable: true, configurable: true };
      }
    });
  }
});

// packages/core/src/store.ts
import fs10 from "fs";
import path11 from "path";
function ensure() {
  fs10.mkdirSync(jobsDir, { recursive: true });
  fs10.mkdirSync(PATHS.logsDir, { recursive: true });
  fs10.mkdirSync(PATHS.workJobs, { recursive: true });
}
function fileOf(id) {
  if (!/^[\w-]+$/.test(id)) throw new Error("\u975E\u6CD5\u4F5C\u4E1A\u7F16\u53F7");
  return path11.join(jobsDir, `${id}.json`);
}
function parseJob(file2) {
  try {
    const job = JSON.parse(fs10.readFileSync(file2, "utf8"));
    const object2 = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
    if (!object2(job) || typeof job.id !== "string" || path11.basename(file2) !== `${job.id}.json` || !["image", "model", "tts", "character", "animate"].includes(job.type) || !["queued", "running", "cancelling", "unknown", "awaiting_review", "succeeded", "failed", "cancelled"].includes(job.status) || typeof job.title !== "string" || !object2(job.input) || !["createdAt", "updatedAt"].every((key) => typeof job[key] === "string" && Number.isFinite(Date.parse(job[key]))) || job.output !== void 0 && !object2(job.output) || job.phase !== void 0 && !["prepare", "review", "train"].includes(job.phase)) {
      throw new Error("\u65E0\u6548\u7684\u4EFB\u52A1\u7ED3\u6784");
    }
    return job;
  } catch (error) {
    throw new Error(`\u4EFB\u52A1\u7D22\u5F15\u635F\u574F\uFF1A${file2}\uFF1A${error instanceof Error ? error.message : String(error)}`);
  }
}
function scanJobs() {
  ensure();
  const jobs3 = [];
  const diagnostics = [];
  for (const name2 of fs10.readdirSync(jobsDir).filter((name3) => name3.endsWith(".json"))) {
    const file2 = path11.join(jobsDir, name2);
    try {
      jobs3.push(parseJob(file2));
    } catch (error) {
      diagnostics.push({ file: file2, message: error instanceof Error ? error.message : String(error) });
    }
  }
  jobs3.sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
  return { jobs: jobs3, diagnostics };
}
function listJobs() {
  const result = scanJobs();
  for (const diagnostic of result.diagnostics) console.error("[workstation store]", diagnostic.message);
  return result.jobs;
}
function readJob(id) {
  ensure();
  const file2 = fileOf(id);
  if (!fs10.existsSync(file2)) return null;
  return parseJob(file2);
}
function writeJob(job) {
  ensure();
  const file2 = fileOf(job.id);
  if (fs10.existsSync(file2)) parseJob(file2);
  const tmp = `${file2}.tmp`;
  fs10.writeFileSync(tmp, JSON.stringify(job, null, 2), "utf8");
  fs10.renameSync(tmp, file2);
}
function updateJob(id, change) {
  const run5 = chain.then(() => {
    const current3 = readJob(id);
    if (!current3) throw new Error("\u4F5C\u4E1A\u4E0D\u5B58\u5728");
    const next = change(current3);
    next.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    writeJob(next);
    return next;
  });
  chain = run5.then(
    () => void 0,
    () => void 0
  );
  return run5;
}
function logPath(id) {
  const job = readJob(id);
  const dir = job ? jobDir(job) : path11.join(PATHS.workJobs, id);
  return path11.join(dir, "log.txt");
}
function appendLog(id, text) {
  const file2 = logPath(id);
  fs10.mkdirSync(path11.dirname(file2), { recursive: true });
  fs10.appendFileSync(file2, text.endsWith("\n") ? text : `${text}
`, "utf8");
}
function readLogTail(id, maxLines = 120) {
  const file2 = logPath(id);
  if (!fs10.existsSync(file2)) return "";
  const text = fs10.readFileSync(file2, "utf8");
  const lines = text.split(/\r?\n/);
  return lines.slice(-maxLines).join("\n");
}
function newJobId() {
  const stamp3 = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").replace(/\..+$/, "").replace("T", "-");
  const rand = Math.random().toString(36).slice(2, 6);
  return `${stamp3}-${rand}`;
}
function deleteJobRecord(id) {
  const job = readJob(id);
  if (!job) return false;
  if (!["succeeded", "failed", "cancelled"].includes(job.status)) throw new Error("\u8FDB\u884C\u4E2D\u7684\u4F5C\u4E1A\u4E0D\u80FD\u5220\u9664\uFF0C\u8BF7\u5148\u53D6\u6D88");
  fs10.unlinkSync(fileOf(id));
  return true;
}
var jobsDir, chain;
var init_store = __esm({
  "packages/core/src/store.ts"() {
    init_paths2();
    jobsDir = PATHS.jobsDir;
    chain = Promise.resolve();
  }
});

// packages/core/src/proc.ts
import { spawn, execFile, execFileSync } from "child_process";
import fs11 from "fs";
import net from "net";
import path12 from "path";
function sleep(ms) {
  return new Promise((resolve3) => setTimeout(resolve3, ms));
}
function portOpen(port) {
  return new Promise((resolve3) => {
    const socket = net.connect({ host: "127.0.0.1", port }, () => {
      socket.end();
      resolve3(true);
    });
    socket.setTimeout(800);
    socket.on("timeout", () => {
      socket.destroy();
      resolve3(false);
    });
    socket.on("error", () => resolve3(false));
  });
}
function listeningPid(port) {
  return new Promise((resolve3) => {
    execFile("netstat", ["-ano", "-p", "tcp"], { windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve3(null);
      for (const line of String(stdout).split(/\r?\n/)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5) continue;
        if (parts[3] !== "LISTENING") continue;
        if (!parts[1].endsWith(`:${port}`)) continue;
        const pid = Number(parts[4]);
        if (Number.isFinite(pid) && pid > 0) return resolve3(pid);
      }
      resolve3(null);
    });
  });
}
function processImage(pid) {
  if (!pid) return null;
  try {
    const out = execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], {
      encoding: "utf8",
      windowsHide: true
    });
    const line = String(out).split(/\r?\n/).map((item) => item.trim()).find((item) => item.startsWith('"'));
    const match = line ? /^"([^"]+)"/.exec(line) : null;
    return match ? match[1] : null;
  } catch {
    return null;
  }
}
function killPid(pid) {
  if (!pid) return Promise.resolve();
  return new Promise((resolve3) => {
    execFile("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true }, () => resolve3());
  });
}
function baseEnv() {
  const env = { ...process.env };
  for (const key of ["HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy", "ALL_PROXY", "all_proxy"]) {
    delete env[key];
  }
  env.NO_PROXY = "*";
  env.no_proxy = "*";
  env.HF_ENDPOINT = "https://hf-mirror.com";
  env.PYTHONUTF8 = "1";
  env.PYTHONIOENCODING = "utf-8";
  env.PYTHONUNBUFFERED = "1";
  env.GRADIO_ANALYTICS_ENABLED = "False";
  return env;
}
function runLogged(jobId, command, args, opts, signal) {
  return new Promise((resolve3, reject2) => {
    const child = spawn(command, args, {
      cwd: opts.cwd,
      env: opts.env ?? baseEnv(),
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const onAbort = () => {
      if (child.pid) void killPid(child.pid);
    };
    if (signal.aborted) {
      onAbort();
      reject2(new Cancelled());
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
    const write = (chunk) => appendLog(jobId, chunk.toString("utf8"));
    child.stdout?.on("data", write);
    child.stderr?.on("data", write);
    child.on("error", (err) => {
      signal.removeEventListener("abort", onAbort);
      reject2(err);
    });
    child.on("close", (code) => {
      signal.removeEventListener("abort", onAbort);
      if (signal.aborted) {
        reject2(new Cancelled());
        return;
      }
      if (code === 0) resolve3();
      else reject2(new Error(`${command} \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}`));
    });
  });
}
function spawnService(command, args, opts) {
  fs11.mkdirSync(path12.dirname(opts.logFile), { recursive: true });
  const fd = fs11.openSync(opts.logFile, "a");
  return spawn(command, args, {
    cwd: opts.cwd,
    env: opts.env ?? baseEnv(),
    windowsHide: true,
    stdio: ["ignore", fd, fd]
  });
}
function resolveUserPython() {
  const candidates = [];
  const bundled = (process.env.COMFY_PYTHON ?? "").trim();
  if (bundled && fs11.existsSync(bundled)) candidates.push(bundled);
  for (const name2 of ["python", "py"]) {
    try {
      const out = execFileSync("where", [name2], { encoding: "utf8", windowsHide: true });
      for (const line of out.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)) {
        if (/WindowsApps/i.test(line)) continue;
        if (/\\py\.exe$/i.test(line)) continue;
        if (!candidates.includes(line)) candidates.push(line);
      }
    } catch {
    }
  }
  for (const exe2 of candidates) {
    try {
      execFileSync(exe2, ["-c", "import torch"], { windowsHide: true, stdio: "ignore", timeout: 6e4 });
      return exe2;
    } catch {
    }
  }
  throw new Error("\u627E\u4E0D\u5230\u5E26 torch \u7684 Python\u3002ComfyUI \u9700\u8981\u5B83\uFF0C\u7A7A\u7684 py \u542F\u52A8\u5668\u4E0D\u80FD\u7528\u3002");
}
async function waitForPort(port, label, ms = 12e4) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await portOpen(port)) return;
    await sleep(1e3);
  }
  throw new Error(`${label} \u542F\u52A8\u8D85\u65F6\uFF08127.0.0.1:${port}\uFF09`);
}
var Cancelled;
var init_proc = __esm({
  "packages/core/src/proc.ts"() {
    "use strict";
    init_store();
    Cancelled = class extends Error {
      constructor() {
        super("\u5DF2\u53D6\u6D88");
        this.name = "Cancelled";
      }
    };
  }
});

// packages/core/src/services.ts
import fs12 from "fs";
import path13 from "path";
import { AsyncLocalStorage } from "node:async_hooks";
function serviceDefs() {
  const configured = configuredServices();
  return SERVICES.map((svc) => ({
    ...svc,
    port: configured[svc.id]?.port ?? svc.port,
    url: svc.url ? `http://127.0.0.1:${configured[svc.id]?.port ?? svc.port}` : null,
    enabled: configured[svc.id]?.enabled ?? true
  }));
}
function serviceUrl(id) {
  const svc = defOf(id);
  return svc.url ?? `http://127.0.0.1:${svc.port}`;
}
function ownsGpuLease() {
  return leases.active !== null && leases.context.getStore() === leases.active;
}
async function withGpuLease(lease, operation) {
  const parent = leases.context.getStore();
  if (leases.active) {
    if (parent !== leases.active) throw new GpuLeaseBusyError(leases.active);
    const previousPhase = parent.phase;
    parent.phase = lease.phase;
    try {
      return await operation();
    } finally {
      parent.phase = previousPhase;
    }
  }
  const record = { ...lease };
  leases.active = record;
  try {
    return await leases.context.run(record, operation);
  } finally {
    if (leases.active === record) leases.active = null;
  }
}
function serviceOperation(phase, operation) {
  return withGpuLease({ owner: "service", task: phase, phase }, operation);
}
function ownedFile() {
  return path13.join(PATHS.logsDir, "owned.json");
}
function readOwned() {
  try {
    const data = JSON.parse(fs12.readFileSync(ownedFile(), "utf8"));
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}
function writeOwned(map) {
  fs12.mkdirSync(path13.dirname(ownedFile()), { recursive: true });
  const text = `${JSON.stringify(map, null, 2)}
`;
  fs12.writeFileSync(ownedFile(), text);
}
function rememberOwned(id, pid, image) {
  if (!pid || !image) return;
  const map = readOwned();
  map[id] = { pid, image };
  writeOwned(map);
}
function forgetOwned(id) {
  const map = readOwned();
  if (!(id in map)) return;
  delete map[id];
  writeOwned(map);
}
async function reapOwned() {
  const map = readOwned();
  for (const rec of Object.values(map)) {
    if (!rec || typeof rec.pid !== "number" || !rec.image) continue;
    const image = processImage(rec.pid);
    if (image && image.toLowerCase() === rec.image.toLowerCase()) await killPid(rec.pid);
  }
  writeOwned({});
}
async function stopOwnedAll() {
  return serviceOperation("stop-owned", async () => {
    const owned = [...procs.entries()].filter(([, rec]) => rec.owned);
    for (const [id] of owned) await stopService(id);
  });
}
function defOf(id) {
  const found = serviceDefs().find((item) => item.id === id);
  if (!found) throw new Error(`\u672A\u77E5\u670D\u52A1 ${id}`);
  return found;
}
async function syncServices() {
  for (const svc of serviceDefs()) {
    const open = await portOpen(svc.port);
    if (!open) {
      procs.delete(svc.id);
      continue;
    }
    if (!procs.has(svc.id)) {
      const pid = await listeningPid(svc.port) ?? 0;
      procs.set(svc.id, { pid, owned: false, pinned: false });
    }
  }
}
async function serviceViews() {
  await syncServices();
  return serviceDefs().map((svc) => {
    const rec = procs.get(svc.id);
    return {
      id: svc.id,
      label: svc.label,
      port: svc.port,
      url: svc.url,
      gpu: svc.gpu,
      enabled: svc.enabled ?? true,
      listening: Boolean(rec),
      owned: Boolean(rec?.owned),
      pinned: Boolean(rec?.pinned)
    };
  });
}
function ffmpegDir() {
  return fs12.existsSync(path13.join(PATHS.ffmpegDir, "ffmpeg.exe")) ? PATHS.ffmpegDir : "";
}
function prependPath(env, parts) {
  env.PATH = [...parts.filter(Boolean), env.PATH ?? ""].join(";");
  return env;
}
async function startProcess(id, opts) {
  const svc = defOf(id);
  if (svc.enabled === false) throw new Error(`${svc.label} \u5DF2\u5728\u8BBE\u7F6E\u91CC\u7981\u7528`);
  if (await portOpen(svc.port)) {
    const rec = procs.get(id) ?? {
      pid: await listeningPid(svc.port) ?? 0,
      owned: false,
      pinned: false
    };
    if (opts?.pin) rec.pinned = true;
    if (opts?.lang) rec.lang = opts.lang;
    procs.set(id, rec);
    return;
  }
  const env = baseEnv();
  const logFile = path13.join(PATHS.logsDir, `${id}.log`);
  let child;
  if (id === "comfyui") {
    const python = resolveUserPython();
    child = spawnService(python, ["main.py", "--listen", "127.0.0.1", "--port", String(svc.port), "--disable-auto-launch"], {
      cwd: PATHS.comfy,
      env,
      logFile
    });
  } else if (id === "indextts") {
    if (!PATHS.indexPython || !fs12.existsSync(PATHS.indexPython)) throw new Error(`\u627E\u4E0D\u5230 IndexTTS \u73AF\u5883\uFF0C\u8BF7\u5728 config.json \u8BBE\u7F6E python.indextts\uFF1A${PATHS.indexPython || "(\u7A7A)"}`);
    const modelDir = path13.join(localAiRoot(), "models", "indextts", "IndexTTS-2");
    child = spawnService(
      PATHS.indexPython,
      ["webui.py", "--version", "2", "--model_dir", modelDir, "--host", "127.0.0.1", "--port", String(svc.port), "--fp16"],
      { cwd: PATHS.indexTts, env, logFile }
    );
  } else if (id === "indextts-worker") {
    if (!PATHS.indexPython || !fs12.existsSync(PATHS.indexPython)) throw new Error(`\u627E\u4E0D\u5230 IndexTTS \u73AF\u5883\uFF0C\u8BF7\u5728 config.json \u8BBE\u7F6E python.indextts\uFF1A${PATHS.indexPython || "(\u7A7A)"}`);
    const lang = opts?.lang ?? "ZH";
    child = spawnService(
      PATHS.indexPython,
      [path13.join(PATHS.pythonDir, "tts_worker.py"), "--port", String(svc.port), "--lang", lang],
      { cwd: PATHS.indexTts, env, logFile }
    );
  } else if (id === "rvc") {
    ensureRvcFfmpeg();
    if (!PATHS.rvcPython || !fs12.existsSync(PATHS.rvcPython)) throw new Error(`\u627E\u4E0D\u5230 RVC \u7684 Python\uFF08\u81EA\u52A8\u63A2\u6D4B conda \u73AF\u5883 rvc \u5931\u8D25\uFF09\uFF0C\u53EF\u7528\u73AF\u5883\u53D8\u91CF RVC_PYTHON \u6307\u5B9A\uFF1A${PATHS.rvcPython || "(\u7A7A)"}`);
    const conda = path13.dirname(PATHS.rvcPython);
    prependPath(env, [PATHS.rvc, ffmpegDir(), conda, path13.join(conda, "Scripts"), path13.join(conda, "Library", "bin")]);
    env.is_half = "True";
    child = spawnService(PATHS.rvcPython, ["webui.py", "--pycmd", PATHS.rvcPython, "--port", String(svc.port), "--noautoopen"], {
      cwd: PATHS.rvc,
      env,
      logFile
    });
  } else if (id === "uvr") {
    if (!PATHS.gptsovitsPython || !fs12.existsSync(PATHS.gptsovitsPython)) throw new Error(`\u627E\u4E0D\u5230 GPT-SoVITS \u7684 Python\uFF08\u81EA\u52A8\u63A2\u6D4B conda \u73AF\u5883 GPTSoVits \u5931\u8D25\uFF09\uFF0C\u53EF\u7528\u73AF\u5883\u53D8\u91CF GPTSOVITS_PYTHON \u6307\u5B9A\uFF1A${PATHS.gptsovitsPython || "(\u7A7A)"}`);
    const conda = path13.dirname(PATHS.gptsovitsPython);
    prependPath(env, [
      PATHS.gptsovits,
      ffmpegDir(),
      conda,
      path13.join(conda, "Library", "bin"),
      path13.join(conda, "Scripts")
    ]);
    child = spawnService(PATHS.gptsovitsPython, ["-s", "tools\\uvr5\\webui.py", configuredDevice(), "True", String(svc.port), "False"], {
      cwd: PATHS.gptsovits,
      env,
      logFile
    });
  } else if (id === "gptsovits") {
    if (!PATHS.gptsovitsPython || !fs12.existsSync(PATHS.gptsovitsPython)) throw new Error(`\u627E\u4E0D\u5230 GPT-SoVITS Python\uFF0C\u8BF7\u5728 config.json \u8BBE\u7F6E python.gptsovits\uFF1A${PATHS.gptsovitsPython || "(\u7A7A)"}`);
    const conda = path13.dirname(PATHS.gptsovitsPython);
    prependPath(env, [PATHS.gptsovits, conda, path13.join(conda, "Library", "bin"), path13.join(conda, "Scripts")]);
    env.is_half = "True";
    env.WEBUI_PORT_MAIN = String(svc.port);
    child = spawnService(PATHS.gptsovitsPython, ["webui.py", "zh_CN"], {
      cwd: PATHS.gptsovits,
      env,
      logFile
    });
  } else {
    throw new Error(`\u4E0D\u80FD\u542F\u52A8 ${id}`);
  }
  const pid = child.pid ?? 0;
  procs.set(id, { pid, owned: true, pinned: Boolean(opts?.pin), lang: opts?.lang });
  rememberOwned(id, pid, path13.basename(child.spawnfile || ""));
  try {
    await waitForPort(svc.port, svc.label, id === "comfyui" ? 18e4 : 12e4);
  } catch (err) {
    if (pid) await killPid(pid);
    procs.delete(id);
    forgetOwned(id);
    throw err;
  }
}
function ensureRvcFfmpeg() {
  const bin = ffmpegDir();
  if (!bin) return;
  for (const exe2 of ["ffmpeg.exe", "ffprobe.exe"]) {
    const dst = path13.join(PATHS.rvc, exe2);
    if (!fs12.existsSync(dst)) fs12.copyFileSync(path13.join(bin, exe2), dst);
  }
}
async function stopService(id) {
  await syncServices();
  const rec = procs.get(id);
  const pid = rec?.pid || await listeningPid(defOf(id).port) || 0;
  if (pid) await killPid(pid);
  procs.delete(id);
  forgetOwned(id);
  const start = Date.now();
  while (Date.now() - start < 15e3) {
    if (!await portOpen(defOf(id).port)) return;
    await new Promise((resolve3) => setTimeout(resolve3, 400));
  }
}
async function openService(id) {
  return serviceOperation(`open:${id}`, async () => {
    if (id === "indextts-worker") throw new Error("\u5FF5\u7A3F\u8FDB\u7A0B\u6CA1\u6709\u9875\u9762");
    const blocker = await gpuBlockerDetail(id);
    if (blocker) throw new GpuBusyError(blocker);
    await stopOwnedExcept(id);
    await startProcess(id, { pin: true });
    const url2 = defOf(id).url;
    if (!url2) throw new Error("\u8BE5\u670D\u52A1\u6CA1\u6709\u9875\u9762");
    return url2;
  });
}
async function startService(id) {
  return serviceOperation(`start:${id}`, async () => {
    const blocker = await gpuBlockerDetail(id);
    if (blocker) throw new GpuBusyError(blocker);
    await stopOwnedExcept(id);
    await startProcess(id, { pin: false });
  });
}
async function stopOwnedExcept(keep) {
  await syncServices();
  for (const svc of serviceDefs()) {
    if (svc.id === keep) continue;
    const rec = procs.get(svc.id);
    if (rec?.owned && !rec.pinned) await stopService(svc.id);
  }
}
async function gpuBlockerDetail(need) {
  await syncServices();
  for (const svc of serviceDefs()) {
    if (need !== "subprocess" && svc.id === need) continue;
    const rec = procs.get(svc.id);
    if (!rec) continue;
    if (rec.pinned) {
      return {
        serviceId: svc.id,
        label: svc.label,
        kind: "pinned",
        message: `${svc.label} \u6B63\u7531\u300C\u6253\u5F00\u539F\u9875\u9762\u300D\u5360\u7528 GPU\u3002\u8BF7\u5148\u5728\u670D\u52A1\u53F0\u505C\u6B62\u5B83\u3002`
      };
    }
    if (!rec.owned) {
      return {
        serviceId: svc.id,
        label: svc.label,
        kind: "external",
        message: `${svc.label} \u5DF2\u5728\u8FD0\u884C\uFF0C\u4F46\u4E0D\u662F\u5DE5\u4F5C\u7AD9\u542F\u52A8\u7684\u3002\u8BF7\u5148\u5728\u670D\u52A1\u53F0\u505C\u6B62\u5B83\u3002`
      };
    }
  }
  return null;
}
async function gpuBlocker(need) {
  if (leases.active && !ownsGpuLease()) return new GpuLeaseBusyError(leases.active).message;
  return (await gpuBlockerDetail(need))?.message ?? null;
}
function blockerOfError(err) {
  if (!(err instanceof GpuBusyError)) return null;
  return { id: err.blocker.serviceId, label: err.blocker.label };
}
function failureOf(err) {
  if (err instanceof GpuBusyError) {
    return {
      status: 409,
      body: { ok: false, error: err.blocker.message, code: "gpu_busy", blocker: err.blocker }
    };
  }
  if (err instanceof GpuLeaseBusyError) {
    return { status: 409, body: { ok: false, error: err.message, code: "gpu_busy" } };
  }
  return {
    status: 400,
    body: { ok: false, error: err instanceof Error ? err.message : String(err) }
  };
}
async function ensureExclusive() {
  return serviceOperation("exclusive", async () => {
    const blocker = await gpuBlockerDetail("subprocess");
    if (blocker) throw new GpuBusyError(blocker);
    await stopOwnedExcept();
  });
}
async function ensureService(id, opts) {
  return serviceOperation(`ensure:${id}`, async () => {
    await syncServices();
    const blocker = await gpuBlockerDetail(id);
    if (blocker) throw new GpuBusyError(blocker);
    const rec = procs.get(id);
    if (id === "indextts-worker" && rec?.owned && opts?.lang && rec.lang && rec.lang !== opts.lang) {
      await stopService(id);
    }
    await stopOwnedExcept(id);
    await startProcess(id, { lang: opts?.lang, pin: procs.get(id)?.pinned });
  });
}
async function releaseIdle() {
  if (leases.active) return;
  return serviceOperation("release-idle", async () => {
    await syncServices();
    for (const svc of serviceDefs()) {
      const rec = procs.get(svc.id);
      if (rec?.owned && !rec.pinned) await stopService(svc.id);
    }
  });
}
function ffmpegExe() {
  const known = path13.join(PATHS.ffmpegDir, "ffmpeg.exe");
  return fs12.existsSync(known) ? known : "ffmpeg";
}
function childEnvFor(kind) {
  const env = baseEnv();
  const python = kind === "rvc" ? PATHS.rvcPython : PATHS.gptsovitsPython;
  const conda = python ? path13.dirname(python) : "";
  const head = kind === "rvc" ? PATHS.rvc : PATHS.gptsovits;
  const parts = [head, ffmpegDir(), conda];
  if (conda) parts.push(path13.join(conda, "Scripts"), path13.join(conda, "Library", "bin"));
  prependPath(env, parts);
  if (kind === "rvc") {
    env.PYTHONPATH = PATHS.rvc;
    env.is_half = "True";
    env.PIP_CACHE_DIR = path13.join(localAiRoot(), "cache", "pip");
  }
  return env;
}
var SERVICES, procs, leaseGlobal, leases, GpuLeaseBusyError, GpuBusyError;
var init_services = __esm({
  "packages/core/src/services.ts"() {
    init_paths2();
    init_config();
    init_proc();
    SERVICES = [
      { id: "comfyui", label: "ComfyUI", port: 8188, url: "http://127.0.0.1:8188", gpu: true },
      { id: "indextts", label: "IndexTTS \u9875\u9762", port: 7860, url: "http://127.0.0.1:7860", gpu: true },
      { id: "indextts-worker", label: "IndexTTS \u5FF5\u7A3F", port: 7861, url: null, gpu: true },
      { id: "rvc", label: "RVC", port: 7865, url: "http://127.0.0.1:7865", gpu: true },
      { id: "uvr", label: "UVR5", port: 9873, url: "http://127.0.0.1:9873", gpu: true },
      { id: "gptsovits", label: "GPT-SoVITS", port: 9874, url: "http://127.0.0.1:9874", gpu: true }
    ];
    procs = /* @__PURE__ */ new Map();
    leaseGlobal = globalThis;
    leases = leaseGlobal.__wsGpuLease ??= { active: null, context: new AsyncLocalStorage() };
    GpuLeaseBusyError = class extends Error {
      lease;
      constructor(lease) {
        super(`GPU \u6B63\u7531 ${lease.owner} / ${lease.task} \u5360\u7528\uFF08${lease.phase}\uFF09\uFF0C\u8BF7\u7B49\u5F85\u4EFB\u52A1\u7ED3\u675F\u3002`);
        this.name = "GpuLeaseBusyError";
        this.lease = { ...lease };
      }
    };
    GpuBusyError = class extends Error {
      blocker;
      constructor(blocker) {
        super(blocker.message);
        this.name = "GpuBusyError";
        this.blocker = blocker;
      }
    };
  }
});

// packages/core/src/comic/comfy.ts
import fs13 from "node:fs";
import path14 from "node:path";
function url(opts, suffix) {
  return `${opts?.baseUrl ?? serviceUrl("comfyui")}${suffix}`;
}
async function comfyAlive(opts) {
  try {
    const res = await fetch(url(opts, "/system_stats"), { signal: opts?.signal });
    return res.ok;
  } catch {
    return false;
  }
}
function apiGraph(lib, positive, negative, seed, opts) {
  const { model, sampling, canvas } = lib;
  const loras = opts?.loras ?? model.lora ?? [];
  const mode = opts?.mode ?? "t2i";
  if (mode === "edit") return editGraph(lib, positive, negative, seed, opts);
  const img2img = mode === "img2img" || mode === "inpaint";
  const inpaint = mode === "inpaint";
  const graph = {
    "53": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: model.checkpoint } },
    "45": {
      class_type: "CLIPLoader",
      inputs: {
        clip_name: model.clip_name,
        type: model.clip_type,
        device: model.clip_device ?? "default"
      }
    },
    "15": { class_type: "VAELoader", inputs: { vae_name: model.vae } },
    "11": { class_type: "CLIPTextEncode", inputs: { text: positive, clip: ["45", 0] } },
    "12": { class_type: "CLIPTextEncode", inputs: { text: negative, clip: ["45", 0] } },
    "8": { class_type: "VAEDecode", inputs: {} },
    "9": { class_type: "SaveImage", inputs: { images: ["8", 0], filename_prefix: "comic/_tmp" } }
  };
  let modelRef = ["53", 0];
  let clipRef = ["45", 0];
  let nextLoraId = 0;
  const addLora = (node) => {
    const id = `lora_${nextLoraId++}`;
    if (id in graph) throw new ComfyError(`\u91CD\u590D\u7684\u5DE5\u4F5C\u6D41\u8282\u70B9\uFF1A${id}`);
    graph[id] = node;
    return id;
  };
  for (const lora of loras) {
    if (lora.strength_clip === 0) {
      const id = addLora({
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: modelRef,
          lora_name: lora.name,
          strength_model: lora.strength_model
        }
      });
      modelRef = [id, 0];
    } else {
      const id = addLora({
        class_type: "LoraLoader",
        inputs: {
          model: modelRef,
          clip: clipRef,
          lora_name: lora.name,
          strength_model: lora.strength_model,
          strength_clip: lora.strength_clip
        }
      });
      modelRef = [id, 0];
      clipRef = [id, 1];
    }
  }
  graph["11"].inputs.clip = clipRef;
  graph["12"].inputs.clip = clipRef;
  if (img2img) {
    if (!opts?.inputImage) throw new ComfyError(`${mode} \u9700\u8981\u53C2\u8003\u56FE\uFF0C\u4F46\u6CA1\u7ED9 inputImage`);
    graph["70"] = { class_type: "LoadImage", inputs: { image: opts.inputImage, upload: "image" } };
    graph["71"] = { class_type: "VAEEncode", inputs: { pixels: ["70", 0], vae: ["15", 0] } };
  } else {
    graph["28"] = {
      class_type: "EmptyLatentImage",
      inputs: { width: canvas.width, height: canvas.height, batch_size: 1 }
    };
  }
  let latentRef = img2img ? ["71", 0] : ["28", 0];
  if (inpaint) {
    if (!opts?.maskImage) throw new ComfyError("inpaint \u9700\u8981\u906E\u7F69\uFF0C\u4F46\u6CA1\u7ED9 maskImage");
    graph["72"] = {
      class_type: "LoadImageMask",
      inputs: { image: opts.maskImage, channel: "red", upload: "image" }
    };
    graph["73"] = {
      class_type: "SetLatentNoiseMask",
      inputs: { samples: latentRef, mask: ["72", 0] }
    };
    latentRef = ["73", 0];
  }
  graph["19"] = {
    class_type: "KSampler",
    inputs: {
      model: modelRef,
      positive: ["11", 0],
      negative: ["12", 0],
      latent_image: latentRef,
      seed,
      steps: sampling.steps,
      cfg: sampling.cfg,
      sampler_name: sampling.sampler_name,
      scheduler: sampling.scheduler,
      // t2i 必须 1：EmptyLatentImage 是纯噪声，降 denoise 只会出噪声图。
      // inpaint 反过来要接近 1，否则遮罩区只擦掉一点、等于没改。
      denoise: inpaint ? opts?.denoise ?? 0.9 : img2img ? opts?.denoise ?? 0.55 : sampling.denoise
    }
  };
  graph["8"].inputs.samples = ["19", 0];
  graph["8"].inputs.vae = ["15", 0];
  return graph;
}
function editGraph(lib, positive, negative, seed, opts) {
  const { model, sampling, canvas } = lib;
  if (!opts?.inputImage) throw new ComfyError("edit \u9700\u8981\u53C2\u8003\u56FE\uFF0C\u4F46\u6CA1\u7ED9 inputImage");
  const graph = {
    "53": { class_type: "UNETLoader", inputs: { unet_name: model.checkpoint, weight_dtype: "default" } },
    "45": {
      class_type: "CLIPLoader",
      inputs: { clip_name: model.clip_name, type: model.clip_type ?? "qwen_image", device: "default" }
    },
    "15": { class_type: "VAELoader", inputs: { vae_name: model.vae } },
    "70": { class_type: "LoadImage", inputs: { image: opts.inputImage, upload: "image" } },
    "11": {
      class_type: "TextEncodeQwenImageEdit",
      inputs: {
        clip: ["45", 0],
        vae: ["15", 0],
        image: ["70", 0],
        prompt: positive
      }
    },
    "12": { class_type: "CLIPTextEncode", inputs: { text: negative, clip: ["45", 0] } },
    "28": {
      class_type: "EmptySD3LatentImage",
      inputs: { width: canvas.width, height: canvas.height, batch_size: 1 }
    },
    "19": {
      class_type: "KSampler",
      inputs: {
        model: ["53", 0],
        positive: ["11", 0],
        negative: ["12", 0],
        latent_image: ["28", 0],
        seed,
        steps: sampling.steps,
        cfg: sampling.cfg,
        sampler_name: sampling.sampler_name,
        scheduler: sampling.scheduler,
        denoise: sampling.denoise ?? 1
      }
    },
    "8": { class_type: "VAEDecode", inputs: { samples: ["19", 0], vae: ["15", 0] } },
    "9": { class_type: "SaveImage", inputs: { images: ["8", 0], filename_prefix: "comic/_tmp" } }
  };
  return graph;
}
async function comfyLoraNames(opts) {
  const res = await fetch(url(opts, "/object_info/LoraLoader"), { signal: opts?.signal });
  if (!res.ok) throw new ComfyError(`\u8BFB\u4E0D\u5230 LoraLoader \u8282\u70B9\uFF08HTTP ${res.status}\uFF09`);
  const data = await res.json();
  return data.LoraLoader?.input?.required?.lora_name?.[0] ?? [];
}
async function comfyUploadImage(filePath, opts) {
  const bytes = fs13.readFileSync(filePath);
  const body = new FormData();
  body.append("image", new Blob([new Uint8Array(bytes)]), path14.basename(filePath));
  body.append("overwrite", "true");
  const res = await fetch(url(opts, "/upload/image"), { method: "POST", body, signal: opts?.signal });
  const data = await res.json();
  if (!res.ok || !data.name) throw new ComfyError("\u4E0A\u4F20\u53C2\u8003\u56FE\u5230 ComfyUI \u5931\u8D25");
  return data.name;
}
function collectOutputs(outputs = {}) {
  const files = [];
  for (const node of Object.values(outputs)) {
    for (const value of Object.values(node)) {
      if (!Array.isArray(value)) continue;
      for (const item of value) {
        if (item && typeof item === "object" && "filename" in item) {
          files.push(item);
        }
      }
    }
  }
  return files;
}
async function comfySubmit(lib, positive, negative, seed, opts, graph) {
  opts?.signal?.throwIfAborted();
  const baseUrl = opts?.baseUrl ?? serviceUrl("comfyui");
  const res = await submitRequest(baseUrl, JSON.stringify({
    prompt: apiGraph(lib, positive, negative, seed, graph),
    client_id: "local-ai-comic"
  }));
  const body = await res.json();
  if (!res.ok || !body.prompt_id) {
    throw new ComfyError(
      `ComfyUI \u62D2\u7EDD\u5DE5\u4F5C\u6D41: ${JSON.stringify(body.error ?? body.node_errors ?? body).slice(0, 900)}`
    );
  }
  rememberPrompt(opts?.signal, body.prompt_id, baseUrl);
  return body.prompt_id;
}
async function comfyWait(promptId, opts) {
  return observeComfy(opts?.signal, async () => {
    const started = Date.now();
    const timeoutMs = opts?.timeoutMs ?? 60 * 60 * 1e3;
    const pollMs = opts?.pollMs ?? 2e3;
    while (Date.now() - started < timeoutMs) {
      if (opts?.signal?.aborted) throw new ComfyError("\u5DF2\u53D6\u6D88");
      try {
        const res = await fetch(url(opts, `/history/${promptId}`), { signal: opts?.signal });
        const data = await res.json();
        const item = data[promptId];
        if (item) {
          const str = item.status?.status_str;
          if (str === "error") {
            throw new ComfyError(
              `ComfyUI \u6267\u884C\u5931\u8D25: ${JSON.stringify(item.status?.messages).slice(0, 1500)}`
            );
          }
          const files = collectOutputs(item.outputs);
          if (files.length) return { files, seconds: (Date.now() - started) / 1e3 };
        }
      } catch (err) {
        if (opts?.signal?.aborted || err instanceof ComfyError) throw err;
      }
      await new Promise((resolve3) => setTimeout(resolve3, pollMs));
    }
    throw new ComfyError(`\u7B49\u5F85 ComfyUI \u7ED3\u679C\u8D85\u65F6: ${promptId}`);
  });
}
async function comfyDownload(file2, dest, opts) {
  return observeComfy(opts?.signal, async () => {
    const params = new URLSearchParams({
      filename: file2.filename,
      subfolder: file2.subfolder ?? "",
      type: file2.type ?? "output"
    });
    const res = await fetch(url(opts, `/view?${params}`), { signal: opts?.signal });
    if (!res.ok) throw new ComfyError(`\u4E0B\u8F7D ComfyUI \u6587\u4EF6\u5931\u8D25: ${file2.filename}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    fs13.mkdirSync(path14.dirname(dest), { recursive: true });
    opts?.signal?.throwIfAborted();
    fs13.writeFileSync(dest, buffer);
  });
}
var ComfyError;
var init_comfy = __esm({
  "packages/core/src/comic/comfy.ts"() {
    "use strict";
    init_comfy_cancellation();
    init_services();
    ComfyError = class extends Error {
    };
  }
});

// packages/core/src/comic/compile.ts
function pick(table, tag, what) {
  const value = table[tag];
  if (typeof value !== "string" || !value) {
    throw new SpecError(
      `${what}="${tag}" \u4E0D\u5728\u63D0\u793A\u8BCD\u5E93\u91CC\uFF08\u53EF\u9009\uFF1A${Object.keys(table).join(", ")}\uFF09`
    );
  }
  return value;
}
function resolveSeed(spec, panel, fix, fallback) {
  const raw = fix?.seed ?? panel.seed ?? spec.seed;
  if (raw === void 0 || raw === null || raw === "" || raw === "random") {
    return fallback ? fallback() : "random";
  }
  return raw;
}
function resolvePersona(lib, spec, panel) {
  const panelPersona = panel.persona?.trim();
  if (panelPersona) return { persona: panelPersona, personaSource: "panel" };
  const specPersona = spec.persona?.trim();
  if (specPersona) return { persona: specPersona, personaSource: "spec" };
  const libPersona = lib._persona?.positive?.trim();
  if (libPersona) return { persona: libPersona, personaSource: "lib" };
  return {
    persona: pick(lib.character, spec.character_tag, "character_tag"),
    personaSource: "character"
  };
}
function resolveLoras(lib, spec, panel, modelVersion) {
  const configured = spec.loras ?? lib.model?.lora ?? [];
  const scale = panel.lora_scale ?? 1;
  const catalog = listLoras();
  const byName = new Map(catalog.map((o) => [o.name, o]));
  const version2 = modelVersion ?? spec.modelVersion ?? lib.model.version ?? "";
  const loras = [];
  const triggers = [];
  const dropped = [];
  for (const l of configured) {
    if (l.enabled === false) continue;
    const opt = byName.get(l.name);
    if (version2 && opt && !opt.compatibleWith(version2)) {
      const bases = opt.baseModels.length ? opt.baseModels.join(", ") : "\u7A7A";
      dropped.push({ name: l.name, reason: `\u4E0E\u6A21\u578B\u7248\u672C ${version2} \u4E0D\u517C\u5BB9\uFF08baseModels: ${bases}\uFF09` });
      continue;
    }
    const trigger = l.trigger ?? opt?.trigger ?? lib.lora?.available?.find((item) => item.name === l.name)?.trigger;
    loras.push({
      name: l.name,
      // 四舍五入到 3 位：滑块给的是 0.05 步进，浮点乘完会留 0.30000000000000004
      strength_model: Math.round(l.strength_model * scale * 1e3) / 1e3,
      strength_clip: Math.round(l.strength_clip * scale * 1e3) / 1e3,
      label: opt?.label,
      trigger
    });
    const t = trigger?.trim();
    if (t) triggers.push(t);
  }
  return { loras, triggers, dropped };
}
function resolveGeneration(lib, spec, panel) {
  const mode = panel.mode ?? spec.generation?.mode ?? lib.generation?.mode ?? "t2i";
  const denoise = panel.denoise ?? spec.generation?.denoise ?? lib.generation?.denoise ?? 0.55;
  const page = spec.pages?.find((p) => (p.panels ?? []).includes(panel.id));
  const reference = panel.reference_panel?.trim() || page?.reference?.trim() || void 0;
  return {
    mode,
    denoise: Math.min(1, Math.max(0, denoise)),
    referencePanel: reference
  };
}
function compilePrompt(lib, spec, panel, fix, fallbackSeed) {
  const style = pick(lib.style, spec.style_tag, "style_tag");
  const sceneTag = panel.scene_tag?.trim();
  const place = sceneTag ? pick(lib.scene ?? {}, sceneTag, "scene_tag") : "";
  const action = (panel.scene ?? "").trim();
  const scene = [place, action].filter(Boolean).join(", ");
  const sceneFinal = (fix?.scene ?? scene)?.trim();
  if (!sceneFinal) throw new SpecError(`${panel.id} \u7F3A scene`);
  const { persona: personaRaw, personaSource } = resolvePersona(lib, spec, panel);
  const version2 = spec.modelVersion ?? lib.model.version;
  const { loras, triggers, dropped } = resolveLoras(lib, spec, panel, version2);
  const missing = triggers.filter(
    (t) => !personaRaw.toLowerCase().includes(t.toLowerCase())
  );
  const persona = missing.length ? `${missing.join(", ")}, ${personaRaw}` : personaRaw;
  const panelNegative = panel.negative?.trim();
  const specNegative = spec.negative?.trim();
  const negative = panelNegative || specNegative || lib._persona?.negative?.trim() || pick(lib.negative, spec.negative_tag, "negative_tag");
  return {
    persona,
    personaSource,
    loras,
    dropped,
    scene: sceneFinal,
    style,
    positive: `${persona}, ${sceneFinal}, ${style}`,
    negative,
    seed: resolveSeed(spec, panel, fix, fallbackSeed)
  };
}
function segmentsOf(positive, lib, spec, persona) {
  const style = pick(lib.style, spec.style_tag, "style_tag");
  const prefix = `${persona}, `;
  const suffix = `, ${style}`;
  if (!positive.startsWith(prefix) || !positive.endsWith(suffix)) return null;
  const scene = positive.slice(prefix.length, positive.length - suffix.length);
  if (!scene || scene.includes(`${suffix}, `)) return null;
  return { persona, scene, style };
}
function compileAll(lib, spec, fixes = {}, fallbackSeed) {
  return spec.panels.map((panel) => ({
    panel,
    fix: fixes[panel.id],
    compiled: compilePrompt(lib, spec, panel, fixes[panel.id], fallbackSeed)
  }));
}
function findDuplicates(compiled) {
  const groups = /* @__PURE__ */ new Map();
  for (const { panel, compiled: c } of compiled) {
    const key = `${c.positive}\0${c.seed}`;
    const found = groups.get(key);
    if (found) found.panels.push(panel.id);
    else groups.set(key, { seed: String(c.seed), positive: c.positive, panels: [panel.id] });
  }
  return [...groups.values()].filter((g) => g.panels.length > 1).map((g) => ({ ...g, positive: g.positive.slice(0, 120) }));
}
var SEGMENT_ORDER, SpecError;
var init_compile = __esm({
  "packages/core/src/comic/compile.ts"() {
    "use strict";
    init_loras();
    SEGMENT_ORDER = ["persona", "scene", "style"];
    SpecError = class extends Error {
    };
  }
});

// packages/core/src/comic/types.ts
var init_types = __esm({
  "packages/core/src/comic/types.ts"() {
    "use strict";
  }
});

// packages/core/src/comic/models.ts
import fs14 from "node:fs";
import path15 from "node:path";
function modelsDir() {
  return path15.join(localAiRoot(), MODELS_DIR);
}
function assertId(id) {
  if (!id || /[\\/]/.test(id) || id.includes("..")) {
    throw new Error(`\u627E\u4E0D\u5230\u6A21\u578B\u6E05\u5355: ${id}`);
  }
}
function hasModelManifest(id) {
  assertId(id);
  return fs14.existsSync(path15.join(modelsDir(), `${id}.json`));
}
function readModelManifest(id) {
  assertId(id);
  const file2 = path15.join(modelsDir(), `${id}.json`);
  if (!fs14.existsSync(file2)) throw new Error(`\u627E\u4E0D\u5230\u6A21\u578B\u6E05\u5355: ${id}`);
  let raw;
  try {
    raw = JSON.parse(fs14.readFileSync(file2, "utf8"));
  } catch (err) {
    throw new Error(`\u6A21\u578B\u6E05\u5355\u4E0D\u662F\u5408\u6CD5 JSON (${id}): ${err instanceof Error ? err.message : err}`);
  }
  if (raw.id !== id) throw new Error(`\u6A21\u578B\u6E05\u5355 id \u4E0E\u6587\u4EF6\u540D\u4E0D\u4E00\u81F4: ${file2} \u91CC\u662F ${String(raw.id)}`);
  for (const key of ["label", "base", "checkpoint", "clip_name", "clip_type", "vae"]) {
    if (typeof raw[key] !== "string" || !raw[key]) throw new Error(`\u6A21\u578B\u6E05\u5355 ${id} \u7F3A ${key}`);
  }
  if (raw.checkpoint_dir !== void 0 && raw.checkpoint_dir !== "checkpoints" && raw.checkpoint_dir !== "diffusion_models") {
    throw new Error(`\u6A21\u578B\u6E05\u5355 ${id} \u7684 checkpoint_dir \u53EA\u80FD\u662F checkpoints \u6216 diffusion_models`);
  }
  return raw;
}
function listModelManifests() {
  const dir = modelsDir();
  if (!fs14.existsSync(dir)) return [];
  return fs14.readdirSync(dir).filter((name2) => name2.endsWith(".json")).map((name2) => readModelManifest(name2.slice(0, -".json".length))).sort((a, b) => a.id.localeCompare(b.id));
}
function currentDefaultModelVersion() {
  const file2 = COMIC_PATHS.promptLib;
  if (!fs14.existsSync(file2)) return "";
  try {
    const raw = JSON.parse(fs14.readFileSync(file2, "utf8"));
    return typeof raw.model?.version === "string" ? raw.model.version : "";
  } catch {
    return "";
  }
}
function versionOf(model) {
  return model && typeof model.version === "string" ? model.version : "";
}
function resolveModel(lib) {
  const model = lib.model;
  const version2 = versionOf(model);
  if (version2) {
    const manifest = readModelManifest(version2);
    const lora = "lora" in model ? model.lora : void 0;
    return {
      from: "manifest",
      id: manifest.id,
      label: manifest.label,
      base: manifest.base,
      version: manifest.id,
      checkpoint: manifest.checkpoint,
      clip_name: manifest.clip_name,
      clip_type: manifest.clip_type,
      clip_device: manifest.clip_device,
      vae: manifest.vae,
      lora,
      sampling: manifest.sampling,
      canvas: manifest.canvas
    };
  }
  if (model && typeof model.checkpoint === "string") {
    const inline = model;
    return {
      from: "inline",
      id: "",
      label: inline.checkpoint,
      base: "",
      warning: `\u63D0\u793A\u8BCD\u5E93 model \u4ECD\u662F\u65E7\u7684 inline \u5199\u6CD5\uFF08${inline.checkpoint}\uFF09\uFF0C\u672A\u6307\u5411\u6A21\u578B\u6E05\u5355\u7248\u672C`,
      checkpoint: inline.checkpoint,
      clip_name: inline.clip_name,
      clip_type: inline.clip_type,
      clip_device: inline.clip_device,
      vae: inline.vae,
      lora: inline.lora
    };
  }
  throw new Error("\u63D0\u793A\u8BCD\u5E93 model \u6BB5\u65E0\u6CD5\u89E3\u6790");
}
function applyModelManifest(lib, id) {
  const manifest = readModelManifest(id);
  lib.model = {
    version: manifest.id,
    checkpoint: manifest.checkpoint,
    clip_name: manifest.clip_name,
    clip_type: manifest.clip_type,
    clip_device: manifest.clip_device ?? lib.model.clip_device,
    vae: manifest.vae,
    lora: lib.model.lora
  };
  if (manifest.sampling) {
    lib.sampling = {
      steps: manifest.sampling.steps ?? lib.sampling.steps,
      cfg: manifest.sampling.cfg ?? lib.sampling.cfg,
      sampler_name: manifest.sampling.sampler_name ?? lib.sampling.sampler_name,
      scheduler: manifest.sampling.scheduler ?? lib.sampling.scheduler,
      denoise: manifest.sampling.denoise ?? lib.sampling.denoise
    };
  }
  if (manifest.canvas) {
    lib.canvas = {
      ...lib.canvas,
      width: manifest.canvas.width ?? lib.canvas.width,
      height: manifest.canvas.height ?? lib.canvas.height,
      note: manifest.canvas.note ?? lib.canvas.note
    };
  }
}
function modelFiles(manifest) {
  const root = path15.join(localAiRoot(), "models", "comfyui");
  const checkpointDir = manifest.checkpoint_dir ?? "checkpoints";
  return {
    checkpoint: fs14.existsSync(path15.join(root, checkpointDir, manifest.checkpoint)),
    clip: fs14.existsSync(path15.join(root, "text_encoders", manifest.clip_name)),
    vae: fs14.existsSync(path15.join(root, "vae", manifest.vae))
  };
}
function inRange(value, min, max) {
  return typeof value === "number" && !Number.isNaN(value) && value >= min && value <= max;
}
function checkModels() {
  const issues = [];
  let manifests = [];
  try {
    manifests = listModelManifests();
  } catch (err) {
    issues.push({ level: "error", id: "", message: err instanceof Error ? err.message : String(err) });
    return issues;
  }
  for (const manifest of manifests) {
    const files = modelFiles(manifest);
    if (!files.checkpoint) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `\u627E\u4E0D\u5230 checkpoint: models/comfyui/${manifest.checkpoint_dir ?? "checkpoints"}/${manifest.checkpoint}`
      });
    }
    if (!files.clip) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `\u627E\u4E0D\u5230\u6587\u672C\u7F16\u7801\u5668: models/comfyui/text_encoders/${manifest.clip_name}`
      });
    }
    if (!files.vae) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `\u627E\u4E0D\u5230 VAE: models/comfyui/vae/${manifest.vae}`
      });
    }
    const sampling = manifest.sampling;
    if (sampling) {
      if (sampling.steps != null && !inRange(sampling.steps, 1, 100)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.steps=${sampling.steps} \u8D8A\u754C\uFF0C\u5E94\u5728 1 ~ 100` });
      }
      if (sampling.cfg != null && !inRange(sampling.cfg, 0, 20)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.cfg=${sampling.cfg} \u8D8A\u754C\uFF0C\u5E94\u5728 0 ~ 20` });
      }
      if (sampling.denoise != null && !inRange(sampling.denoise, 0, 1)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.denoise=${sampling.denoise} \u8D8A\u754C\uFF0C\u5E94\u5728 0 ~ 1` });
      }
    }
  }
  const known = new Set(manifests.map((item) => item.id));
  const fallback = currentDefaultModelVersion();
  for (const ref of loraProjectRefs()) {
    const version2 = ref.modelVersion || fallback;
    if (!version2 || !known.has(version2)) continue;
    for (const lora of ref.loras) {
      if (lora.compatibleWith(version2)) continue;
      issues.push({
        level: "warn",
        id: version2,
        message: `LoRA ${lora.name} \u88AB ${ref.project} \u5F15\u7528\uFF0C\u4F46 baseModels \u4E0D\u542B ${version2}`
      });
    }
  }
  return issues;
}
var MODELS_DIR;
var init_models = __esm({
  "packages/core/src/comic/models.ts"() {
    "use strict";
    init_config();
    init_loras();
    init_paths();
    MODELS_DIR = path15.join("scripts", "comic", "models");
  }
});

// packages/core/src/comic/spec.ts
var spec_exports = {};
__export(spec_exports, {
  FIXES_ABOUT_KEY: () => FIXES_ABOUT_KEY,
  SpecError: () => SpecError2,
  loadFixes: () => loadFixes,
  loadFixesAbout: () => loadFixesAbout,
  loadLayout: () => loadLayout,
  loadPromptLib: () => loadPromptLib,
  loadSpec: () => loadSpec,
  saveFixes: () => saveFixes,
  stamp: () => stamp,
  writePromptLib: () => writePromptLib
});
import fs15 from "node:fs";
import path16 from "node:path";
function readJson2(file2, what) {
  if (!fs15.existsSync(file2)) throw new SpecError2(`\u627E\u4E0D\u5230${what}: ${file2}`);
  try {
    return JSON.parse(fs15.readFileSync(file2, "utf8"));
  } catch (err) {
    throw new SpecError2(`${what} \u4E0D\u662F\u5408\u6CD5 JSON (${file2}): ${err instanceof Error ? err.message : err}`);
  }
}
function overlaySampling(base3, over) {
  if (!over) return base3;
  return {
    steps: over.steps ?? base3.steps,
    cfg: over.cfg ?? base3.cfg,
    sampler_name: over.sampler_name ?? base3.sampler_name,
    scheduler: over.scheduler ?? base3.scheduler,
    denoise: over.denoise ?? base3.denoise
  };
}
function overlayCanvas(base3, over) {
  if (!over) return base3;
  return {
    ...base3,
    width: over.width ?? base3.width,
    height: over.height ?? base3.height,
    note: over.note ?? base3.note
  };
}
function loadPromptLib(file2) {
  const lib = readJson2(file2 ?? COMIC_PATHS.promptLib, "\u63D0\u793A\u8BCD\u5E93");
  for (const key of ["model", "sampling", "canvas", "character", "style", "negative"]) {
    if (!lib[key]) throw new SpecError2(`\u63D0\u793A\u8BCD\u5E93\u7F3A ${key} \u6BB5`);
  }
  const resolved = resolveModel(lib);
  if (resolved.warning) console.warn(resolved.warning);
  lib.model = {
    version: resolved.version,
    checkpoint: resolved.checkpoint,
    clip_name: resolved.clip_name,
    clip_type: resolved.clip_type,
    clip_device: resolved.clip_device,
    vae: resolved.vae,
    lora: resolved.lora
  };
  lib.sampling = overlaySampling(lib.sampling, resolved.sampling);
  lib.canvas = overlayCanvas(lib.canvas, resolved.canvas);
  const available = listLoras().filter((entry) => entry.catalogued).map((entry) => ({
    name: entry.name,
    label: entry.label,
    kind: entry.kind,
    trigger: entry.trigger,
    note: entry.note
  }));
  lib.lora = { _note: lib.lora?._note, available };
  return lib;
}
function writePromptLib(lib, file2) {
  const target = file2 ?? COMIC_PATHS.promptLib;
  fs15.writeFileSync(target, `${JSON.stringify(lib, null, 2)}
`, "utf8");
}
function loadSpec(projectOrSpec) {
  const specPath = resolveSpecPath(projectOrSpec);
  const spec = readJson2(specPath, "\u6F2B\u753B\u5B9A\u4E49");
  if (!Array.isArray(spec.panels) || !spec.panels.length) {
    throw new SpecError2("\u6F2B\u753B\u5B9A\u4E49\u91CC panels \u4E3A\u7A7A");
  }
  if (!Array.isArray(spec.pages) || !spec.pages.length) {
    throw new SpecError2("\u6F2B\u753B\u5B9A\u4E49\u91CC pages \u4E3A\u7A7A");
  }
  return { spec, specPath };
}
function loadFixes(specPath) {
  const file2 = fixesPath(specPath);
  if (!fs15.existsSync(file2)) return {};
  const raw = readJson2(file2, "\u91CD\u8DD1\u8986\u76D6\u8868");
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k.startsWith("_")) continue;
    if (v && typeof v === "object") out[k] = v;
  }
  return out;
}
function loadFixesAbout(specPath) {
  const file2 = fixesPath(specPath);
  if (!fs15.existsSync(file2)) return "";
  try {
    const raw = JSON.parse(fs15.readFileSync(file2, "utf8"));
    const v = raw[FIXES_ABOUT_KEY];
    return typeof v === "string" ? v : "";
  } catch {
    return "";
  }
}
function saveFixes(specPath, fixes, about) {
  const file2 = fixesPath(specPath);
  fs15.mkdirSync(path16.dirname(file2), { recursive: true });
  const text = about ?? loadFixesAbout(specPath);
  const body = {};
  if (text) body[FIXES_ABOUT_KEY] = text;
  for (const [k, v] of Object.entries(fixes)) {
    if (k === FIXES_ABOUT_KEY) continue;
    body[k] = v;
  }
  fs15.writeFileSync(file2, `${JSON.stringify(body, null, 1)}
`, "utf8");
}
function loadLayout(specPath, override2) {
  const file2 = override2 ?? `${specPath.replace(/comic\.json$/, "")}layout.json`;
  const lay = readJson2(file2, "\u843D\u7248\u53C2\u6570");
  if (!Array.isArray(lay.panel_size) || lay.panel_size.length !== 2) {
    throw new SpecError2("\u843D\u7248\u53C2\u6570\u7F3A panel_size: [\u5BBD, \u9AD8]");
  }
  return lay;
}
function stamp() {
  const d = /* @__PURE__ */ new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
var SpecError2, FIXES_ABOUT_KEY;
var init_spec = __esm({
  "packages/core/src/comic/spec.ts"() {
    "use strict";
    init_loras();
    init_models();
    init_paths();
    SpecError2 = class extends Error {
    };
    FIXES_ABOUT_KEY = "_about";
  }
});

// packages/core/src/comic/validate.ts
import fs16 from "node:fs";
function splitIssue(raw) {
  const m = /^\[([^\]]+)\]\s*(.*)$/.exec(raw);
  if (!m) return { panelId: null, text: raw };
  return { panelId: m[1], text: m[2] };
}
function at(panelId, message) {
  return panelId ? `[${panelId}] ${message}` : message;
}
function validate2(options) {
  const { spec, specPath } = loadSpec(options.specPath);
  const lib = loadPromptLib(options.libPath);
  const fixes = loadFixes(specPath);
  const errors = [];
  const warnings = [];
  if (spec.modelVersion && !hasModelManifest(spec.modelVersion)) {
    errors.push(`\u9879\u76EE\u9489\u7684\u6A21\u578B\u7248\u672C ${spec.modelVersion} \u4E0D\u5B58\u5728`);
  } else if (spec.modelVersion && lib.model.version && spec.modelVersion !== lib.model.version) {
    warnings.push(`\u9879\u76EE\u9489\u7684\u6A21\u578B\u7248\u672C ${spec.modelVersion} \u4E0E\u5F53\u524D\u9ED8\u8BA4 ${lib.model.version} \u4E0D\u540C`);
  }
  for (const [key, table, label] of [
    ["character_tag", lib.character, "\u89D2\u8272"],
    ["style_tag", lib.style, "\u753B\u98CE"],
    ["negative_tag", lib.negative, "\u8D1F\u5411"]
  ]) {
    const tag = spec[key];
    if (!tag) errors.push(`\u6F2B\u753B\u5B9A\u4E49\u7F3A\u5B57\u6BB5 ${key}`);
    else if (!table[tag]) {
      errors.push(`${key}="${tag}" \u4E0D\u5728\u63D0\u793A\u8BCD\u5E93\u7684\u300C${label}\u300D\u91CC\uFF08\u53EF\u9009\uFF1A${Object.keys(table).join(", ")}\uFF09`);
    }
  }
  const ids = spec.panels.map((p) => p.id);
  for (const panel of spec.panels) {
    if (!panel.id) errors.push("\u6709\u4E00\u683C\u7F3A id");
    if (!panel.scene) errors.push(at(panel.id, "\u7F3A scene"));
    if (panel.lora_scale != null) {
      const sc = panel.lora_scale;
      if (typeof sc !== "number" || Number.isNaN(sc) || sc < 0 || sc > 2) {
        errors.push(
          at(panel.id, `lora_scale=${sc} \u8D8A\u754C\uFF0C\u5E94\u5728 0 ~ 2 \u4E4B\u95F4\uFF081 = \u6309\u5E93\u7EA7\u5F3A\u5EA6\u539F\u6837\u7528\uFF09`)
        );
      }
    }
    const placeTag = panel.scene_tag?.trim();
    if (placeTag && !(lib.scene ?? {})[placeTag]) {
      const opts = Object.keys(lib.scene ?? {}).filter((k) => !k.startsWith("_"));
      errors.push(
        at(panel.id, `scene_tag="${placeTag}" \u4E0D\u5728\u8BCD\u5E93\u573A\u666F\u8868\u91CC\uFF08\u53EF\u9009\uFF1A${opts.join(", ")}\uFF09`)
      );
    }
    if (panel.unfilled) errors.push(at(panel.id, "\u8FD8\u6CA1\u586B\u753B\u9762\u63CF\u8FF0\uFF08\u5360\u4F4D\u6587\u5B57\u4E0D\u80FD\u51FA\u56FE\uFF09"));
    (panel.dialogue ?? []).forEach((d, i) => {
      if (!(d.text ?? "").trim()) {
        errors.push(at(panel.id, `\u7B2C ${i + 1} \u6761\u5BF9\u767D\u662F\u7A7A\u7684\uFF08\u8981\u4E48\u586B\u5B57\uFF0C\u8981\u4E48\u5220\u6389\u5B83\uFF09`));
      }
    });
  }
  const seen = /* @__PURE__ */ new Set();
  for (const id of ids) {
    if (seen.has(id)) errors.push(at(id, "panel id \u91CD\u590D"));
    seen.add(id);
  }
  const known = new Set(ids);
  for (const page of spec.pages) {
    if (!Array.isArray(page.panels) || !page.panels.length) {
      errors.push(`\u7B2C${page.page}\u9875\u6CA1\u6709\u6307\u5B9A panels`);
      continue;
    }
    for (const pid of page.panels) {
      if (!known.has(pid)) errors.push(`\u7B2C${page.page}\u9875\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u683C ${pid}`);
    }
  }
  let compiled = [];
  try {
    compiled = compileAll(lib, spec, fixes);
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }
  const distinct = {
    persona: new Set(compiled.map((c) => c.compiled.persona)).size,
    style: new Set(compiled.map((c) => c.compiled.style)).size,
    scene: new Set(compiled.map((c) => c.compiled.scene)).size,
    seed: new Set(compiled.map((c) => String(c.compiled.seed))).size
  };
  const dropped = /* @__PURE__ */ new Map();
  for (const item of compiled) {
    for (const entry of item.compiled.dropped ?? []) dropped.set(entry.name, entry.reason);
  }
  for (const [name2, reason] of dropped) warnings.push(`LoRA ${name2} \u5DF2\u5254\u9664\uFF1A${reason}`);
  if (compiled.length) {
    if (distinct.persona !== 1) {
      errors.push(
        `\u4EBA\u8BBE\u6BB5\u4E0D\u4E00\u81F4\uFF08${distinct.persona} \u79CD\uFF09\u3002\u4E00\u81F4\u6027\u9760\u9010\u5B57\u76F8\u540C\uFF0C\u4E0D\u662F\u9760\u8BED\u4E49\u76F8\u8FD1 \u2014\u2014 \u68C0\u67E5\u662F\u4E0D\u662F\u67D0\u683C\u586B\u4E86\u300C\u672C\u683C\u4EBA\u8BBE\u300D`
      );
    }
    if (distinct.style !== 1) errors.push(`\u98CE\u683C\u6BB5\u4E0D\u4E00\u81F4\uFF08${distinct.style} \u79CD\uFF09`);
    const negs = new Set(compiled.map((c) => c.compiled.negative)).size;
    if (negs !== 1) warnings.push(`\u8D1F\u5411\u6BB5\u6709 ${negs} \u79CD\u3002\u901A\u5E38\u5E94\u7EDF\u4E00\uFF0C\u5C11\u6570\u683C\u53EF\u5355\u72EC\u8986\u76D6`);
    if (distinct.scene !== compiled.length) {
      warnings.push(
        `\u5267\u60C5\u6BB5\u53EA\u6709 ${distinct.scene} \u79CD\uFF08\u5171 ${compiled.length} \u683C\uFF09\uFF0C\u6709\u683C\u5B50\u5199\u4E86\u540C\u6837\u7684\u753B\u9762\u63CF\u8FF0`
      );
    }
  }
  const duplicates2 = findDuplicates(compiled);
  for (const d of duplicates2) {
    errors.push(
      // 一组重复可能牵涉多格，用第一格当跳转目标，正文里列全
      at(
        d.panels[0],
        `\u8FD9\u4E9B\u683C\u7684\u6B63\u5411\u63D0\u793A\u8BCD\u4E0E\u79CD\u5B50\u5B8C\u5168\u76F8\u540C\uFF0C\u91CD\u8DD1\u4F1A\u51FA\u4E00\u6837\u7684\u56FE\uFF1A${d.panels.join(", ")}\uFF08seed=${d.seed}\uFF09\u3002\u7ED9\u5B83\u4EEC\u5404\u81EA\u4E0D\u540C\u7684\u5267\u60C5\u6BB5\u6216\u79CD\u5B50\u3002`
      )
    );
  }
  for (const item of compiled) {
    if (!segmentsOf(item.compiled.positive, lib, spec, item.compiled.persona)) {
      errors.push(at(item.panel.id, `\u62FC\u88C5\u4E32\u65E0\u6CD5\u53CD\u89E3\uFF0C\u8BF4\u660E\u6BB5\u91CC\u542B\u6B67\u4E49\u7684 ", "`));
    }
  }
  for (const item of compiled) {
    const low = item.compiled.scene.toLowerCase();
    const hit = BANNED_SCENE_TERMS.filter((term) => low.includes(term));
    if (hit.length) {
      errors.push(
        at(
          item.panel.id,
          `\u5267\u60C5\u6BB5\u542B\u5206\u683C\u8BCD [${hit.join(", ")}] \u2014\u2014 \u6A21\u578B\u4F1A\u81EA\u5DF1\u53BB\u753B\u683C\uFF0C\u7834\u574F\u4E00\u683C\u4E00\u56FE\u7684\u524D\u63D0`
        )
      );
    }
  }
  for (const panel of spec.panels) {
    for (const bubble of panel.dialogue ?? []) {
      const [gx, gy] = bubble.at ?? [0, 0];
      const [gw, gh] = bubble.size ?? [1, 1];
      if (gx < 0 || gy < 0 || gx + gw > 1.001 || gy + gh > 1.001) {
        warnings.push(
          at(
            panel.id,
            `\u5BF9\u8BDD\u6846\u8D8A\u51FA\u683C\u5B50: at=[${gx}, ${gy}] size=[${gw}, ${gh}]\uFF08\u843D\u7248\u540E\u4F1A\u88AB\u88C1\u6389\uFF09`
          )
        );
      }
      if (bubble.tail) {
        const [tx, ty] = bubble.tail;
        if (tx < 0 || tx > 1 || ty < 0 || ty > 1) {
          warnings.push(at(panel.id, `\u5C3E\u5DF4\u5C16 [${tx}, ${ty}] \u4E0D\u5728\u683C\u5B50\u5185`));
        }
      }
      if (bubble.tail_from) {
        const [fx, fy] = bubble.tail_from;
        if (fx < 0 || fx > 1 || fy < 0 || fy > 1) {
          warnings.push(at(panel.id, `\u5C3E\u5DF4\u8D77\u70B9 [${fx}, ${fy}] \u4E0D\u5728\u683C\u5B50\u5185`));
        }
      }
      if (bubble.tail_width != null) {
        const tw = bubble.tail_width;
        if (!(tw >= 4e-3 && tw <= 0.5)) {
          warnings.push(at(panel.id, `\u5C3E\u5DF4\u7C97\u7EC6 ${tw} \u8D8A\u754C\uFF0C\u5E94\u5728 0.004 ~ 0.5 \u4E4B\u95F4\uFF08\u5360\u683C\u5B50\u5BBD\u5EA6\u7684\u6BD4\u4F8B\uFF09`));
        }
      }
    }
  }
  for (const item of compiled) {
    if (!fs16.existsSync(panelFile(specPath, item.panel.id))) {
      warnings.push(at(item.panel.id, "\u8FD8\u6CA1\u6709\u51FA\u56FE"));
    }
  }
  return {
    spec: specPath,
    panelCount: spec.panels.length,
    pageCount: spec.pages.length,
    distinctSegments: distinct,
    duplicateGroups: duplicates2,
    errors,
    warnings,
    ok: errors.length === 0
  };
}
function formatReport(report) {
  const lines = [];
  lines.push(`=== validate ${report.spec} ===`);
  lines.push(`\u683C\u6570 ${report.panelCount} | \u9875\u6570 ${report.pageCount}`);
  lines.push(
    `\u4EBA\u8BBE\u6BB5\u53D6\u503C\u6570 ${report.distinctSegments.persona} | \u98CE\u683C\u6BB5\u53D6\u503C\u6570 ${report.distinctSegments.style} | \u5267\u60C5\u6BB5\u53D6\u503C\u6570 ${report.distinctSegments.scene} | \u79CD\u5B50\u53D6\u503C\u6570 ${report.distinctSegments.seed}`
  );
  lines.push("-".repeat(70));
  const render = (raw) => {
    const { panelId, text } = splitIssue(raw);
    return panelId ? `${panelId}: ${text}` : text;
  };
  for (const w of report.warnings) lines.push(`  [\u8B66\u544A] ${render(w)}`);
  for (const e of report.errors) lines.push(`  [\u9519\u8BEF] ${render(e)}`);
  if (report.ok && !report.warnings.length) lines.push("  \u5168\u90E8\u901A\u8FC7\uFF1A\u4E00\u81F4\u6027\u5951\u7EA6\u6210\u7ACB\u3002");
  else if (report.ok) lines.push(`  \u65E0\u9519\u8BEF\uFF0C${report.warnings.length} \u6761\u8B66\u544A\u3002`);
  return lines.join("\n");
}
var BANNED_SCENE_TERMS;
var init_validate = __esm({
  "packages/core/src/comic/validate.ts"() {
    "use strict";
    init_compile();
    init_models();
    init_paths();
    init_spec();
    BANNED_SCENE_TERMS = [
      "panel 1",
      "panel 2",
      "2x2",
      "four panels",
      "comic page",
      "grid",
      "split screen"
    ];
  }
});

// packages/core/src/comic/png.ts
import fs17 from "node:fs";
import zlib from "node:zlib";
function channelsFor(colorType) {
  switch (colorType) {
    case 0:
      return 1;
    // 灰度
    case 2:
      return 3;
    // RGB
    case 4:
      return 2;
    // 灰度 + alpha
    case 6:
      return 4;
    // RGBA
    default:
      throw new PngError(`\u4E0D\u652F\u6301\u7684 PNG color type ${colorType}\uFF08\u8C03\u8272\u677F/16-bit \u672A\u5B9E\u73B0\uFF09`);
  }
}
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}
function decodePng(file2) {
  const raw = fs17.readFileSync(file2);
  if (raw.length < 8 || !raw.subarray(0, 8).equals(SIGNATURE)) {
    throw new PngError(`\u4E0D\u662F PNG \u6587\u4EF6: ${file2}`);
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  let bitDepth = 0;
  let interlace = 0;
  const idat = [];
  while (offset + 8 <= raw.length) {
    const length = raw.readUInt32BE(offset);
    const type = raw.toString("ascii", offset + 4, offset + 8);
    const body = raw.subarray(offset + 8, offset + 8 + length);
    if (body.length < length) throw new PngError(`PNG \u5757 ${type} \u88AB\u622A\u65AD`);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      bitDepth = body[8];
      channels = channelsFor(body[9]);
      interlace = body[12];
    } else if (type === "IDAT") {
      idat.push(Buffer.from(body));
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }
  if (!width || !height) throw new PngError(`PNG \u7F3A IHDR: ${file2}`);
  if (bitDepth !== 8) throw new PngError(`\u53EA\u652F\u6301 8-bit PNG\uFF0C\u5B9E\u9645 ${bitDepth}-bit`);
  if (interlace !== 0) throw new PngError("\u4E0D\u652F\u6301\u9694\u884C(Adam7) PNG");
  if (!idat.length) throw new PngError(`PNG \u6CA1\u6709 IDAT: ${file2}`);
  const inflated = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  if (inflated.length < (stride + 1) * height) {
    throw new PngError("PNG \u50CF\u7D20\u6570\u636E\u4E0D\u5B8C\u6574");
  }
  const pixels = Buffer.alloc(stride * height);
  let prev = Buffer.alloc(stride);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[pos++];
    const line = pixels.subarray(y * stride, (y + 1) * stride);
    inflated.copy(line, 0, pos, pos + stride);
    pos += stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? line[i - channels] : 0;
      const b = prev[i];
      const c = i >= channels ? prev[i - channels] : 0;
      let value = line[i];
      switch (filter) {
        case 0:
          break;
        case 1:
          value = value + a & 255;
          break;
        case 2:
          value = value + b & 255;
          break;
        case 3:
          value = value + (a + b >> 1) & 255;
          break;
        case 4:
          value = value + paeth(a, b, c) & 255;
          break;
        default:
          throw new PngError(`\u672A\u77E5 PNG filter type ${filter}\uFF08\u7B2C ${y} \u884C\uFF09`);
      }
      line[i] = value;
    }
    prev = line;
  }
  if (channels === 3) {
    return { width, height, data: new Uint8Array(pixels) };
  }
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0, j = 0; i < width * height; i++, j += channels) {
    if (channels === 1) {
      rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = pixels[j];
    } else if (channels === 2) {
      rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = pixels[j];
    } else {
      rgb[i * 3] = pixels[j];
      rgb[i * 3 + 1] = pixels[j + 1];
      rgb[i * 3 + 2] = pixels[j + 2];
    }
  }
  return { width, height, data: rgb };
}
var PngError, SIGNATURE;
var init_png = __esm({
  "packages/core/src/comic/png.ts"() {
    "use strict";
    PngError = class extends Error {
    };
    SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  }
});

// packages/core/src/comic/drift.ts
import fs18 from "node:fs";
function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = (gn - bn) / d % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}
function circularStats(degrees) {
  if (!degrees.length) return { mean: NaN, sd: NaN, R: 0 };
  let x = 0;
  let y = 0;
  for (const d of degrees) {
    const a = d * Math.PI / 180;
    x += Math.cos(a);
    y += Math.sin(a);
  }
  x /= degrees.length;
  y /= degrees.length;
  const R = Math.hypot(x, y);
  let mean = Math.atan2(y, x) * 180 / Math.PI;
  if (mean < 0) mean += 360;
  const sd = R > 0 ? Math.sqrt(-2 * Math.log(R)) * 180 / Math.PI : NaN;
  return { mean, sd, R };
}
function sampleRgb(img) {
  const out = [];
  for (let y = 0; y < SAMPLE_H; y++) {
    const sy = Math.min(img.height - 1, Math.round(y * img.height / SAMPLE_H));
    for (let x = 0; x < SAMPLE_W; x++) {
      const sx = Math.min(img.width - 1, Math.round(x * img.width / SAMPLE_W));
      const i = (sy * img.width + sx) * 3;
      out.push(img.data[i], img.data[i + 1], img.data[i + 2]);
    }
  }
  return out;
}
function hairHue(file2) {
  const img = decodePng(file2);
  const px = sampleRgb(img);
  const total = px.length / 3;
  const hues = [];
  for (let i = 0; i < px.length; i += 3) {
    const [h, s, v] = rgbToHsv(px[i], px[i + 1], px[i + 2]);
    if (s > 0.42 && v > 0.2 && v < 0.8 && (h < 30 || h > 340)) hues.push(h);
  }
  if (!hues.length) return { pct: 0, hue: null, concentration: 0 };
  const stats = circularStats(hues);
  return {
    pct: 100 * hues.length / total,
    hue: stats.mean,
    concentration: stats.R
  };
}
function drift(specPathOrProject, options = {}) {
  const minPct = options.minPct ?? 5;
  const { spec, specPath } = loadSpec(specPathOrProject);
  const lib = loadPromptLib();
  const fixes = loadFixes(specPath);
  const panels = [];
  for (const panel of spec.panels) {
    const file2 = panelFile(specPath, panel.id);
    if (!fs18.existsSync(file2)) continue;
    const { pct, hue, concentration } = hairHue(file2);
    panels.push({
      panel: panel.id,
      seed: String(compilePrompt(lib, spec, panel, fixes[panel.id]).seed),
      hairPct: Math.round(pct * 100) / 100,
      hue: pct ? Math.round(hue * 10) / 10 : null,
      concentration: Math.round(concentration * 1e4) / 1e4
    });
  }
  const eligible = panels.filter((p) => p.hairPct >= minPct && p.hue !== null);
  const stats = eligible.length >= 2 ? circularStats(eligible.map((p) => p.hue)) : { mean: NaN, sd: NaN, R: NaN };
  const seeds = new Set(panels.map((p) => p.seed));
  const hasStats = Number.isFinite(stats.sd);
  return {
    spec: specPath,
    panels,
    compared: eligible.map((p) => p.panel),
    hairHueCircularMean: Number.isFinite(stats.mean) ? Math.round(stats.mean * 10) / 10 : null,
    hairHueCircularSd: hasStats ? Math.round(stats.sd * 10) / 10 : null,
    concentration: Number.isFinite(stats.R) ? Math.round(stats.R * 1e4) / 1e4 : null,
    distinctSeeds: seeds.size,
    verdict: !hasStats ? "\u6837\u672C\u4E0D\u8DB3" : stats.sd <= DRIFT_THRESHOLD_DEG ? "\u4E00\u81F4" : "\u6709\u6F02\u79FB",
    thresholdDeg: DRIFT_THRESHOLD_DEG
  };
}
function formatDrift(report) {
  const lines = [];
  lines.push(`=== drift ${report.spec} ===`);
  lines.push(`\u53E3\u5F84\uFF1A\u7EA2\u68D5\u53D1\u50CF\u7D20\u7684\u8272\u76F8\u5706\u7EDF\u8BA1\u3002\u53EA\u5BF9\u53D1\u50CF\u7D20\u5360\u6BD4 >= 5% \u7684\u683C\u4E4B\u95F4\u4E0B\u7ED3\u8BBA\u3002`);
  lines.push("");
  lines.push("  \u683C    \u79CD\u5B50         \u53D1\u50CF\u7D20%    \u8272\u76F8\u5706\u5747\u503C   \u96C6\u4E2D\u5EA6R");
  for (const p of report.panels) {
    const hue = p.hue === null ? "   --  " : `${p.hue.toFixed(1).padStart(6)}\xB0`;
    lines.push(
      `  ${p.panel.padEnd(5)} ${p.seed.padEnd(12)} ${p.hairPct.toFixed(2).padStart(7)}   ${hue}   ${p.concentration.toFixed(4)}`
    );
  }
  lines.push("");
  lines.push(`\u53C2\u4E0E\u6BD4\u8F83\u7684\u683C: ${report.compared.join(", ") || "\uFF08\u65E0\uFF09"}`);
  if (report.hairHueCircularSd !== null) {
    lines.push(
      `\u53D1\u8272\u5706\u5747\u503C ${report.hairHueCircularMean}\xB0  \u5706\u6807\u51C6\u5DEE ${report.hairHueCircularSd}\xB0  \u96C6\u4E2D\u5EA6 R=${report.concentration}`
    );
    lines.push(`\u5224\u636E\uFF1A\u5706\u6807\u51C6\u5DEE <= ${report.thresholdDeg}\xB0 \u89C6\u4E3A\u4E00\u81F4\uFF08\u5DEE ${report.thresholdDeg}\xB0 \u4EBA\u773C\u5DF2\u80FD\u770B\u51FA\u504F\u8272\uFF09`);
  }
  lines.push(`\u7ED3\u8BBA\uFF1A${report.verdict}`);
  lines.push("");
  lines.push(`\u79CD\u5B50\u5206\u7EC4\u6570: ${report.distinctSeeds}`);
  if (report.distinctSeeds > 1) {
    const counts = /* @__PURE__ */ new Map();
    for (const p of report.panels) counts.set(p.seed, (counts.get(p.seed) ?? 0) + 1);
    const odd = report.panels.filter((p) => counts.get(p.seed) === 1).map((p) => p.panel);
    if (odd.length) lines.push(`\u72EC\u7ACB\u79CD\u5B50\u7684\u683C: ${odd.join(", ")} \u2014\u2014 \u8FD9\u51E0\u683C\u6700\u53EF\u80FD\u51FA\u73B0\u6BD4\u4F8B/\u53D1\u578B\u6F02\u79FB`);
  }
  lines.push("");
  lines.push("\u63D0\u9192\uFF1A\u8272\u76F8\u7D27\u53EA\u8BF4\u660E**\u914D\u8272**\u4E00\u81F4\u3002\u53D1\u578B\u7ED3\u6784\u3001\u8138\u578B\u3001\u6BD4\u4F8B\u4E0D\u5728\u672C\u6307\u6807\u8986\u76D6\u8303\u56F4\u5185\uFF0C");
  lines.push("      \u90A3\u90E8\u5206\u53EA\u80FD\u9760\u4EBA\u773C\u8FC7\u8054\u7EDC\u8868\u3002drift \u662F\u7B5B\u5B50\uFF0C\u4E0D\u662F\u5224\u5B98\u3002");
  return lines.join("\n");
}
var DRIFT_THRESHOLD_DEG, SAMPLE_W, SAMPLE_H;
var init_drift = __esm({
  "packages/core/src/comic/drift.ts"() {
    "use strict";
    init_paths();
    init_png();
    init_spec();
    init_compile();
    DRIFT_THRESHOLD_DEG = 12;
    SAMPLE_W = 224;
    SAMPLE_H = 288;
  }
});

// packages/core/src/comic/archive.ts
import fs19 from "node:fs";
import path17 from "node:path";
function sameBytes(a, b) {
  try {
    const sa = fs19.statSync(a);
    const sb = fs19.statSync(b);
    if (sa.size !== sb.size) return false;
    return fs19.readFileSync(a).equals(fs19.readFileSync(b));
  } catch {
    return false;
  }
}
function readSeedFromDump(specPath, panelId) {
  try {
    const file2 = promptDumpFile(specPath, panelId);
    if (!fs19.existsSync(file2)) return null;
    const m = /^seed=(.+)$/m.exec(fs19.readFileSync(file2, "utf8"));
    return m ? m[1].trim() : null;
  } catch {
    return null;
  }
}
function pruneTakes(specPath, panelId) {
  const dir = takeDir(specPath, panelId);
  if (!fs19.existsSync(dir)) return;
  const files = fs19.readdirSync(dir).filter((f) => f.endsWith(".png")).sort();
  for (const f of files.slice(0, Math.max(0, files.length - MAX_TAKES))) {
    try {
      fs19.unlinkSync(path17.join(dir, f));
    } catch {
    }
  }
}
function archiveCurrent(specPath, panelId, currentFile) {
  const seed = readSeedFromDump(specPath, panelId) ?? "unknown";
  const stamp3 = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:.]/g, "").replace("Z", "");
  const dst = takeFile(specPath, panelId, stamp3, seed);
  fs19.mkdirSync(path17.dirname(dst), { recursive: true });
  fs19.copyFileSync(currentFile, dst);
  pruneTakes(specPath, panelId);
}
var MAX_TAKES;
var init_archive = __esm({
  "packages/core/src/comic/archive.ts"() {
    "use strict";
    init_paths();
    MAX_TAKES = 5;
  }
});

// packages/core/src/comic/runner.ts
import fs20 from "node:fs";
import path18 from "node:path";
function randomSeed() {
  return Math.floor(Math.random() * 2 ** 48);
}
function persistSeeds(specPath, spec, seeds) {
  const next = structuredClone(spec);
  for (const panel of next.panels) {
    const s = seeds.get(panel.id);
    if (s !== void 0) panel.seed = s;
  }
  delete next.seed;
  fs20.writeFileSync(specPath, `${JSON.stringify(next, null, 1)}
`, "utf8");
}
function recordSeedFixes(specPath, seeds, reason) {
  const fixes = loadFixes(specPath);
  for (const [panelId, seed] of seeds) {
    fixes[panelId] = { ...fixes[panelId] ?? {}, seed };
  }
  saveFixes(
    specPath,
    fixes,
    `\u7531\u754C\u9762\u7684\u300C\u6362\u65B0\u79CD\u5B50 / \u5355\u683C\u91CD\u8DD1\u300D\u81EA\u52A8\u8BB0\u5F55\uFF08${reason}\uFF09\u3002gen \u65F6\u8BFB\u8FD9\u91CC\u8986\u76D6 comic.json \u7684 seed / scene\uFF1B\u539F\u811A\u672C\u4FDD\u6301\u4E0D\u52A8\uFF0C\u65B9\u4FBF\u56DE\u9000\u3002`
  );
}
function dumpPrompt(specPath, panelId, positive, negative, seed) {
  const body = `seed=${seed}

[POSITIVE]
${positive}

[NEGATIVE]
${negative}
`;
  fs20.writeFileSync(promptDumpFile(specPath, panelId), body, "utf8");
}
function explainPanelError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  const cause = err instanceof Error && err.cause instanceof Error ? err.cause.message : "";
  const blob = `${raw} ${cause}`;
  if (/fetch failed|ECONNREFUSED|socket hang up|other side closed|terminated/i.test(blob)) {
    return "\u8FDE\u4E0D\u4E0A ComfyUI\uFF08127.0.0.1:8188\uFF09\u2014\u2014 \u5B83\u53EF\u80FD\u4E2D\u9014\u9000\u51FA\u4E86\u3002\u53BB\u300C\u670D\u52A1\u76D1\u542C\u300D\u770B\u4E00\u773C\u518D\u91CD\u8DD1\u8FD9\u4E00\u683C\u3002";
  }
  if (/超时|timeout/i.test(raw)) {
    return `${raw}\uFF08ComfyUI \u8FD8\u5728\u8DD1\u4F46\u592A\u4E45\u6CA1\u56DE\u3002\u53EF\u4EE5\u5148\u770B\u5B83\u7684\u63A7\u5236\u53F0\uFF0C\u6216\u91CD\u8DD1\u8FD9\u4E00\u683C\uFF09`;
  }
  return raw;
}
async function runComic(options) {
  const started = Date.now();
  const { spec, specPath } = loadSpec(options.project);
  const lib = options.lib ?? loadPromptLib();
  if (spec.modelVersion) {
    if (!hasModelManifest(spec.modelVersion)) {
      throw new Error(`\u9879\u76EE\u9489\u7684\u6A21\u578B\u7248\u672C ${spec.modelVersion} \u4E0D\u5B58\u5728`);
    }
    if (spec.modelVersion !== lib.model.version) applyModelManifest(lib, spec.modelVersion);
  }
  const fixes = loadFixes(specPath);
  const dir = panelsDir(specPath);
  fs20.mkdirSync(dir, { recursive: true });
  const only = options.only?.length ? new Set(options.only) : null;
  const total = spec.panels.filter((p) => !only || only.has(p.id)).length;
  const results = [];
  const droppedLoras = /* @__PURE__ */ new Map();
  let index = 0;
  if (!options.dryRun && !await comfyAlive()) {
    await ensureService("comfyui");
  }
  let effective = spec;
  if (options.reshuffleSeed && !options.dryRun) {
    const seeds = /* @__PURE__ */ new Map();
    for (const panel of spec.panels) {
      if (only && !only.has(panel.id)) continue;
      seeds.set(panel.id, randomSeed());
    }
    persistSeeds(specPath, spec, seeds);
    recordSeedFixes(specPath, seeds, only ? `\u53EA\u91CD\u8DD1 ${[...only].join(", ")}` : "\u5168\u90E8\u91CD\u8DD1");
    effective = { ...spec, seed: void 0, panels: spec.panels.map((p) => ({ ...p, seed: seeds.get(p.id) ?? p.seed })) };
  }
  let loraNames = null;
  for (const panel of effective.panels) {
    if (only && !only.has(panel.id)) continue;
    index += 1;
    const dest = panelFile(specPath, panel.id);
    const compiled = compilePrompt(lib, effective, panel, fixes[panel.id], randomSeed);
    for (const item of compiled.dropped ?? []) droppedLoras.set(item.name, item.reason);
    const seed = compiled.seed;
    const emit = (event) => options.onProgress?.({ kind: "panel", panelId: panel.id, index, total, ...event });
    if (options.dryRun) {
      emit({ phase: "start", seed, message: `[dry-run] ${panel.id}` });
      results.push({
        panel: panel.id,
        seed,
        positive: compiled.positive,
        negative: compiled.negative
      });
      continue;
    }
    if (fs20.existsSync(dest) && !options.force) {
      emit({ phase: "skipped", dest, seed });
      results.push({ panel: panel.id, seed, file: dest, skipped: true });
      continue;
    }
    if (options.signal?.aborted) throw new Error("\u5DF2\u53D6\u6D88");
    const dropNote = compiled.dropped?.length ? `\uFF1B\u5254\u9664 LoRA ${compiled.dropped.map((item) => `${item.name}\uFF08${item.reason}\uFF09`).join("\u3001")}` : "";
    emit({ phase: "start", seed, message: `${stamp()} [${panel.id}] ${panel.title ?? ""}${dropNote}` });
    try {
      const gen = resolveGeneration(lib, effective, panel);
      if (compiled.loras?.length && !loraNames) {
        try {
          loraNames = await comfyLoraNames({ baseUrl: options.baseUrl, signal: options.signal });
        } catch {
          loraNames = [];
        }
      }
      if (compiled.loras?.length && loraNames) {
        const loadable = loraNames;
        const missing = compiled.loras.map((l) => l.name).filter((n) => !loadable.includes(n));
        if (missing.length) {
          throw new Error(
            `\u8FD9\u4E9B LoRA \u4E0D\u5728 ComfyUI \u7684\u53EF\u52A0\u8F7D\u6E05\u5355\u91CC\uFF1A${missing.join("\u3001")}\u3002\u6587\u4EF6\u8981\u653E\u5728 models/comfyui/loras/\uFF08\u7531 extra_model_paths.yaml \u51B3\u5B9A\uFF09\uFF0C\u4E14\u6587\u4EF6\u540D\u8981\u9010\u5B57\u4E00\u81F4\u3002\u5F53\u524D\u53EF\u52A0\u8F7D\uFF1A${loadable.length ? loadable.join("\u3001") : "\uFF08\u4E00\u6761\u90FD\u6CA1\u6709\uFF09"}`
          );
        }
      }
      const graphOpts = {
        mode: gen.mode,
        denoise: gen.denoise,
        // 解析好的 LoRA（含逐格强度缩放与触发词）—— 不传就会退回库级配置，
        // 于是逐格缩放静默失效
        loras: compiled.loras
      };
      if (gen.mode === "img2img" || gen.mode === "inpaint" || gen.mode === "edit") {
        const refVal = gen.referencePanel;
        let refPath;
        if (refVal?.startsWith("ref:")) {
          const id = refVal.slice(4);
          const reg = (effective.references ?? []).find((x) => x.id === id);
          if (!reg) {
            throw new Error(
              `\u627E\u4E0D\u5230\u8BBE\u5B9A\u56FE "${id}"\u3002\u5DF2\u767B\u8BB0\u7684\uFF1A${(effective.references ?? []).map((x) => x.id).join("\u3001") || "\uFF08\u65E0\uFF09"}`
            );
          }
          refPath = path18.join(specDir(specPath), reg.file);
        } else {
          refPath = refVal ? panelFile(specPath, refVal) : dest;
        }
        if (!fs20.existsSync(refPath)) {
          throw new Error(
            refVal ? `\u53C2\u8003 ${refVal} \u8FD8\u6CA1\u6709\u56FE\uFF0C\u5148\u628A\u5B83\u51FA\u4E86\u6216\u6362\u4E00\u5F20\u8BBE\u5B9A\u56FE` : `${panel.id} \u8FD8\u6CA1\u6709\u56FE\uFF0Cimg2img \u9700\u8981\u4E00\u5F20\u53C2\u8003\u56FE\uFF08\u53EF\u6307\u5B9A reference_panel \u6216\u5148\u4E0A\u4F20\u8BBE\u5B9A\u56FE\uFF09`
          );
        }
        graphOpts.inputImage = await comfyUploadImage(refPath, {
          baseUrl: options.baseUrl,
          signal: options.signal
        });
      }
      if (gen.mode === "inpaint") {
        const maskRel = panel.mask?.trim();
        if (!maskRel) {
          throw new Error(`${panel.id} \u9009\u4E86\u5C40\u90E8\u91CD\u753B\uFF0C\u4F46\u6CA1\u6709\u906E\u7F69\uFF08comic.json \u91CC panel.mask \u4E3A\u7A7A\uFF09`);
        }
        const maskPath = path18.isAbsolute(maskRel) ? maskRel : path18.join(specDir(specPath), maskRel);
        if (!fs20.existsSync(maskPath)) {
          throw new Error(`${panel.id} \u7684\u906E\u7F69\u4E0D\u5B58\u5728\uFF1A${maskRel}`);
        }
        graphOpts.maskImage = await comfyUploadImage(maskPath, {
          baseUrl: options.baseUrl,
          signal: options.signal
        });
      }
      const promptId = await comfySubmit(
        lib,
        compiled.positive,
        compiled.negative,
        Number(seed),
        { baseUrl: options.baseUrl, signal: options.signal },
        graphOpts
      );
      emit({ phase: "submitted", seed, message: promptId });
      const { files, seconds } = await comfyWait(promptId, {
        baseUrl: options.baseUrl,
        signal: options.signal,
        pollMs: options.pollMs,
        timeoutMs: options.timeoutMs
      });
      const tmp = `${dest}.new`;
      await comfyDownload(files[0], tmp, { baseUrl: options.baseUrl, signal: options.signal });
      let archived = false;
      if (fs20.existsSync(dest)) {
        if (sameBytes(dest, tmp)) {
          fs20.rmSync(tmp, { force: true });
        } else {
          try {
            archiveCurrent(specPath, panel.id, dest);
            archived = true;
          } catch {
          }
          fs20.renameSync(tmp, dest);
        }
      } else {
        fs20.renameSync(tmp, dest);
      }
      dumpPrompt(specPath, panel.id, compiled.positive, compiled.negative, seed);
      emit({ phase: "done", seed, dest, archived, seconds: Math.round(seconds * 10) / 10 });
      results.push({ panel: panel.id, seed, file: dest, archived, seconds: Math.round(seconds * 10) / 10 });
    } catch (err) {
      if (options.signal?.aborted || err instanceof ComfyExecutionUnknown) throw err;
      emit({ phase: "failed", seed, error: explainPanelError(err) });
      results.push({ panel: panel.id, seed, error: explainPanelError(err) });
    }
  }
  const summary = {
    spec: specPath,
    project: options.project,
    results,
    generated: results.filter((r) => !r.skipped && !r.error && !options.dryRun).length,
    failed: results.filter((r) => r.error).length,
    seconds: Math.round((Date.now() - started) / 100) / 10,
    ...droppedLoras.size ? { droppedLoras: [...droppedLoras].map(([name2, reason]) => ({ name: name2, reason })) } : {}
  };
  if (!options.dryRun) {
    fs20.writeFileSync(
      path18.join(dir, "run_log.json"),
      JSON.stringify(summary, null, 1),
      "utf8"
    );
  }
  return summary;
}
function readRunLog(specPath) {
  const file2 = path18.join(panelsDir(specPath), "run_log.json");
  if (!fs20.existsSync(file2)) return null;
  try {
    return JSON.parse(fs20.readFileSync(file2, "utf8"));
  } catch {
    return null;
  }
}
function missingPanels(specPath, panelIds) {
  return panelIds.filter((id) => !fs20.existsSync(panelFile(specPath, id)));
}
var init_runner = __esm({
  "packages/core/src/comic/runner.ts"() {
    "use strict";
    init_compile();
    init_models();
    init_comfy();
    init_paths();
    init_services();
    init_comfy_cancellation();
    init_archive();
    init_spec();
    init_archive();
  }
});

// packages/core/src/comic/views.ts
import fs21 from "node:fs";
import path19 from "node:path";
function runsRoot(project) {
  return path19.join(comicProjectDir(project), "runs");
}
function assertRunId(run5) {
  if (!SAFE_RUN_ID.test(run5)) throw new SpecError2(`\u975E\u6CD5\u7684\u7EC4\u540D: ${run5}`);
  return run5;
}
function resolveView(project, run5) {
  const base3 = comicProjectDir(project);
  if (!fs21.existsSync(path19.join(base3, "comic.json"))) {
    throw new SpecError2(`\u627E\u4E0D\u5230\u6F2B\u753B\u9879\u76EE: ${project}`);
  }
  if (!run5) {
    return {
      project,
      run: null,
      label: project,
      dir: base3,
      specPath: path19.join(base3, "comic.json"),
      layoutPath: path19.join(base3, "layout.json")
    };
  }
  const id = assertRunId(run5);
  const dir = path19.join(runsRoot(project), id);
  const specPath = path19.join(dir, "comic.json");
  if (!fs21.existsSync(specPath)) {
    throw new SpecError2(`\u627E\u4E0D\u5230\u7EC4: ${project} / ${id}`);
  }
  return {
    project,
    run: id,
    label: id,
    dir,
    specPath,
    layoutPath: path19.join(dir, "layout.json")
  };
}
function countSpecDir(dir, spec, id) {
  const panelsDir2 = path19.join(dir, "panels");
  const pagesDir2 = path19.join(dir, "pages");
  const exportsDir = path19.join(dir, "exports");
  const specFile = path19.join(dir, "comic.json");
  const generatedIds = fs21.existsSync(panelsDir2) ? (spec.panels ?? []).filter((p) => fs21.existsSync(path19.join(panelsDir2, `${p.id}.png`))).map((p) => p.id) : [];
  const composed = fs21.existsSync(pagesDir2) ? fs21.readdirSync(pagesDir2).filter((n) => /^page_\d+\.png$/.test(n)).length : 0;
  const exported = fs21.existsSync(exportsDir) ? fs21.readdirSync(exportsDir).filter((n) => n.endsWith(".zip")).length : 0;
  const stat = fs21.existsSync(specFile) ? fs21.statSync(specFile) : null;
  return {
    id,
    title: spec.title ?? id,
    loraPreset: spec.loraPreset,
    loraCount: spec.loras?.length ?? 0,
    styleTag: spec.style_tag,
    characterTag: spec.character_tag,
    panelCount: spec.panels?.length ?? 0,
    pageCount: spec.pages?.length ?? 0,
    generated: generatedIds.length,
    generatedIds,
    composed,
    exports: exported,
    createdAt: stat ? stat.birthtime.toISOString() : (/* @__PURE__ */ new Date(0)).toISOString(),
    updatedAt: stat ? stat.mtime.toISOString() : (/* @__PURE__ */ new Date(0)).toISOString()
  };
}
function listRuns(project) {
  const root = runsRoot(project);
  if (!fs21.existsSync(root)) return [];
  const out = [];
  for (const entry of fs21.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path19.join(root, entry.name);
    const specFile = path19.join(dir, "comic.json");
    if (!fs21.existsSync(specFile)) continue;
    try {
      const spec = JSON.parse(fs21.readFileSync(specFile, "utf8"));
      out.push(countSpecDir(dir, spec, entry.name));
    } catch {
    }
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function safeSlug(text) {
  return text.replace(/[^A-Za-z0-9_\u4e00-\u9fa5-]/g, "-");
}
function stamp2() {
  const d = /* @__PURE__ */ new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
function createRuns(input) {
  const presets = (input.presetIds ?? []).map((id) => {
    const p = listLoraPresets().find((p2) => p2.id === id);
    if (!p) throw new SpecError2("\u7EC4\u5408\u4E0D\u5B58\u5728");
    return p;
  });
  const styles = presets.length ? presets.map((p) => p.name) : input.copyCurrent ? ["\u5F53\u524D\u914D\u7F6E"] : input.styles.filter(Boolean);
  if (!styles.length) throw new SpecError2("\u81F3\u5C11\u8981\u9009\u4E00\u79CD\u98CE\u683C");
  if (styles.length > 12) throw new SpecError2("\u4E00\u6B21\u6700\u591A\u5EFA 12 \u7EC4");
  const base3 = resolveView(input.project, input.sourceRun);
  const baseSpec = loadSpec(base3.specPath).spec;
  const baseLayout = loadLayout(base3.specPath);
  const createdIds = [];
  const now2 = stamp2();
  for (const preset of presets) {
    const issues = presetIssues(preset, baseSpec.modelVersion);
    if (issues.length) throw new SpecError2(preset.name + "\uFF1A" + issues.join("\uFF1B"));
  }
  for (const [index, style] of styles.entries()) {
    let id = `${safeSlug(style)}-${now2}`;
    let n = 2;
    while (fs21.existsSync(path19.join(runsRoot(input.project), id))) {
      id = `${safeSlug(style)}-${now2}-${n}`;
      n += 1;
    }
    const dir = path19.join(runsRoot(input.project), id);
    fs21.mkdirSync(path19.join(dir, "panels"), { recursive: true });
    fs21.mkdirSync(path19.join(dir, "pages"), { recursive: true });
    fs21.mkdirSync(path19.join(dir, "exports"), { recursive: true });
    const spec = structuredClone(baseSpec);
    if (presets[index]) {
      const p = presets[index];
      spec.loras = structuredClone(p.loras);
      spec.loraPreset = { id: p.id, name: p.name, revision: p.revision };
    } else if (!input.copyCurrent) spec.style_tag = style;
    if (input.titlePrefix) spec.title = `${input.titlePrefix} \xB7 ${style}`;
    else spec.title = `${baseSpec.title ?? input.project} \xB7 ${style}`;
    for (const panel of spec.panels) {
      if (input.copyScenes === false) {
        panel.scene = `\uFF08${panel.id}\uFF1A\u628A\u8FD9\u91CC\u6362\u6210\u8FD9\u4E00\u7EC4\u7684\u753B\u9762\u63CF\u8FF0\uFF09`;
        panel.unfilled = true;
      }
      if (!input.copyScenes && panel.dialogue) delete panel.dialogue;
      if (input.reshuffleSeed) {
        panel.seed = Math.floor(Math.random() * 2 ** 48);
      }
    }
    if (input.reshuffleSeed) delete spec.seed;
    fs21.writeFileSync(path19.join(dir, "comic.json"), `${JSON.stringify(spec, null, 1)}
`, "utf8");
    const layout = structuredClone(baseLayout);
    fs21.writeFileSync(path19.join(dir, "layout.json"), `${JSON.stringify(layout, null, 1)}
`, "utf8");
    createdIds.push(id);
  }
  const all = listRuns(input.project);
  return all.filter((r) => createdIds.includes(r.id));
}
function deleteRun(project, run5) {
  const id = assertRunId(run5);
  const dir = path19.join(runsRoot(project), id);
  if (!fs21.existsSync(dir)) throw new SpecError2(`\u627E\u4E0D\u5230\u7EC4: ${id}`);
  fs21.rmSync(dir, { recursive: true, force: true });
}
var SAFE_RUN_ID;
var init_views = __esm({
  "packages/core/src/comic/views.ts"() {
    "use strict";
    init_lora_presets();
    init_paths();
    init_spec();
    SAFE_RUN_ID = /^[A-Za-z0-9_\u4e00-\u9fa5-]{1,80}$/;
  }
});

// packages/core/src/comic/python.ts
import { spawnSync } from "node:child_process";
function hasPillow(exe2) {
  const probe = spawnSync(exe2, ["-c", "import PIL, PIL.Image"], {
    encoding: "utf8",
    timeout: 3e4,
    windowsHide: true
  });
  return probe.status === 0;
}
function resolvePython(force = false) {
  if (cached4 && !force) return cached4;
  const tried = [];
  for (const exe2 of pythonCandidates()) {
    tried.push(exe2);
    if (hasPillow(exe2)) {
      cached4 = exe2;
      return exe2;
    }
  }
  throw new PythonError(
    `\u627E\u4E0D\u5230\u5E26 Pillow \u7684 Python\u3002\u8BD5\u8FC7\uFF1A${tried.join(", ")}\u3002
\u62FC\u9875/\u8054\u7EDC\u8868\u9700\u8981 Pillow\uFF1B\u53EF\u7528 scripts/comic/comic.py \u6240\u5728\u7684\u89E3\u91CA\u5668\uFF0C\u6216\u5148 pip install Pillow\u3002`
  );
}
function pythonStatus() {
  return pythonCandidates().map((exe2) => ({ exe: exe2, ok: hasPillow(exe2) }));
}
var PythonError, cached4;
var init_python = __esm({
  "packages/core/src/comic/python.ts"() {
    "use strict";
    init_paths();
    PythonError = class extends Error {
    };
    cached4 = null;
  }
});

// packages/core/src/comic/render.ts
import { spawnSync as spawnSync2, execFile as execFile2 } from "node:child_process";
import fs22 from "node:fs";
import os2 from "node:os";
import path20 from "node:path";
import { promisify } from "node:util";
function runRenderer(args, cwd) {
  const python = resolvePython();
  const script = COMIC_PATHS.renderer;
  if (!fs22.existsSync(script)) throw new RenderError(`\u627E\u4E0D\u5230\u6E32\u67D3\u5668: ${script}`);
  const res = spawnSync2(python, [script, ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    windowsHide: true,
    env: {
      ...process.env,
      // Windows 上子进程默认用 ANSI 代码页输出，中文会变乱码。
      // 显式钉住 UTF-8，Node 侧才拿得到正确的中文日志。
      PYTHONIOENCODING: "utf-8",
      PYTHONUTF8: "1"
    }
  });
  if (res.error) throw new RenderError(`\u8C03\u7528\u6E32\u67D3\u5668\u5931\u8D25: ${res.error.message}`);
  return { status: res.status, stdout: res.stdout ?? "", stderr: res.stderr ?? "" };
}
function collectPages(specPath) {
  const dir = pagesDir(specPath);
  if (!fs22.existsSync(dir)) return [];
  return fs22.readdirSync(dir).filter((name2) => /^page_\d+\.png$/.test(name2)).sort().map((name2) => path20.join(dir, name2));
}
function viewOf(project, run5) {
  if (project.endsWith(".json")) {
    const specPath = path20.resolve(project);
    return { specPath, dir: specDir(specPath) };
  }
  const view2 = resolveView(project, run5);
  return { specPath: view2.specPath, dir: view2.dir };
}
function composePages(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const args = [
    "page",
    specPath,
    "--layout",
    options.layout ?? path20.join(dir, "layout.json"),
    "--fonts",
    JSON.stringify(firstExistingFont())
  ];
  if (options.out) args.push("--out", options.out);
  const { status, stdout, stderr } = runRenderer(args, dir);
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`\u62FC\u9875\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${status}\uFF09: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { ok: true, lines, pages: collectPages(specPath), stderr };
}
function contactSheet(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const { status, stdout, stderr } = runRenderer(
    ["contact", specPath, "--fonts", JSON.stringify(firstExistingFont())],
    dir
  );
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`\u51FA\u8054\u7EDC\u8868\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${status}\uFF09: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { ok: true, file: path20.join(dir, "contact_sheet.png"), lines };
}
function fitDialogue(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const args = [
    "fit-dialogue",
    specPath,
    "--layout",
    path20.join(dir, "layout.json"),
    "--fonts",
    JSON.stringify(firstExistingFont())
  ];
  if (options.apply) args.push("--apply");
  const { status, stdout, stderr } = runRenderer(args, dir);
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`\u6491\u5F00\u5BF9\u767D\u6846\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${status}\uFF09: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { lines };
}
function pagesStale(project, run5) {
  const { specPath, dir } = viewOf(project, run5);
  const mtimes = (target, keep) => {
    if (!fs22.existsSync(target)) return [];
    return fs22.readdirSync(target, { withFileTypes: true }).filter((e) => e.isFile() && keep(e.name)).map((e) => fs22.statSync(path20.join(target, e.name)).mtimeMs);
  };
  const pageTimes = mtimes(path20.join(dir, "pages"), (n) => /^page_\d+\.png$/.test(n));
  const panelTimes = mtimes(path20.join(dir, "panels"), (n) => n.endsWith(".png"));
  const specStat = fs22.existsSync(specPath) ? fs22.statSync(specPath) : null;
  const pagesAt = pageTimes.length ? Math.min(...pageTimes) : null;
  const panelsAt = panelTimes.length ? Math.max(...panelTimes) : null;
  const specAt = specStat ? specStat.mtimeMs : null;
  if (pagesAt === null) return { stale: false, reason: null, pagesAt, panelsAt, specAt };
  if (panelsAt !== null && panelsAt > pagesAt + 1e3) {
    return { stale: true, reason: "\u6709\u5206\u683C\u56FE\u6BD4\u91CD\u62FC\u4E4B\u540E\u66F4\u65B0\u8FC7", pagesAt, panelsAt, specAt };
  }
  if (specAt !== null && specAt > pagesAt + 1e3) {
    return { stale: true, reason: "comic.json \u6BD4\u91CD\u62FC\u4E4B\u540E\u6539\u8FC7\uFF08\u5BF9\u767D\u6846/\u6807\u9898/\u5206\u9875\uFF09", pagesAt, panelsAt, specAt };
  }
  return { stale: false, reason: null, pagesAt, panelsAt, specAt };
}
async function previewPanel(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const tmp = path20.join(os2.tmpdir(), `comic-preview-${process.pid}-${Date.now()}.json`);
  fs22.writeFileSync(tmp, JSON.stringify(options.dialogue ?? []), "utf8");
  try {
    const { stdout } = await execFileAsync(
      resolvePython(),
      [
        COMIC_PATHS.renderer,
        "preview",
        specPath,
        "--layout",
        path20.join(dir, "layout.json"),
        "--panel",
        options.panelId,
        "--dialogue",
        tmp,
        "--fonts",
        JSON.stringify(firstExistingFont())
      ],
      {
        cwd: dir,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" }
      }
    );
    const line = stdout.split(/\r?\n/).filter(Boolean).pop() ?? "";
    const parsed = JSON.parse(line);
    return {
      width: parsed.size[0],
      height: parsed.size[1],
      shots: (parsed.shots ?? []).map((s) => ({
        index: s.index,
        at: s.at,
        size: s.size,
        need_h: s.need_h,
        box_h: s.box_h,
        clipped: s.clipped,
        tail: s.tail ?? null,
        url: `data:image/png;base64,${s.png}`
      }))
    };
  } finally {
    fs22.rmSync(tmp, { force: true });
  }
}
function exportZip(options) {
  const { specPath, dir } = viewOf(options.project, options.run);
  const name2 = path20.basename(dir);
  let recomposed = false;
  let lines = [];
  const stale = pagesStale(options.project, options.run);
  if (stale.stale) {
    const composed = composePages({ project: specPath });
    recomposed = true;
    lines = composed.lines;
  }
  const d = /* @__PURE__ */ new Date();
  const p = (n) => String(n).padStart(2, "0");
  const downloadName = `${name2}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.zip`;
  const dest = path20.join(dir, "exports", downloadName);
  const args = ["export", specPath, "--out", dest];
  if (options.includePanels) args.push("--include-panels");
  if (options.includeSpec) args.push("--include-spec");
  const { status, stdout, stderr } = runRenderer(args, dir);
  const outLines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`\u5BFC\u51FA\u5931\u8D25\uFF08\u9000\u51FA\u7801 ${status}\uFF09: ${stderr.trim() || outLines.join(" / ")}`);
  }
  if (!fs22.existsSync(dest)) throw new RenderError("\u5BFC\u51FA\u7ED3\u675F\u4F46\u6CA1\u627E\u5230 zip");
  return {
    file: dest,
    downloadName,
    pages: fs22.readdirSync(path20.join(dir, "pages")).filter((f) => /^page_\d+\.png$/.test(f)).length,
    bytes: fs22.statSync(dest).size,
    lines: [...lines, ...outLines],
    recomposed
  };
}
var execFileAsync, RenderError;
var init_render = __esm({
  "packages/core/src/comic/render.ts"() {
    "use strict";
    init_paths();
    init_views();
    init_python();
    execFileAsync = promisify(execFile2);
    RenderError = class extends Error {
    };
  }
});

// packages/core/src/comic/takes.ts
import fs23 from "node:fs";
import path21 from "node:path";
function parseStamp(stamp3) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(\d{3})$/.exec(stamp3);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, ms] = m;
  const dt = /* @__PURE__ */ new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}.${ms}Z`);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}
function seedFromName(file2) {
  const m = /-seed(.+)\.png$/i.exec(file2);
  return m ? m[1] : null;
}
function listTakes(specPath, panelId) {
  const dir = takeDir(specPath, panelId);
  if (!fs23.existsSync(dir)) return [];
  return fs23.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".png")).sort().reverse().map((f) => {
    const full = path21.join(dir, f);
    let bytes = 0;
    try {
      bytes = fs23.statSync(full).size;
    } catch {
    }
    const stamp3 = f.split("-")[0];
    return { id: f, seed: seedFromName(f), at: parseStamp(stamp3), bytes };
  });
}
function assertTakeId(takeId) {
  if (!/^[0-9A-Za-z]+-[\w.-]+-seed[\w.-]+\.png$/.test(takeId)) {
    throw new Error(`\u4E0D\u662F\u5408\u6CD5\u7684\u5386\u53F2\u7248\u672C\u540D: ${takeId}`);
  }
  return takeId;
}
function promoteTake(specPath, panelId, takeId) {
  const src = path21.join(takeDir(specPath, panelId), assertTakeId(takeId));
  if (!fs23.existsSync(src)) throw new Error(`\u627E\u4E0D\u5230\u8FD9\u4E00\u7248: ${takeId}`);
  const dst = panelFile(specPath, panelId);
  try {
    archiveCurrent(specPath, panelId, dst);
  } catch {
  }
  fs23.copyFileSync(src, dst);
  return dst;
}
function removeTake(specPath, panelId, takeId) {
  const file2 = path21.join(takeDir(specPath, panelId), assertTakeId(takeId));
  if (fs23.existsSync(file2)) fs23.unlinkSync(file2);
}
var init_takes = __esm({
  "packages/core/src/comic/takes.ts"() {
    "use strict";
    init_archive();
    init_paths();
  }
});

// packages/core/src/comic/project.ts
import fs24 from "node:fs";
import path22 from "node:path";
function assertSafeName(name2, what = "\u540D\u79F0") {
  if (!SAFE_NAME.test(name2)) {
    throw new SpecError2(`${what} \u53EA\u80FD\u7528\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u3001\u8FDE\u5B57\u7B26\u3001\u4E2D\u6587\uFF0C\u4E14\u4E0D\u8D85\u8FC7 64 \u5B57\uFF1A${name2}`);
  }
  return name2;
}
function assertProjectDir(name2) {
  const dir = comicProjectDir(assertSafeName(name2, "\u9879\u76EE\u540D"));
  if (!fs24.existsSync(path22.join(dir, "comic.json"))) {
    throw new SpecError2(`\u627E\u4E0D\u5230\u6F2B\u753B\u9879\u76EE: ${name2}`);
  }
  return dir;
}
function listProjects() {
  const root = COMIC_PATHS.projects;
  if (!fs24.existsSync(root)) return [];
  const out = [];
  for (const entry of fs24.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const specFile = path22.join(root, entry.name, "comic.json");
    if (!fs24.existsSync(specFile)) continue;
    try {
      const spec = JSON.parse(fs24.readFileSync(specFile, "utf8"));
      const pdir = path22.join(root, entry.name, "panels");
      const pagedir = path22.join(root, entry.name, "pages");
      const generated = fs24.existsSync(pdir) ? spec.panels.filter((p) => fs24.existsSync(path22.join(pdir, `${p.id}.png`))).length : 0;
      const composed = fs24.existsSync(pagedir) ? fs24.readdirSync(pagedir).filter((n) => /^page_\d+\.png$/.test(n)).length : 0;
      out.push({
        name: entry.name,
        title: spec.title ?? entry.name,
        characterTag: spec.character_tag,
        styleTag: spec.style_tag,
        panelCount: spec.panels?.length ?? 0,
        pageCount: spec.pages?.length ?? 0,
        generated,
        composed,
        updatedAt: fs24.statSync(specFile).mtime.toISOString()
      });
    } catch {
    }
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
function createProject(input) {
  const name2 = assertSafeName(input.name, "\u9879\u76EE\u540D");
  const dir = comicProjectDir(name2);
  if (fs24.existsSync(path22.join(dir, "comic.json"))) {
    throw new SpecError2(`\u9879\u76EE\u5DF2\u5B58\u5728: ${name2}`);
  }
  const panelCount2 = Math.max(1, Math.min(64, Math.floor(input.panelCount)));
  const seed = input.seed ?? 20260214;
  const panels = [];
  for (let i = 0; i < panelCount2; i++) {
    const id = `p${String(i + 1).padStart(2, "0")}`;
    const given = input.scenes?.[i]?.trim();
    panels.push({
      id,
      title: `\u7B2C${i + 1}\u683C`,
      scene: given || `\uFF08\u7B2C${i + 1}\u683C\uFF1A\u628A\u8FD9\u91CC\u6362\u6210\u82F1\u6587\u753B\u9762\u63CF\u8FF0\uFF0C\u4E00\u683C\u91CC\u53EA\u653E\u4E00\u4E2A\u955C\u5934\uFF09`,
      unfilled: !given
    });
  }
  const pages = [];
  for (let i = 0; i < panels.length; i += 2) {
    pages.push({
      page: pages.length + 1,
      caption: `\u7B2C${pages.length + 1}\u9875`,
      panels: panels.slice(i, i + 2).map((p) => p.id)
    });
  }
  const modelVersion = currentDefaultModelVersion();
  if (!modelVersion) throw new SpecError2("\u63D0\u793A\u8BCD\u5E93\u6CA1\u6709\u9ED8\u8BA4\u6A21\u578B\u7248\u672C\uFF0C\u4E0D\u80FD\u65B0\u5EFA\u9879\u76EE");
  const spec = {
    title: input.title?.trim() || name2,
    character_tag: input.characterTag,
    style_tag: input.styleTag,
    negative_tag: input.negativeTag,
    modelVersion,
    seed,
    panels,
    pages
  };
  fs24.mkdirSync(panelsDir(path22.join(dir, "comic.json")), { recursive: true });
  fs24.mkdirSync(pagesDir(path22.join(dir, "comic.json")), { recursive: true });
  writeSpecFile(path22.join(dir, "comic.json"), spec);
  writeLayoutFile(path22.join(dir, "layout.json"), DEFAULT_LAYOUT);
  const found = listProjects().find((p) => p.name === name2);
  if (!found) throw new SpecError2("\u9879\u76EE\u5DF2\u5199\u5165\u4F46\u8BFB\u4E0D\u56DE\u6765");
  return found;
}
function writeJson(file2, value) {
  fs24.mkdirSync(path22.dirname(file2), { recursive: true });
  fs24.writeFileSync(file2, `${JSON.stringify(value, null, 1)}
`, "utf8");
}
function writeSpecFile(file2, spec) {
  writeJson(file2, spec);
}
function writeLayoutFile(file2, layout) {
  writeJson(file2, layout);
}
function saveSpec(dir, spec) {
  writeSpecFile(path22.join(dir, "comic.json"), spec);
}
function writeFixes(dir, fixes) {
  writeJson(path22.join(dir, "fixes.json"), fixes);
}
function deleteProject(name2) {
  const dir = assertProjectDir(name2);
  fs24.rmSync(dir, { recursive: true, force: true });
}
var SAFE_NAME, DEFAULT_LAYOUT;
var init_project = __esm({
  "packages/core/src/comic/project.ts"() {
    "use strict";
    init_paths();
    init_models();
    init_spec();
    SAFE_NAME = /^[A-Za-z0-9_\u4e00-\u9fa5-]{1,64}$/;
    DEFAULT_LAYOUT = {
      panel_size: [600, 780],
      gap: 16,
      margin: 28,
      background: [252, 250, 246],
      line_gap: 8,
      caption_size: 30,
      caption_band: 52,
      font_sizes: { speech: 31, thought: 29, narration: 28 }
    };
  }
});

// packages/core/src/comic/animate-interp.ts
import fs25 from "node:fs";
import path23 from "node:path";
import { spawn as spawn2 } from "node:child_process";
function run(command, args) {
  return new Promise((resolve3, reject2) => {
    const child = spawn2(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve3(err);
      else reject2(new Error(`${path23.basename(command)} \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}
${err.slice(-2e3)}`));
    });
  });
}
function filterOf(mode, fps) {
  if (mode === "blend") return `minterpolate=fps=${fps}:mi_mode=blend`;
  return `minterpolate=fps=${fps}:mi_mode=mci:mc_mode=aobmc:vsbmc=1`;
}
async function interpVideo(src, dest, mode, fps, log2) {
  if (mode === "none") {
    if (path23.resolve(src) !== path23.resolve(dest)) fs25.copyFileSync(src, dest);
    return { ok: true, path: dest, message: "\u672A\u542F\u7528\u8865\u5E27" };
  }
  const target = Math.max(24, Math.round(fps));
  fs25.mkdirSync(path23.dirname(dest), { recursive: true });
  const tmp = path23.join(path23.dirname(dest), `interp-${Date.now()}.mp4`);
  log2(`\u8865\u5E27 ${mode} \u2192 \u76EE\u6807 ${target}fps\uFF0C\u8FD9\u4E00\u6B65\u6BD4\u8F83\u6162\uFF0C\u5148\u7B49\u7740`);
  try {
    await run(ffmpegExe(), [
      "-y",
      "-i",
      src,
      "-vf",
      filterOf(mode, target),
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-preset",
      "medium",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "copy",
      "-movflags",
      "+faststart",
      tmp
    ]);
    if (!fs25.existsSync(tmp) || fs25.statSync(tmp).size === 0) throw new Error("\u8865\u5E27\u4EA7\u7269\u662F\u7A7A\u7684");
    fs25.renameSync(tmp, dest);
    return { ok: true, path: dest, message: `\u5DF2\u8865\u5230 ${target}fps` };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log2(`\u8865\u5E27\u5931\u8D25\uFF0C\u4FDD\u7559\u672A\u8865\u5E27\u7684\u7248\u672C\uFF1A${message}`);
    try {
      if (fs25.existsSync(tmp)) fs25.unlinkSync(tmp);
    } catch {
    }
    if (path23.resolve(src) !== path23.resolve(dest)) fs25.copyFileSync(src, dest);
    return { ok: false, path: dest, message };
  }
}
var DEFAULT_INTERP;
var init_animate_interp = __esm({
  "packages/core/src/comic/animate-interp.ts"() {
    "use strict";
    init_services();
    DEFAULT_INTERP = { mode: "none", fps: 60 };
  }
});

// packages/core/src/comic/bgm.ts
import fs26 from "node:fs";
import path24 from "node:path";
import { spawn as spawn3 } from "node:child_process";
function bgmDirs(projectDir) {
  if (!projectDir) return [];
  return [path24.join(projectDir, "media", "bgm")];
}
function bgmDir(projectDir) {
  return bgmDirs(projectDir)[0] ?? "";
}
function listBgmFiles(projectDir) {
  const seen = /* @__PURE__ */ new Map();
  const dirs = bgmDirs(projectDir);
  for (const [index, dir] of dirs.entries()) {
    if (!fs26.existsSync(dir)) continue;
    const scope = "project";
    for (const name2 of fs26.readdirSync(dir)) {
      if (!AUDIO_EXT.includes(path24.extname(name2).toLowerCase())) continue;
      if (seen.has(name2)) continue;
      seen.set(name2, { name: name2, bytes: fs26.statSync(path24.join(dir, name2)).size, scope });
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}
function finiteOr(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function normalizeBgm(raw) {
  const mode = raw?.mode === "file" ? "file" : "none";
  return {
    mode,
    file: typeof raw?.file === "string" ? raw.file.trim() : "",
    volume: Math.max(0, Math.min(1, finiteOr(raw?.volume, DEFAULT_BGM.volume))),
    loop: raw?.loop === void 0 ? DEFAULT_BGM.loop : Boolean(raw.loop),
    fadeIn: Math.max(0, finiteOr(raw?.fadeIn, DEFAULT_BGM.fadeIn)),
    fadeOut: Math.max(0, finiteOr(raw?.fadeOut, DEFAULT_BGM.fadeOut)),
    duck: raw?.duck === void 0 ? DEFAULT_BGM.duck : Boolean(raw.duck)
  };
}
function resolveBgmFile(config, projectDir) {
  if (config.mode !== "file" || !config.file) return null;
  const base3 = path24.basename(config.file);
  for (const dir of bgmDirs(projectDir)) {
    const full = path24.join(dir, base3);
    if (fs26.existsSync(full)) return full;
  }
  return null;
}
function run2(command, args) {
  return new Promise((resolve3, reject2) => {
    const child = spawn3(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve3(err);
      else reject2(new Error(`${path24.basename(command)} \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}
${err.slice(-1500)}`));
    });
  });
}
function filterGraph(config, duration) {
  const vol = config.volume.toFixed(3);
  const fadeIn = Math.min(config.fadeIn, Math.max(0, duration / 2));
  const fadeOut = Math.min(config.fadeOut, Math.max(0, duration / 2));
  const parts = [`[1:a]volume=${vol}`];
  if (fadeIn > 0) parts.push(`afade=t=in:st=0:d=${fadeIn.toFixed(2)}`);
  if (fadeOut > 0 && duration > fadeOut) {
    parts.push(`afade=t=out:st=${Math.max(0, duration - fadeOut).toFixed(2)}:d=${fadeOut.toFixed(2)}`);
  }
  const music = `${parts.join(",")}[bgm]`;
  if (!config.duck) {
    return `${music};[0:a][bgm]amix=inputs=2:duration=first:normalize=0[aout]`;
  }
  return [
    music,
    `[0:a]asplit=2[voice][sc]`,
    `[bgm][sc]sidechaincompress=threshold=0.12:ratio=1.8:attack=35:release=600[ducked]`,
    `[voice][ducked]amix=inputs=2:duration=first:normalize=0[aout]`
  ].join(";");
}
async function mixBgm(options) {
  const { video, out, config, durationSeconds, log: log2, workDir, projectDir } = options;
  if (config.mode !== "file") return { ok: true, applied: false, message: "\u6CA1\u6709\u80CC\u666F\u97F3\u4E50" };
  const music = resolveBgmFile(config, projectDir);
  if (!music) {
    log2(`\u80CC\u666F\u97F3\u4E50\u627E\u4E0D\u5230\uFF1A${config.file}\uFF08\u627E\u8FC7 ${bgmDirs(projectDir).join(" \u548C ")}\uFF09`);
    return { ok: false, applied: false, message: `\u627E\u4E0D\u5230\u80CC\u666F\u97F3\u4E50 ${config.file}` };
  }
  fs26.mkdirSync(workDir, { recursive: true });
  const tmp = path24.join(workDir, `bgm-${Date.now()}.mp4`);
  const duration = Math.max(0.1, durationSeconds);
  const attempt = async (duck) => {
    const cfg = { ...config, duck };
    const args = ["-y", "-i", video];
    if (config.loop) args.push("-stream_loop", "-1");
    args.push("-i", music, "-filter_complex", filterGraph(cfg, duration), "-map", "0:v:0", "-map", "[aout]");
    args.push("-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", tmp);
    await run2(ffmpegExe(), args);
  };
  log2(`\u6DF7\u5165\u80CC\u666F\u97F3\u4E50\uFF1A${config.file}\uFF08\u97F3\u91CF ${config.volume}\uFF0C\u5FAA\u73AF ${config.loop ? "\u5F00" : "\u5173"}\uFF0Cduck ${config.duck ? "\u5F00" : "\u5173"}\uFF09`);
  try {
    await attempt(config.duck);
    if (!fs26.existsSync(tmp)) throw new Error("\u4EA7\u7269\u6CA1\u751F\u6210");
    fs26.copyFileSync(tmp, out);
    fs26.unlinkSync(tmp);
    return { ok: true, applied: true, message: "\u5DF2\u6DF7\u5165\u80CC\u666F\u97F3\u4E50" };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (config.duck) {
      log2(`\u5E26 duck \u7684\u5408\u8F68\u5931\u8D25\uFF0C\u964D\u7EA7\u6210\u56FA\u5B9A\u97F3\u91CF\uFF1A${message}`);
      try {
        await attempt(false);
        if (fs26.existsSync(tmp)) {
          fs26.copyFileSync(tmp, out);
          fs26.unlinkSync(tmp);
          return { ok: true, applied: true, message: "\u5DF2\u6DF7\u5165\u80CC\u666F\u97F3\u4E50\uFF08duck \u964D\u7EA7\uFF09", fellBack: true };
        }
      } catch (second) {
        const msg2 = second instanceof Error ? second.message : String(second);
        log2(`\u80CC\u666F\u97F3\u4E50\u5408\u8F68\u5931\u8D25\uFF0C\u4FDD\u7559\u539F\u7247\uFF1A${msg2}`);
        return { ok: false, applied: false, message: msg2 };
      }
    }
    log2(`\u80CC\u666F\u97F3\u4E50\u5408\u8F68\u5931\u8D25\uFF0C\u4FDD\u7559\u539F\u7247\uFF1A${message}`);
    try {
      if (fs26.existsSync(tmp)) fs26.unlinkSync(tmp);
    } catch {
    }
    return { ok: false, applied: false, message };
  }
}
var DEFAULT_BGM, AUDIO_EXT;
var init_bgm = __esm({
  "packages/core/src/comic/bgm.ts"() {
    init_services();
    DEFAULT_BGM = {
      mode: "none",
      file: "",
      volume: 0.25,
      loop: true,
      fadeIn: 1,
      fadeOut: 2,
      duck: true
    };
    AUDIO_EXT = [".mp3", ".wav", ".m4a", ".flac", ".ogg", ".aac"];
  }
});

// packages/core/src/comic/animate.ts
import fs27 from "node:fs";
import path25 from "node:path";
function animatePath(projectDir) {
  return path25.join(projectDir, "animate.json");
}
function loadAnimateConfig(project, run5) {
  const view2 = resolveView(project, run5);
  const file2 = animatePath(view2.dir);
  if (!fs27.existsSync(file2)) {
    return {
      ...DEFAULT_ANIMATE,
      panels: {},
      audio: { ...DEFAULT_AUDIO },
      subtitle: { ...DEFAULT_SUBTITLE },
      interp: { ...DEFAULT_INTERP },
      bgm: { ...DEFAULT_BGM },
      motion: DEFAULT_ANIMATE.motion,
      ease: DEFAULT_ANIMATE.ease,
      dof: DEFAULT_ANIMATE.dof,
      handheld: DEFAULT_ANIMATE.handheld
    };
  }
  try {
    const raw = JSON.parse(fs27.readFileSync(file2, "utf8"));
    return normalizeAnimateConfig(raw);
  } catch (err) {
    throw new SpecError2(`animate.json \u4E0D\u662F\u5408\u6CD5 JSON: ${err instanceof Error ? err.message : err}`);
  }
}
function saveAnimateConfig(project, config, run5) {
  const view2 = resolveView(project, run5);
  const prev = loadAnimateConfig(project, run5);
  const merged = { ...prev };
  if (config.seconds !== void 0) merged.seconds = config.seconds;
  if (config.fps !== void 0) merged.fps = config.fps;
  if (config.strength !== void 0) merged.strength = config.strength;
  if (config.zoom !== void 0) merged.zoom = config.zoom;
  if (config.transition !== void 0) merged.transition = config.transition;
  if (config.motion !== void 0) merged.motion = config.motion;
  if (config.ease !== void 0) merged.ease = config.ease;
  if (config.dof !== void 0) merged.dof = config.dof;
  if (config.handheld !== void 0) merged.handheld = config.handheld;
  if (config.panels !== void 0) merged.panels = config.panels;
  if (config.audio !== void 0) {
    merged.audio = { ...prev.audio, ...config.audio };
  }
  if (config.subtitle !== void 0) {
    merged.subtitle = { ...prev.subtitle, ...config.subtitle };
  }
  if (config.interp !== void 0) {
    merged.interp = { ...prev.interp, ...config.interp };
  }
  if (config.bgm !== void 0) {
    merged.bgm = { ...prev.bgm, ...config.bgm };
  }
  const next = normalizeAnimateConfig(merged);
  fs27.writeFileSync(animatePath(view2.dir), `${JSON.stringify(next, null, 2)}
`, "utf8");
  return next;
}
function normalizeAnimateConfig(raw) {
  const panels = {};
  const src = raw?.panels && typeof raw.panels === "object" ? raw.panels : {};
  for (const [id, over] of Object.entries(src)) {
    if (!over || typeof over !== "object") continue;
    const item = {};
    if (over.seconds != null && Number.isFinite(Number(over.seconds))) item.seconds = Number(over.seconds);
    if (over.strength != null && Number.isFinite(Number(over.strength))) item.strength = Number(over.strength);
    if (over.zoom != null && Number.isFinite(Number(over.zoom))) item.zoom = Number(over.zoom);
    if (over.motion && MOTION_MODES.includes(over.motion)) {
      item.motion = over.motion;
    }
    if (over.ease && EASE_MODES.includes(over.ease)) {
      item.ease = over.ease;
    }
    if (over.dof != null && Number.isFinite(Number(over.dof))) {
      item.dof = clamp01(Number(over.dof));
    }
    if (over.handheld != null && Number.isFinite(Number(over.handheld))) {
      item.handheld = clamp01(Number(over.handheld));
    }
    if (Object.keys(item).length) panels[id] = item;
  }
  return {
    seconds: finiteOr2(raw?.seconds, DEFAULT_ANIMATE.seconds),
    fps: Math.max(1, Math.round(finiteOr2(raw?.fps, DEFAULT_ANIMATE.fps))),
    strength: finiteOr2(raw?.strength, DEFAULT_ANIMATE.strength),
    zoom: finiteOr2(raw?.zoom, DEFAULT_ANIMATE.zoom),
    transition: Math.max(0, finiteOr2(raw?.transition, DEFAULT_ANIMATE.transition)),
    motion: normalizeMotion(raw?.motion),
    ease: normalizeEase(raw?.ease),
    dof: clamp01(finiteOr2(raw?.dof, DEFAULT_ANIMATE.dof)),
    handheld: clamp01(finiteOr2(raw?.handheld, DEFAULT_ANIMATE.handheld)),
    panels,
    audio: normalizeAudioConfig(raw?.audio),
    subtitle: normalizeSubtitleConfig(raw?.subtitle),
    interp: normalizeInterpConfig(raw?.interp),
    bgm: normalizeBgm(raw?.bgm)
  };
}
function normalizeMotion(raw) {
  return typeof raw === "string" && MOTION_MODES.includes(raw) ? raw : DEFAULT_ANIMATE.motion;
}
function normalizeEase(raw) {
  return typeof raw === "string" && EASE_MODES.includes(raw) ? raw : DEFAULT_ANIMATE.ease;
}
function normalizeInterpConfig(raw) {
  const mode = raw?.mode === "mci" || raw?.mode === "blend" || raw?.mode === "none" ? raw.mode : DEFAULT_INTERP.mode;
  return {
    mode,
    fps: Math.max(24, Math.min(120, Math.round(finiteOr2(raw?.fps, DEFAULT_INTERP.fps))))
  };
}
function normalizeSubtitleConfig(raw) {
  const mode = raw?.mode === "none" || raw?.mode === "dub" ? raw.mode : DEFAULT_SUBTITLE.mode;
  return {
    mode,
    showSpeaker: raw?.showSpeaker === void 0 ? DEFAULT_SUBTITLE.showSpeaker : Boolean(raw.showSpeaker),
    fontScale: Math.max(0.5, Math.min(2, finiteOr2(raw?.fontScale, DEFAULT_SUBTITLE.fontScale))),
    bottomMargin: Math.max(0, finiteOr2(raw?.bottomMargin, DEFAULT_SUBTITLE.bottomMargin)),
    maxWidth: Math.max(0.4, Math.min(1, finiteOr2(raw?.maxWidth, DEFAULT_SUBTITLE.maxWidth)))
  };
}
function normalizeAudioConfig(raw) {
  const mode = raw?.mode === "tts" || raw?.mode === "none" || raw?.mode === "reuse" ? raw.mode : DEFAULT_AUDIO.mode;
  const overflow = raw?.overflow === "extend" || raw?.overflow === "speed" || raw?.overflow === "trim" ? raw.overflow : DEFAULT_AUDIO.overflow;
  const voiceOverrides = {};
  if (raw?.voiceOverrides && typeof raw.voiceOverrides === "object") {
    for (const [key, value] of Object.entries(raw.voiceOverrides)) {
      if (typeof value === "string" && value.trim()) voiceOverrides[key] = value.trim();
    }
  }
  return {
    mode,
    gapSeconds: Math.max(0, finiteOr2(raw?.gapSeconds, DEFAULT_AUDIO.gapSeconds)),
    overflow,
    ...Object.keys(voiceOverrides).length ? { voiceOverrides } : {}
  };
}
function finiteOr2(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}
var MOTION_MODES, EASE_MODES, DEFAULT_AUDIO, DEFAULT_SUBTITLE, DEFAULT_ANIMATE;
var init_animate = __esm({
  "packages/core/src/comic/animate.ts"() {
    "use strict";
    init_animate_interp();
    init_bgm();
    init_spec();
    init_views();
    MOTION_MODES = [
      "push",
      "left",
      "right",
      "tilt-up",
      "tilt-down",
      "breathe",
      "still"
    ];
    EASE_MODES = ["smooth", "linear", "out", "in"];
    DEFAULT_AUDIO = {
      mode: "reuse",
      gapSeconds: 0.15,
      overflow: "trim"
    };
    DEFAULT_SUBTITLE = {
      mode: "dub",
      showSpeaker: true,
      fontScale: 1,
      bottomMargin: 24,
      maxWidth: 0.9
    };
    DEFAULT_ANIMATE = {
      seconds: 2.6,
      fps: 24,
      strength: 30,
      zoom: 1.055,
      transition: 0.5,
      motion: "push",
      ease: "smooth",
      dof: 0.5,
      handheld: 0,
      panels: {},
      audio: { ...DEFAULT_AUDIO },
      subtitle: { ...DEFAULT_SUBTITLE },
      interp: { ...DEFAULT_INTERP },
      bgm: { ...DEFAULT_BGM }
    };
  }
});

// packages/core/src/dub/ref.ts
function parseInferRef(yaml) {
  const present = { ref_audio_path: false, prompt_text: false, prompt_lang: false };
  let section = "";
  const values = {};
  for (const line of yaml.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      section = line.replace(/:.*/, "").trim();
      continue;
    }
    if (section !== "custom") continue;
    const matched = line.match(/^\s+([A-Za-z0-9_]+):\s*(.*)$/);
    if (!matched) continue;
    let value = matched[2].trim();
    if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    values[matched[1]] = value;
    if (matched[1] in present) present[matched[1]] = true;
  }
  return {
    present,
    refAudioPath: values.ref_audio_path ?? "",
    promptText: values.prompt_text ?? "",
    promptLang: values.prompt_lang ?? ""
  };
}
function refProblems(parsed, fileExists) {
  const problems = [];
  const where = "GPT_SoVITS/configs/tts_infer.yaml \u7684 custom \u6BB5";
  if (!parsed.present.ref_audio_path || !parsed.refAudioPath.trim()) {
    problems.push(`${where}\u7F3A\u5C11 ref_audio_path`);
  } else if (!fileExists(parsed.refAudioPath)) {
    problems.push(`\u53C2\u8003\u97F3\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${parsed.refAudioPath}`);
  }
  if (!parsed.present.prompt_text || !parsed.promptText.trim()) {
    problems.push(`${where}\u7F3A\u5C11 prompt_text`);
  }
  if (!parsed.present.prompt_lang || !parsed.promptLang.trim()) {
    problems.push(`${where}\u7F3A\u5C11 prompt_lang`);
  }
  return problems;
}
var init_ref = __esm({
  "packages/core/src/dub/ref.ts"() {
    "use strict";
  }
});

// packages/core/src/dub/script.ts
import path26 from "node:path";
function kindLabel(kind) {
  return KIND[kind] ?? "\u5BF9\u767D";
}
function bindingKey(panel, index) {
  return `${panel}:${index}`;
}
function wavFileName(panel, index) {
  return `${panel}_${index}.wav`;
}
function weightVersion(filePath) {
  return VERSION_BY_DIR[path26.basename(path26.dirname(filePath))] ?? null;
}
function sameWeightVersion(gpt, sovits) {
  const a = weightVersion(gpt);
  const b = weightVersion(sovits);
  return Boolean(a && a === b);
}
function asBubble(raw) {
  const kind = raw.kind ?? "speech";
  const zh = raw.zh?.trim();
  return {
    kind,
    text: raw.text ?? "",
    at: raw.at,
    size: raw.size,
    tail: raw.tail,
    zh: zh || void 0
  };
}
function buildCues(spec) {
  const byId = new Map(spec.panels.map((panel) => [panel.id, panel]));
  const pages = [...spec.pages].sort((a, b) => a.page - b.page);
  const cues = [];
  for (const page of pages) {
    const caption = page.caption?.trim() ?? "";
    for (const panelId of page.panels) {
      const panel = byId.get(panelId);
      const sources = [...panel?.dialogue ?? [], ...page.dialogue?.[panelId] ?? []];
      const bubbles = sources.map(asBubble);
      const imageRel = path26.posix.join("panels", `${panelId}.png`);
      if (!bubbles.length) {
        cues.push({
          page: page.page,
          panel: panelId,
          silent: true,
          index: -1,
          kind: "narration",
          text: "",
          caption,
          imageRel,
          bubbles: []
        });
        continue;
      }
      bubbles.forEach((bubble, index) => {
        const raw = sources[index];
        const lead = raw && typeof raw.lead === "number" && raw.lead > 0 ? raw.lead : void 0;
        cues.push({
          page: page.page,
          panel: panelId,
          silent: false,
          index,
          kind: bubble.kind,
          text: bubble.text,
          zh: bubble.zh,
          lead,
          caption,
          imageRel,
          bubbles
        });
      });
    }
  }
  return cues;
}
function unplacedPanels(spec) {
  const used = new Set(spec.pages.flatMap((page) => page.panels));
  return spec.panels.map((panel) => panel.id).filter((id) => !used.has(id));
}
function rowStatus(cue, binding, speakerState, imageExists) {
  if (!imageExists) {
    return { status: "missing-image", reason: `\u7F3A\u5355\u683C\u56FE ${cue.imageRel}`, speaker: binding?.speaker ?? "", speakerName: "" };
  }
  if (cue.silent) {
    return { status: "silent", reason: "\u8FD9\u4E00\u683C\u6CA1\u6709\u5BF9\u767D\uFF0C\u6210\u7247\u505C 2 \u79D2", speaker: "", speakerName: "" };
  }
  if (!binding) {
    return { status: "unbound", reason: "\u6CA1\u9009\u8BF4\u8BDD\u4EBA", speaker: "", speakerName: "" };
  }
  if (binding.text !== cue.text) {
    return {
      status: "stale",
      reason: "\u53F0\u8BCD\u5DF2\u6539\uFF0C\u9700\u8981\u91CD\u65B0\u786E\u8BA4\u8BF4\u8BDD\u4EBA",
      speaker: "",
      speakerName: ""
    };
  }
  if (!speakerState?.speaker) {
    return {
      status: "missing-speaker",
      reason: `\u8BF4\u8BDD\u4EBA ${binding.speaker} \u5DF2\u4E0D\u5728\u89D2\u8272\u5E93`,
      speaker: binding.speaker,
      speakerName: ""
    };
  }
  if (!speakerState.filesReady) {
    return {
      status: "missing-weights",
      reason: speakerState.fileReason || `\u8BF4\u8BDD\u4EBA ${speakerState.speaker.name} \u7684\u6743\u91CD\u6587\u4EF6\u4E0D\u89C1\u4E86`,
      speaker: binding.speaker,
      speakerName: speakerState.speaker.name
    };
  }
  return {
    status: "ready",
    reason: "",
    speaker: binding.speaker,
    speakerName: speakerState.speaker.name
  };
}
function describeRow(row) {
  const where = `\u7B2C ${row.page} \u9875 \xB7 ${row.panel}`;
  if (row.silent) return `${where}\uFF1A${row.reason}`;
  const head = `${where} \u7B2C ${row.index + 1} \u53E5\uFF08${kindLabel(row.kind)}\uFF09`;
  return row.reason ? `${head}\uFF1A${row.reason}` : head;
}
function exportBlockers(rows, refMissing) {
  const blockers = [...refMissing];
  for (const row of rows) {
    if (row.status === "ready" || row.status === "silent") continue;
    blockers.push(describeRow(row));
  }
  return blockers;
}
var GAP_SECONDS, SILENT_SECONDS, KIND, VERSION_BY_DIR;
var init_script = __esm({
  "packages/core/src/dub/script.ts"() {
    "use strict";
    GAP_SECONDS = 0.35;
    SILENT_SECONDS = 2;
    KIND = {
      speech: "\u5BF9\u767D",
      thought: "\u5185\u5FC3",
      narration: "\u65C1\u767D"
    };
    VERSION_BY_DIR = {
      GPT_weights: "v1",
      SoVITS_weights: "v1",
      GPT_weights_v2: "v2",
      SoVITS_weights_v2: "v2",
      GPT_weights_v2Pro: "v2Pro",
      SoVITS_weights_v2Pro: "v2Pro",
      GPT_weights_v2ProPlus: "v2ProPlus",
      SoVITS_weights_v2ProPlus: "v2ProPlus",
      GPT_weights_v3: "v3",
      SoVITS_weights_v3: "v3",
      GPT_weights_v4: "v4",
      SoVITS_weights_v4: "v4"
    };
  }
});

// packages/core/src/dub/disk.ts
import fs28 from "node:fs";
import path27 from "node:path";
function modelsSpeakersFile() {
  return path27.join(path27.resolve(PATHS.gptsovits, "..", ".."), "models", "gptsovits", "speakers.json");
}
function speakersPath() {
  return modelsSpeakersFile();
}
function inferConfigPath() {
  return path27.join(PATHS.gptsovits, "GPT_SoVITS", "configs", "tts_infer.yaml");
}
function dubDir(project) {
  return path27.join(assertProjectDir(project), "dub");
}
function dubFilePath(project) {
  return path27.join(dubDir(project), "dub.json");
}
function linesDir(project) {
  return path27.join(dubDir(project), "lines");
}
function videoPath(project, mode) {
  return path27.join(dubDir(project), mode === "bubble" ? "video_bubble.mp4" : "video_subtitle.mp4");
}
function readJson3(file2, fallback) {
  if (!fs28.existsSync(file2)) return fallback;
  return JSON.parse(fs28.readFileSync(file2, "utf8"));
}
function writeJson2(file2, value) {
  fs28.mkdirSync(path27.dirname(file2), { recursive: true });
  fs28.writeFileSync(file2, `${JSON.stringify(value, null, 2)}
`, "utf8");
}
function loadSpeakers() {
  const raw = readJson3(speakersPath(), {});
  const out = {};
  for (const [id, speaker] of Object.entries(raw)) {
    if (!speaker || typeof speaker !== "object") continue;
    if (!SPEAKER_ID.test(id)) continue;
    const next = {
      name: String(speaker.name ?? id),
      gpt: String(speaker.gpt ?? ""),
      sovits: String(speaker.sovits ?? "")
    };
    if (speaker.refAudioPath) next.refAudioPath = String(speaker.refAudioPath);
    if (speaker.promptText) next.promptText = String(speaker.promptText);
    if (speaker.promptLang) next.promptLang = String(speaker.promptLang);
    out[id] = next;
  }
  return out;
}
function dubHomeSummary() {
  const weights = scanWeights();
  const ref = loadInferRef();
  return {
    speakerCount: Object.keys(loadSpeakers()).length,
    weightCount: weights.gpt.length + weights.sovits.length,
    refMissing: ref.missing
  };
}
function assertWeightFile(file2, kind) {
  const abs = path27.resolve(file2);
  const root = path27.resolve(PATHS.gptsovits);
  if (abs !== root && !abs.startsWith(root + path27.sep)) {
    throw new Error("\u6743\u91CD\u5FC5\u987B\u5728 GPT-SoVITS \u7684\u6743\u91CD\u76EE\u5F55\u91CC");
  }
  const version2 = weightVersion(abs);
  const parent = path27.basename(path27.dirname(abs));
  const expect = kind === "gpt" ? parent.startsWith("GPT_weights") : parent.startsWith("SoVITS_weights");
  if (!version2 || !expect) throw new Error(`${kind === "gpt" ? "GPT" : "SoVITS"} \u6743\u91CD\u76EE\u5F55\u65E0\u6CD5\u8BC6\u522B\uFF1A${parent}`);
  const ext = path27.extname(abs).toLowerCase();
  if (kind === "gpt" && ext !== ".ckpt") throw new Error("GPT \u6743\u91CD\u9700\u8981\u662F .ckpt");
  if (kind === "sovits" && ext !== ".pth") throw new Error("SoVITS \u6743\u91CD\u9700\u8981\u662F .pth");
  if (!fs28.existsSync(abs)) throw new Error(`\u627E\u4E0D\u5230\u6743\u91CD\u6587\u4EF6\uFF1A${abs}`);
  return abs;
}
function saveSpeaker(input) {
  const id = input.id.trim();
  const name2 = input.name.trim();
  if (!SPEAKER_ID.test(id)) throw new Error("\u8BF4\u8BDD\u4EBA id \u53EA\u7528\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\uFF0C\u4E0D\u8D85\u8FC7 32 \u5B57");
  if (!name2) throw new Error("\u663E\u793A\u540D\u4E0D\u80FD\u4E3A\u7A7A");
  const gpt = assertWeightFile(input.gpt, "gpt");
  const sovits = assertWeightFile(input.sovits, "sovits");
  if (!sameWeightVersion(gpt, sovits)) {
    throw new Error(
      `GPT\uFF08${weightVersion(gpt) ?? "\u672A\u77E5"}\uFF09\u548C SoVITS\uFF08${weightVersion(sovits) ?? "\u672A\u77E5"}\uFF09\u4E3B\u7248\u672C\u4E0D\u4E00\u81F4`
    );
  }
  const all = loadSpeakers();
  const prev = all[id];
  const next = { name: name2, gpt, sovits };
  if (prev?.refAudioPath && prev.promptText && prev.promptLang) {
    next.refAudioPath = prev.refAudioPath;
    next.promptText = prev.promptText;
    next.promptLang = prev.promptLang;
  }
  all[id] = next;
  writeJson2(speakersPath(), all);
  return all;
}
function deleteSpeaker(id) {
  const all = loadSpeakers();
  if (!all[id]) throw new Error(`\u6CA1\u6709\u8BF4\u8BDD\u4EBA ${id}`);
  delete all[id];
  writeJson2(speakersPath(), all);
  return all;
}
function scanWeights() {
  const gpt = [];
  const sovits = [];
  for (const entry of WEIGHT_DIRS) {
    const dir = path27.join(PATHS.gptsovits, entry.dir);
    if (!fs28.existsSync(dir)) continue;
    for (const name2 of fs28.readdirSync(dir)) {
      const ext = path27.extname(name2).toLowerCase();
      if (entry.kind === "gpt" && ext !== ".ckpt") continue;
      if (entry.kind === "sovits" && ext !== ".pth") continue;
      const file2 = path27.join(dir, name2);
      if (!fs28.statSync(file2).isFile()) continue;
      const version2 = weightVersion(file2);
      if (!version2) continue;
      const choice = { file: file2, version: version2, label: `${version2} \xB7 ${name2}` };
      if (entry.kind === "gpt") gpt.push(choice);
      else sovits.push(choice);
    }
  }
  gpt.sort((a, b) => a.label.localeCompare(b.label, "zh"));
  sovits.sort((a, b) => a.label.localeCompare(b.label, "zh"));
  return { gpt, sovits };
}
function loadInferRef() {
  const file2 = inferConfigPath();
  if (!fs28.existsSync(file2)) {
    return { ref: null, missing: [`\u627E\u4E0D\u5230\u63A8\u7406\u914D\u7F6E\uFF1A${file2}`] };
  }
  const fromYaml = fs28.existsSync(file2) ? parseInferRef(fs28.readFileSync(file2, "utf8")) : null;
  const sidecarFile = path27.join(path27.resolve(PATHS.gptsovits, "..", ".."), "models", "gptsovits", "infer-ref.json");
  let parsed = fromYaml;
  if (!parsed || refProblems({ ...parsed, refAudioPath: parsed.refAudioPath }, () => true).length) {
    if (fs28.existsSync(sidecarFile)) {
      const side = JSON.parse(fs28.readFileSync(sidecarFile, "utf8"));
      parsed = {
        present: { ref_audio_path: true, prompt_text: true, prompt_lang: true },
        refAudioPath: String(side.ref_audio_path ?? ""),
        promptText: String(side.prompt_text ?? ""),
        promptLang: String(side.prompt_lang ?? "")
      };
    }
  }
  if (!parsed) return { ref: null, missing: [`\u627E\u4E0D\u5230\u63A8\u7406\u914D\u7F6E\uFF1A${file2}`] };
  let refAudioPath = parsed.refAudioPath.trim();
  if (refAudioPath && !path27.isAbsolute(refAudioPath)) {
    refAudioPath = path27.resolve(PATHS.gptsovits, refAudioPath);
  }
  const normalized = { ...parsed, refAudioPath };
  const missing = refProblems(normalized, (item) => fs28.existsSync(item));
  if (missing.length) return { ref: null, missing };
  return {
    ref: { refAudioPath, promptText: parsed.promptText.trim(), promptLang: parsed.promptLang.trim() },
    missing: []
  };
}
function loadDub(project) {
  const raw = readJson3(dubFilePath(project), { lines: [] });
  const lines = Array.isArray(raw.lines) ? raw.lines : [];
  const textLang = raw.textLang === "ja" ? "ja" : void 0;
  return {
    textLang,
    lines: lines.filter(
      (line) => line && typeof line.panel === "string" && Number.isInteger(line.index) && typeof line.text === "string" && typeof line.speaker === "string"
    ),
    ...raw.bgm ? { bgm: raw.bgm } : {}
  };
}
function speakerStateOf(speakers, id) {
  const speaker = speakers[id];
  if (!speaker) return void 0;
  const missing = [];
  if (!speaker.gpt || !fs28.existsSync(speaker.gpt)) missing.push("GPT \u6743\u91CD");
  if (!speaker.sovits || !fs28.existsSync(speaker.sovits)) missing.push("SoVITS \u6743\u91CD");
  if (speaker.refAudioPath && !fs28.existsSync(speaker.refAudioPath)) missing.push("\u53C2\u8003\u97F3");
  return {
    speaker,
    filesReady: missing.length === 0,
    fileReason: missing.length ? `${speaker.name} \u7684${missing.join("\u3001")}\u4E0D\u89C1\u4E86` : ""
  };
}
function projectView(project) {
  const { spec, specPath } = loadSpec(project);
  const dir = path27.dirname(specPath);
  const cues = buildCues(spec);
  const dub = loadDub(project);
  const speakers = loadSpeakers();
  const byKey = new Map(dub.lines.map((line) => [bindingKey(line.panel, line.index), line]));
  const rows = cues.map((cue) => {
    const image = path27.join(dir, cue.imageRel);
    const binding = cue.silent ? void 0 : byKey.get(bindingKey(cue.panel, cue.index));
    const state = binding ? speakerStateOf(speakers, binding.speaker) : void 0;
    const status = rowStatus(cue, binding, state, fs28.existsSync(image));
    return { ...cue, ...status, tone: binding?.tone?.trim() || "" };
  });
  const ref = loadInferRef();
  const warnings = unplacedPanels(spec).map((id) => `${id} \u6CA1\u6709\u653E\u8FDB\u4EFB\u4F55\u4E00\u9875\uFF0C\u4E0D\u4F1A\u8FDB\u89C6\u9891`);
  const bubble = videoPath(project, "bubble");
  const subtitle = videoPath(project, "subtitle");
  return {
    name: project,
    title: spec.title?.trim() || project,
    rows,
    blockers: exportBlockers(rows, ref.missing),
    warnings,
    speakers: Object.entries(speakers).map(([id, speaker]) => {
      const state = speakerStateOf(speakers, id);
      return {
        id,
        name: speaker.name,
        version: weightVersion(speaker.gpt) ?? "",
        ready: Boolean(state?.filesReady),
        reason: state?.fileReason ?? "",
        tones: toneFolders(speaker)
      };
    }),
    weights: scanWeights(),
    videos: {
      bubble: fs28.existsSync(bubble) ? fs28.statSync(bubble).mtimeMs : null,
      subtitle: fs28.existsSync(subtitle) ? fs28.statSync(subtitle).mtimeMs : null
    },
    refMissing: ref.missing
  };
}
function toneFolders(speaker) {
  const file2 = speaker?.refAudioPath;
  if (!file2) return [];
  const parent = path27.dirname(path27.dirname(file2));
  if (!fs28.existsSync(parent)) return [];
  return fs28.readdirSync(parent, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort((a, b) => a.localeCompare(b, "zh"));
}
function resolvedRef(speaker, tone) {
  const lang = speaker.promptLang || "ja";
  const wanted = tone?.trim();
  if (!wanted) {
    if (!speaker.refAudioPath || !speaker.promptText) return null;
    return { refAudioPath: speaker.refAudioPath, promptText: speaker.promptText, promptLang: lang };
  }
  const parent = speaker.refAudioPath ? path27.dirname(path27.dirname(speaker.refAudioPath)) : "";
  const dir = parent ? path27.join(parent, wanted) : "";
  if (!dir || !fs28.existsSync(dir)) return null;
  const wavs = fs28.readdirSync(dir).filter((name2) => name2.toLowerCase().endsWith(".wav")).map((name2) => {
    const file2 = path27.join(dir, name2);
    return { file: file2, text: name2.replace(/\.wav$/i, ""), size: fs28.statSync(file2).size };
  }).filter((item) => item.size > 4e4).sort((a, b) => Math.abs(a.size - 22e4) - Math.abs(b.size - 22e4) || a.text.localeCompare(b.text, "ja"));
  const hit = wavs[0];
  if (!hit) return null;
  return { refAudioPath: hit.file, promptText: hit.text, promptLang: lang };
}
function setBinding(project, panel, index, speaker, tone) {
  const view2 = projectView(project);
  const row = view2.rows.find((item) => item.panel === panel && item.index === index && !item.silent);
  if (!row) throw new Error(`\u627E\u4E0D\u5230 ${panel} \u7684\u7B2C ${index + 1} \u53E5`);
  const speakers = loadSpeakers();
  if (!speakers[speaker]) throw new Error(`\u89D2\u8272\u5E93\u91CC\u6CA1\u6709 ${speaker}`);
  const dub = loadDub(project);
  const prev = dub.lines.find((line) => bindingKey(line.panel, line.index) === bindingKey(panel, index));
  const next = { panel, index, text: row.text, speaker };
  const chosen = (tone !== void 0 ? tone : prev?.speaker === speaker ? prev.tone ?? "" : "").trim();
  if (chosen) {
    if (!toneFolders(speakers[speaker]).includes(chosen)) throw new Error(`${speakers[speaker].name} \u6CA1\u6709\u8BED\u6C14\u300C${chosen}\u300D`);
    next.tone = chosen;
  }
  const key = bindingKey(panel, index);
  const lines = dub.lines.filter((line) => bindingKey(line.panel, line.index) !== key);
  lines.push(next);
  lines.sort((a, b) => a.panel.localeCompare(b.panel) || a.index - b.index);
  saveDub(project, { ...dub, lines });
  return projectView(project);
}
function clearBinding(project, panel, index) {
  const dub = loadDub(project);
  const key = bindingKey(panel, index);
  saveDub(project, { ...dub, lines: dub.lines.filter((line) => bindingKey(line.panel, line.index) !== key) });
  return projectView(project);
}
function saveDub(project, dub) {
  const body = { lines: dub.lines };
  if (dub.textLang === "ja") body.textLang = "ja";
  if (dub.bgm) body.bgm = dub.bgm;
  writeJson2(dubFilePath(project), body);
}
function saveDubBgm(project, bgm) {
  const dub = loadDub(project);
  const next = { lines: dub.lines };
  if (dub.textLang === "ja") next.textLang = "ja";
  if (bgm) next.bgm = bgm;
  saveDub(project, next);
  return next.bgm;
}
function cachePath(project) {
  return path27.join(linesDir(project), "index.json");
}
function loadCache(project) {
  return readJson3(cachePath(project), {});
}
function cachedWav(project, row, textLang = "zh") {
  if (row.status !== "ready") return null;
  const speakers = loadSpeakers();
  const speaker = speakers[row.speaker];
  if (!speaker) return null;
  const cache = loadCache(project);
  const hit = cache[bindingKey(row.panel, row.index)];
  const file2 = path27.join(linesDir(project), wavFileName(row.panel, row.index));
  if (!hit || !fs28.existsSync(file2)) return null;
  const gptMtime = fs28.statSync(speaker.gpt).mtimeMs;
  const sovitsMtime = fs28.statSync(speaker.sovits).mtimeMs;
  if (hit.text !== row.text || (hit.textLang ?? "zh") !== textLang || hit.speaker !== row.speaker || hit.gpt !== speaker.gpt || hit.sovits !== speaker.sovits || hit.gptMtimeMs !== gptMtime || hit.sovitsMtimeMs !== sovitsMtime || (hit.refAudioPath ?? "") !== (resolvedRef(speaker, row.tone)?.refAudioPath ?? "")) {
    return null;
  }
  return file2;
}
function rememberWav(project, row, textLang = "zh") {
  const speakers = loadSpeakers();
  const speaker = speakers[row.speaker];
  if (!speaker) throw new Error("\u8BF4\u8BDD\u4EBA\u4E0D\u89C1\u4E86");
  const cache = loadCache(project);
  cache[bindingKey(row.panel, row.index)] = {
    text: row.text,
    textLang,
    speaker: row.speaker,
    gpt: speaker.gpt,
    sovits: speaker.sovits,
    gptMtimeMs: fs28.statSync(speaker.gpt).mtimeMs,
    sovitsMtimeMs: fs28.statSync(speaker.sovits).mtimeMs,
    refAudioPath: resolvedRef(speaker, row.tone)?.refAudioPath ?? ""
  };
  writeJson2(cachePath(project), cache);
}
function findReadyRow(view2, panel, index) {
  const row = view2.rows.find((item) => item.panel === panel && item.index === index && !item.silent);
  if (!row) throw new Error(`\u627E\u4E0D\u5230 ${panel} \u7684\u7B2C ${index + 1} \u53E5`);
  if (row.status !== "ready") throw new Error(describeRow(row));
  return row;
}
function layoutOf(project) {
  const { specPath } = loadSpec(project);
  return { specPath, layout: loadLayout(specPath), dir: path27.dirname(specPath) };
}
var WEIGHT_DIRS, SPEAKER_ID;
var init_disk = __esm({
  "packages/core/src/dub/disk.ts"() {
    "use strict";
    init_project();
    init_spec();
    init_paths2();
    init_ref();
    init_script();
    WEIGHT_DIRS = [
      { dir: "GPT_weights", kind: "gpt" },
      { dir: "GPT_weights_v2", kind: "gpt" },
      { dir: "GPT_weights_v2Pro", kind: "gpt" },
      { dir: "GPT_weights_v2ProPlus", kind: "gpt" },
      { dir: "GPT_weights_v3", kind: "gpt" },
      { dir: "GPT_weights_v4", kind: "gpt" },
      { dir: "SoVITS_weights", kind: "sovits" },
      { dir: "SoVITS_weights_v2", kind: "sovits" },
      { dir: "SoVITS_weights_v2Pro", kind: "sovits" },
      { dir: "SoVITS_weights_v2ProPlus", kind: "sovits" },
      { dir: "SoVITS_weights_v3", kind: "sovits" },
      { dir: "SoVITS_weights_v4", kind: "sovits" }
    ];
    SPEAKER_ID = /^[A-Za-z0-9_]{1,32}$/;
  }
});

// packages/core/src/dub/engine.ts
import fs29 from "node:fs";
import path28 from "node:path";
function apiSlot() {
  const g = globalThis;
  if (!g.__dubApi) g.__dubApi = { current: null };
  return g.__dubApi;
}
function apiEnv() {
  const env = baseEnv();
  const conda = PATHS.gptsovitsPython ? path28.dirname(PATHS.gptsovitsPython) : "";
  const head = PATHS.gptsovits;
  const parts = [head, path28.dirname(ffmpegExe()), conda];
  if (conda) parts.push(path28.join(conda, "Library", "bin"), path28.join(conda, "Scripts"));
  env.PATH = [...parts, env.PATH].filter(Boolean).join(path28.delimiter);
  env.is_half = "True";
  return env;
}
async function ensureDubApi() {
  if (!ownsGpuLease()) throw new Error("\u542F\u52A8\u914D\u97F3 API \u9700\u8981\u5148\u53D6\u5F97 GPU lease");
  await ensureExclusive();
  const slot = apiSlot();
  if (await portOpen(DUB_API_PORT)) {
    const pid2 = await listeningPid(DUB_API_PORT);
    if (slot.current && pid2 === slot.current.pid) return;
    throw new Error("9880 \u5DF2\u6709\u522B\u7684\u8FDB\u7A0B\u5728\u542C\u3002\u8BF7\u5148\u505C\u6389\u5B83\uFF0C\u6709\u58F0\u6F2B\u753B\u8981\u7528\u8FD9\u4E2A\u7AEF\u53E3\u8DD1 api_v2\u3002");
  }
  if (!fs29.existsSync(PATHS.gptsovitsPython)) {
    throw new Error(`\u627E\u4E0D\u5230 GPTSoVits \u73AF\u5883: ${PATHS.gptsovitsPython}`);
  }
  const logFile = path28.join(PATHS.logsDir, "dub-api.log");
  const child = spawnService(
    PATHS.gptsovitsPython,
    ["api_v2.py", "-a", "127.0.0.1", "-p", String(DUB_API_PORT), "-c", "GPT_SoVITS/configs/tts_infer.yaml"],
    { cwd: PATHS.gptsovits, env: apiEnv(), logFile }
  );
  const pid = child.pid ?? 0;
  slot.current = { pid };
  try {
    await waitForPort(DUB_API_PORT, "GPT-SoVITS API", 18e4);
  } catch (err) {
    if (pid) await killPid(pid);
    slot.current = null;
    throw err;
  }
}
async function releaseDubApi() {
  const slot = apiSlot();
  const pid = slot.current?.pid || await listeningPid(DUB_API_PORT) || 0;
  if (slot.current && pid) await killPid(pid);
  slot.current = null;
  loaded = null;
  const start = Date.now();
  while (Date.now() - start < 15e3) {
    if (!await portOpen(DUB_API_PORT)) return;
    await new Promise((resolve3) => setTimeout(resolve3, 400));
  }
}
async function switchWeights(speaker) {
  if (loaded && loaded.gpt === speaker.gpt && loaded.sovits === speaker.sovits) return;
  const gpt = await fetch(`http://127.0.0.1:${DUB_API_PORT}/set_gpt_weights?weights_path=${encodeURIComponent(speaker.gpt)}`);
  if (!gpt.ok) throw new Error(`\u5207\u6362 GPT \u6743\u91CD\u5931\u8D25\uFF1A${await gpt.text()}`);
  const sovits = await fetch(
    `http://127.0.0.1:${DUB_API_PORT}/set_sovits_weights?weights_path=${encodeURIComponent(speaker.sovits)}`
  );
  if (!sovits.ok) throw new Error(`\u5207\u6362 SoVITS \u6743\u91CD\u5931\u8D25\uFF1A${await sovits.text()}`);
  loaded = { gpt: speaker.gpt, sovits: speaker.sovits };
}
async function synthesizeLine(speakerId, text, dest, textLang = "zh", refOverride) {
  if (!ownsGpuLease()) {
    return withGpuLease({ owner: "dub", task: dest, phase: "synthesize" }, async () => {
      try {
        await synthesizeLine(speakerId, text, dest, textLang, refOverride);
      } finally {
        await releaseDubApi();
      }
    });
  }
  const speaker = loadSpeakers()[speakerId];
  if (!speaker) throw new Error(`\u89D2\u8272\u5E93\u91CC\u6CA1\u6709 ${speakerId}`);
  const own = speaker.refAudioPath && speaker.promptText && speaker.promptLang ? { refAudioPath: speaker.refAudioPath, promptText: speaker.promptText, promptLang: speaker.promptLang } : null;
  const fallback = own || refOverride ? null : loadInferRef();
  const ref = refOverride ?? own ?? fallback?.ref ?? null;
  if (!ref) throw new Error((fallback?.missing ?? ["\u6CA1\u6709\u53C2\u8003\u97F3"]).join("\n"));
  if (!fs29.existsSync(ref.refAudioPath)) throw new Error(`\u53C2\u8003\u97F3\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${ref.refAudioPath}`);
  await ensureDubApi();
  await switchWeights(speaker);
  const response = await fetch(`http://127.0.0.1:${DUB_API_PORT}/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      text_lang: textLang,
      ref_audio_path: ref.refAudioPath,
      prompt_text: ref.promptText,
      prompt_lang: ref.promptLang,
      media_type: "wav",
      streaming_mode: false,
      text_split_method: "cut0",
      batch_size: 1,
      speed_factor: 1,
      seed: -1
    })
  });
  const buf = Buffer.from(await response.arrayBuffer());
  if (!response.ok || response.headers.get("content-type")?.includes("json")) {
    throw new Error(`\u5408\u6210\u5931\u8D25\uFF1A${buf.toString("utf8").slice(0, 500)}`);
  }
  fs29.mkdirSync(path28.dirname(dest), { recursive: true });
  const tmp = `${dest}.part`;
  fs29.writeFileSync(tmp, buf);
  fs29.renameSync(tmp, dest);
}
function resetLoadedWeights() {
  loaded = null;
}
var DUB_API_PORT, loaded;
var init_engine = __esm({
  "packages/core/src/dub/engine.ts"() {
    "use strict";
    init_paths2();
    init_proc();
    init_services();
    init_disk();
    DUB_API_PORT = 9880;
    loaded = null;
  }
});

// packages/core/src/comic/animate-audio.ts
import { spawn as spawn4, spawnSync as spawnSync3 } from "node:child_process";
import fs30 from "node:fs";
import path29 from "node:path";
function ffprobeBin() {
  const probe = path29.join(path29.dirname(ffmpegExe()), "ffprobe.exe");
  return fs30.existsSync(probe) ? probe : "ffprobe";
}
async function probeDuration(file2) {
  const out = await new Promise((resolve3, reject2) => {
    const child = spawn4(
      ffprobeBin(),
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file2],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );
    let text = "";
    let err = "";
    child.stdout?.on("data", (chunk) => {
      text += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve3(text.trim());
      else reject2(new Error(`ffprobe \u5931\u8D25\uFF1A${err || code}`));
    });
  });
  const seconds = Number(out);
  if (!Number.isFinite(seconds) || seconds < 0) throw new Error(`\u8BFB\u4E0D\u5230\u65F6\u957F\uFF1A${file2}`);
  return seconds;
}
function runFfmpeg(args) {
  return new Promise((resolve3, reject2) => {
    const child = spawn4(ffmpegExe(), args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve3();
      else reject2(new Error(`ffmpeg \u9000\u51FA ${code}
${err.slice(-1500)}`));
    });
  });
}
function quoteConcat(file2) {
  return `file '${file2.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}
async function sampleRateOf(file2) {
  const out = await new Promise((resolve3, reject2) => {
    const child = spawn4(
      ffprobeBin(),
      ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "default=nw=1:nk=1", file2],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );
    let text = "";
    child.stdout?.on("data", (chunk) => {
      text += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => code === 0 ? resolve3(text.trim()) : resolve3("32000"));
  });
  const n = Number(out);
  return Number.isFinite(n) && n > 0 ? n : 32e3;
}
async function makeSilence(out, seconds, rate = 32e3) {
  const dur = Math.max(0.05, seconds);
  await runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    `anullsrc=r=${rate}:cl=mono`,
    "-t",
    dur.toFixed(3),
    "-c:a",
    "pcm_s16le",
    out
  ]);
}
async function concatWavs(inputs, out, rate = 32e3) {
  if (inputs.length === 1) {
    await runFfmpeg(["-y", "-i", inputs[0], "-ar", String(rate), "-ac", "1", "-c:a", "pcm_s16le", out]);
    return;
  }
  const normalized = [];
  for (const [i, file2] of inputs.entries()) {
    const norm = `${out}.n${i}.wav`;
    await runFfmpeg(["-y", "-i", file2, "-ar", String(rate), "-ac", "1", "-c:a", "pcm_s16le", norm]);
    normalized.push(norm);
  }
  const list = `${out}.txt`;
  fs30.writeFileSync(list, `${normalized.map(quoteConcat).join("\n")}
`, "utf8");
  await runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", out]);
}
async function padOrTrimAudio(source, out, targetSec, overflow, rate = 32e3) {
  const speech = await probeDuration(source);
  let trimmed = false;
  let sped = false;
  let work = source;
  let audioLen = speech;
  let effectiveTarget = targetSec;
  if (speech > targetSec + 0.02) {
    if (overflow === "extend") {
      effectiveTarget = speech;
    } else if (overflow === "speed") {
      const ratio = Math.min(1.15, speech / Math.max(0.05, targetSec));
      if (ratio > 1.001) {
        const spedFile = `${out}.sped.wav`;
        await runFfmpeg(["-y", "-i", source, "-filter:a", `atempo=${ratio.toFixed(4)}`, "-c:a", "pcm_s16le", spedFile]);
        work = spedFile;
        audioLen = await probeDuration(spedFile);
        sped = true;
      }
      if (audioLen > targetSec + 0.02) {
        const cut = `${out}.cut.wav`;
        await runFfmpeg(["-y", "-i", work, "-t", targetSec.toFixed(3), "-c:a", "pcm_s16le", cut]);
        work = cut;
        audioLen = targetSec;
        trimmed = true;
      }
    } else {
      const cut = `${out}.cut.wav`;
      await runFfmpeg(["-y", "-i", source, "-t", targetSec.toFixed(3), "-c:a", "pcm_s16le", cut]);
      work = cut;
      audioLen = targetSec;
      trimmed = true;
    }
  }
  if (audioLen + 0.02 < effectiveTarget) {
    const silence = `${out}.sil.wav`;
    await makeSilence(silence, effectiveTarget - audioLen, rate);
    await concatWavs([work, silence], out, rate);
  } else {
    fs30.copyFileSync(work, out);
  }
  return { speech, trimmed, sped, effectiveTarget };
}
async function extendVideo(clip, out, extraSec) {
  if (extraSec <= 0.02) {
    fs30.copyFileSync(clip, out);
    return;
  }
  await runFfmpeg([
    "-y",
    "-i",
    clip,
    "-vf",
    `tpad=stop_mode=clone:stop_duration=${extraSec.toFixed(3)}`,
    "-c:v",
    "libx264",
    "-crf",
    "18",
    "-pix_fmt",
    "yuv420p",
    "-an",
    out
  ]);
}
function lineWavPath(project, panel, index) {
  return path29.join(linesDir(project), wavFileName(panel, index));
}
function existingLineWav(project, panel, index) {
  const file2 = lineWavPath(project, panel, index);
  return fs30.existsSync(file2) ? file2 : null;
}
async function ensureDubLine(project, row, log2) {
  const existing = existingLineWav(project, row.panel, row.index);
  if (existing) return existing;
  if (row.status !== "ready") {
    log2(`${row.panel} \u7B2C ${row.index + 1} \u53E5\uFF1A${row.reason || row.status}\uFF0C\u8DF3\u8FC7\u5408\u6210`);
    return null;
  }
  try {
    const textLang = loadDub(project).textLang === "ja" ? "ja" : "zh";
    const dest = lineWavPath(project, row.panel, row.index);
    const speaker = loadSpeakers()[row.speaker];
    const ref = speaker ? resolvedRef(speaker, row.tone) : null;
    if (row.tone && !ref) {
      log2(`${row.panel} \u7B2C ${row.index + 1} \u53E5\uFF1A\u8BED\u6C14\u300C${row.tone}\u300D\u6CA1\u6709\u53C2\u8003\u97F3\uFF0C\u8DF3\u8FC7`);
      return null;
    }
    log2(`\u5408\u6210 ${row.panel} \u7B2C ${row.index + 1} \u53E5\uFF08${row.speakerName}\uFF09`);
    await synthesizeLine(row.speaker, row.text, dest, textLang, ref);
    rememberWav(project, row, textLang);
    return dest;
  } catch (err) {
    log2(`${row.panel} \u7B2C ${row.index + 1} \u53E5 TTS \u5931\u8D25\uFF1A${err instanceof Error ? err.message : err}`);
    return null;
  }
}
async function preparePanelAudios(options) {
  const { project, panelIds, audio, workDir, log: log2 } = options;
  fs30.mkdirSync(workDir, { recursive: true });
  if (audio.mode === "none") {
    return {
      plans: panelIds.map((id, i) => ({
        panelId: id,
        wav: "",
        speechSeconds: 0,
        videoSeconds: options.videoSeconds[i],
        lineCount: 0,
        hasSpeech: false,
        trimmed: false,
        extended: false,
        sped: false,
        notes: ["\u65E0\u58F0\u6A21\u5F0F"],
        lines: []
      })),
      videos: options.videoClips,
      durations: options.videoSeconds
    };
  }
  let view2;
  try {
    view2 = projectView(project);
  } catch (err) {
    log2(`\u8BFB\u914D\u97F3\u89C6\u56FE\u5931\u8D25\uFF1A${err instanceof Error ? err.message : err}\uFF0C\u5168\u90E8\u9759\u97F3`);
    view2 = null;
  }
  const needTts = audio.mode === "tts";
  const plans = [];
  const videos = [...options.videoClips];
  const durations = [...options.videoSeconds];
  try {
    for (const [i, panelId] of panelIds.entries()) {
      const notes = [];
      let videoSec = options.videoSeconds[i];
      const rows = (view2?.rows ?? []).filter((row) => row.panel === panelId && !row.silent);
      const wavParts = [];
      const rawLines = [];
      let cursor = 0;
      if (!rows.length) {
        notes.push("\u65E0\u5BF9\u767D\uFF0C\u8865\u9759\u97F3");
      }
      for (const [lineNo, row] of rows.entries()) {
        const overrideSpeaker = audio.voiceOverrides?.[panelId] || audio.voiceOverrides?.[bindingKey(panelId, row.index)];
        let effective = row;
        if (overrideSpeaker && overrideSpeaker !== row.speaker) {
          const speakers = loadSpeakers();
          if (speakers[overrideSpeaker]) {
            effective = {
              ...row,
              speaker: overrideSpeaker,
              speakerName: speakers[overrideSpeaker].name,
              status: "ready",
              reason: ""
            };
          } else {
            notes.push(`\u7B2C ${row.index + 1} \u53E5\uFF1AvoiceOverride ${overrideSpeaker} \u4E0D\u5728\u89D2\u8272\u5E93`);
          }
        }
        let wav = existingLineWav(project, effective.panel, effective.index);
        if (!wav && needTts) {
          wav = await ensureDubLine(project, effective, (msg) => {
            notes.push(msg);
            log2(msg);
          });
        } else if (!wav) {
          const reason = effective.status === "unbound" ? "\u672A\u7ED1\u5B9A\u8BF4\u8BDD\u4EBA" : effective.status === "ready" ? "\u8FD8\u6CA1\u6709 wav\uFF08\u5148\u5728\u6709\u58F0\u9875\u8BD5\u542C/\u5BFC\u51FA\uFF0C\u6216\u6539\u7528\u300C\u73B0\u573A\u751F\u6210\u300D\uFF09" : effective.reason || effective.status;
          notes.push(`\u7B2C ${effective.index + 1} \u53E5\u7F3A\u97F3\u9891\uFF1A${reason}`);
          log2(`${panelId} \u7B2C ${effective.index + 1} \u53E5\u7F3A\u97F3\u9891\uFF1A${reason}`);
        }
        if (wav) {
          if (lineNo > 0 && audio.gapSeconds > 0) {
            const gap = path29.join(workDir, `${panelId}_gap_${lineNo}.wav`);
            await makeSilence(gap, audio.gapSeconds);
            wavParts.push(gap);
            cursor += audio.gapSeconds;
          }
          const dur = await probeDuration(wav);
          rawLines.push({
            panelId,
            index: effective.index,
            text: effective.text,
            speakerName: effective.speakerName,
            zh: effective.zh,
            start: cursor,
            end: cursor + dur
          });
          cursor += dur;
          wavParts.push(wav);
        }
      }
      const speechRaw = path29.join(workDir, `${panelId}_speech.wav`);
      const aligned = path29.join(workDir, `${panelId}_aligned.wav`);
      let speechSeconds = 0;
      let trimmed = false;
      let sped = false;
      let extended = false;
      let hasSpeech = wavParts.length > 0;
      let lines = [];
      const rate = hasSpeech ? await sampleRateOf(wavParts.find((p) => !p.includes("_gap_")) ?? wavParts[0]) : 32e3;
      if (!hasSpeech) {
        await makeSilence(aligned, videoSec, rate);
        notes.push(notes.length ? notes[notes.length - 1] : "\u6574\u683C\u9759\u97F3");
      } else {
        await concatWavs(wavParts, speechRaw, rate);
        const alignedInfo = await padOrTrimAudio(speechRaw, aligned, videoSec, audio.overflow, rate);
        speechSeconds = alignedInfo.speech;
        trimmed = alignedInfo.trimmed;
        sped = alignedInfo.sped;
        if (alignedInfo.effectiveTarget > videoSec + 0.02) {
          const stretched = path29.join(workDir, `${panelId}_ext.mp4`);
          await extendVideo(options.videoClips[i], stretched, alignedInfo.effectiveTarget - videoSec);
          videos[i] = stretched;
          videoSec = alignedInfo.effectiveTarget;
          durations[i] = videoSec;
          extended = true;
          notes.push(`\u89C6\u9891\u5EF6\u957F\u5230 ${videoSec.toFixed(2)}s \u4EE5\u5BB9\u7EB3\u97F3\u9891`);
        }
        if (trimmed) notes.push("\u97F3\u9891\u5DF2\u622A\u65AD");
        if (sped) notes.push("\u97F3\u9891\u5DF2\u8F7B\u5FAE\u52A0\u901F");
        lines = transformLineCues(rawLines, speechSeconds, videoSec, audio.overflow, sped);
      }
      plans.push({
        panelId,
        wav: aligned,
        speechSeconds,
        videoSeconds: videoSec,
        lineCount: rows.length,
        hasSpeech,
        trimmed,
        extended,
        sped,
        notes,
        lines
      });
      log2(
        `${panelId} \u97F3\u8F68\uFF1A\u5BF9\u767D ${speechSeconds.toFixed(2)}s \u2192 \u5BF9\u9F50 ${videoSec.toFixed(2)}s` + (notes.length ? `\uFF08${notes.join("\uFF1B")}\uFF09` : "")
      );
    }
  } finally {
    if (needTts) {
      try {
        await releaseDubApi();
      } catch (err) {
        log2(`\u91CA\u653E\u914D\u97F3 API\uFF1A${err instanceof Error ? err.message : err}`);
      }
      resetLoadedWeights();
    }
  }
  return { plans, videos, durations };
}
async function muxAnimateAudio(options) {
  const { silentVideo, plans, transition, outPath, workDir } = options;
  if (!plans.length || plans.every((p) => !p.wav)) {
    fs30.copyFileSync(silentVideo, outPath);
    return;
  }
  const mixed = path29.join(workDir, "mixed_audio.wav");
  if (plans.length === 1) {
    fs30.copyFileSync(plans[0].wav, mixed);
  } else if (transition <= 0) {
    await concatWavs(
      plans.map((p) => p.wav),
      mixed
    );
  } else {
    const inputs = plans.flatMap((p) => ["-i", p.wav]);
    const filters = [];
    let last = "0";
    for (let i = 1; i < plans.length; i++) {
      const outLabel = i === plans.length - 1 ? "a" : `xa${i}`;
      const left = i === 1 ? "[0]" : `[${last}]`;
      filters.push(`${left}[${i}]acrossfade=d=${transition}:c1=tri:c2=tri[${outLabel}]`);
      last = outLabel;
    }
    await runFfmpeg(["-y", ...inputs, "-filter_complex", filters.join(";"), "-map", "[a]", mixed]);
  }
  await runFfmpeg([
    "-y",
    "-i",
    silentVideo,
    "-i",
    mixed,
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    "-movflags",
    "+faststart",
    outPath
  ]);
}
function probeDurationSync(file2) {
  const res = spawnSync3(
    ffprobeBin(),
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file2],
    { encoding: "utf8", windowsHide: true, timeout: 15e3 }
  );
  const n = Number((res.stdout || "").trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
}
function transformLineCues(raw, speechSec, targetSec, overflow, sped) {
  if (!raw.length) return [];
  let scale = 1;
  if (sped && speechSec > 0.01) {
    const after = Math.min(speechSec, targetSec);
    scale = after / speechSec;
  }
  const out = [];
  for (const line of raw) {
    let start = line.start * scale;
    let end = line.end * scale;
    if (overflow === "trim" || sped) {
      if (start >= targetSec - 0.02) continue;
      end = Math.min(end, targetSec);
    }
    if (end - start < 0.05) continue;
    out.push({ ...line, start, end });
  }
  return out;
}
function absoluteSubtitleCues(plans, durations, transition) {
  const out = [];
  let t = 0;
  for (let i = 0; i < plans.length; i++) {
    const panelStart = t;
    const panelEnd = panelStart + durations[i];
    for (const line of plans[i].lines) {
      const absStart = panelStart + line.start;
      const absEnd = Math.min(panelStart + line.end, panelEnd);
      if (absEnd - absStart < 0.05) continue;
      out.push({ ...line, absStart, absEnd });
    }
    t = panelEnd - (i < plans.length - 1 ? transition : 0);
  }
  for (let i = 0; i < out.length - 1; i++) {
    if (out[i].absEnd > out[i + 1].absStart) {
      out[i].absEnd = out[i + 1].absStart;
    }
  }
  return out.filter((cue) => cue.absEnd - cue.absStart >= 0.05);
}
function panelAudioSummary(project, panelId, videoSeconds) {
  try {
    const view2 = projectView(project);
    const rows = view2.rows.filter((row) => row.panel === panelId && !row.silent);
    if (!rows.length) {
      return {
        lineCount: 0,
        hasWav: false,
        durationSec: 0,
        status: "silent",
        detail: "\u65E0\u5BF9\u767D",
        mayTrim: false
      };
    }
    let hasAll = true;
    let hasAny = false;
    let durationSec = 0;
    const missing = [];
    for (const row of rows) {
      const file2 = existingLineWav(project, row.panel, row.index);
      if (file2) {
        hasAny = true;
        durationSec += probeDurationSync(file2);
      } else {
        hasAll = false;
        missing.push(`\u7B2C${row.index + 1}\u53E5`);
      }
    }
    const status = hasAll ? "ready" : hasAny ? "partial" : "missing";
    const mayTrim = durationSec > videoSeconds + 0.05;
    return {
      lineCount: rows.length,
      hasWav: hasAny,
      durationSec: Math.round(durationSec * 100) / 100,
      status,
      detail: hasAll ? mayTrim ? `${durationSec.toFixed(2)}s\uFF08\u957F\u4E8E\u955C\u5934\uFF0C\u5C06\u622A\u65AD/\u52A0\u901F/\u5EF6\u753B\uFF09` : `${durationSec.toFixed(2)}s` : `\u7F3A ${missing.join("\u3001")}`,
      mayTrim
    };
  } catch {
    return {
      lineCount: 0,
      hasWav: false,
      durationSec: 0,
      status: "unknown",
      detail: "\u8BFB\u4E0D\u5230\u914D\u97F3",
      mayTrim: false
    };
  }
}
var init_animate_audio = __esm({
  "packages/core/src/comic/animate-audio.ts"() {
    "use strict";
    init_disk();
    init_engine();
    init_script();
    init_services();
  }
});

// packages/core/src/comic/animate-subtitle.ts
import { spawn as spawn5 } from "node:child_process";
import fs31 from "node:fs";
import path30 from "node:path";
function run3(command, args) {
  return new Promise((resolve3, reject2) => {
    const child = spawn5(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve3();
      else reject2(new Error(`${path30.basename(command)} \u9000\u51FA ${code}
${err.slice(-1500)}`));
    });
  });
}
function displayText(cue, showSpeaker) {
  const body = (cue.zh || cue.text || "").trim();
  if (!body) return "";
  if (showSpeaker && cue.speakerName) return `${cue.speakerName}\uFF1A${body}`;
  return body;
}
function probeVideoSize(file2) {
  return new Promise((resolve3, reject2) => {
    const probe = path30.join(path30.dirname(ffmpegExe()), "ffprobe.exe");
    const bin = fs31.existsSync(probe) ? probe : "ffprobe";
    const child = spawn5(
      bin,
      [
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=width,height",
        "-of",
        "csv=p=0:s=x",
        file2
      ],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );
    let text = "";
    child.stdout?.on("data", (chunk) => {
      text += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      const [w, h] = text.trim().split("x").map((n) => Number(n));
      if (code === 0 && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) resolve3({ w, h });
      else reject2(new Error(`\u8BFB\u4E0D\u5230\u89C6\u9891\u5C3A\u5BF8\uFF1A${file2}`));
    });
  });
}
async function burnAnimateSubtitles(options) {
  const { videoPath: videoPath2, outPath, plans, durations, transition, subtitle, workDir, log: log2, projectSpecPath } = options;
  fs31.mkdirSync(workDir, { recursive: true });
  if (subtitle.mode === "none") {
    if (videoPath2 !== outPath) fs31.copyFileSync(videoPath2, outPath);
    return { burned: [], skipped: 0 };
  }
  const abs = absoluteSubtitleCues(plans, durations, transition);
  if (!abs.length) {
    log2("\u6CA1\u6709\u53EF\u53E0\u7684\u5B57\u5E55\u53E5");
    if (videoPath2 !== outPath) fs31.copyFileSync(videoPath2, outPath);
    return { burned: [], skipped: 0 };
  }
  const { w, h } = await probeVideoSize(videoPath2);
  const layout = loadLayout(projectSpecPath);
  const panelW = Number((layout.panel_size ?? [600, 780])[0]) || 600;
  const scale = w / panelW;
  const speech = Number(layout.font_sizes?.speech ?? 30) || 30;
  const fontSize = Math.max(16, Math.round(speech * scale * subtitle.fontScale));
  const lineGap = Math.max(2, Math.round((Number(layout.line_gap ?? 8) || 8) / 2));
  const maxWidth = Math.max(40, Math.round(w * subtitle.maxWidth));
  const bg = layout.background ?? [252, 250, 246];
  const items = [];
  let skipped = 0;
  for (const [i, cue] of abs.entries()) {
    const text = displayText(cue, subtitle.showSpeaker);
    if (!text) {
      skipped++;
      continue;
    }
    items.push({
      file: `sub_${String(i).padStart(3, "0")}.png`,
      text,
      absStart: cue.absStart,
      absEnd: cue.absEnd
    });
  }
  if (!items.length) {
    log2("\u5B57\u5E55\u6587\u672C\u5168\u7A7A\uFF0C\u8DF3\u8FC7\u70E7\u5F55");
    if (videoPath2 !== outPath) fs31.copyFileSync(videoPath2, outPath);
    return { burned: [], skipped };
  }
  const planFile = path30.join(workDir, "subtitle-plan.json");
  const plan = {
    outDir: workDir,
    fonts: firstExistingFont(),
    width: w,
    height: h,
    fontSize,
    lineGap,
    maxWidth,
    bottomMargin: subtitle.bottomMargin,
    align: "center",
    background: bg,
    items: items.map(({ file: file2, text }) => ({ file: file2, text }))
  };
  fs31.writeFileSync(planFile, JSON.stringify(plan), "utf8");
  try {
    await run3(resolvePython(), [COMIC_PATHS.renderer, "subtitle", planFile]);
  } catch (err) {
    log2(`\u5B57\u5E55\u6E32\u67D3\u5931\u8D25\uFF0C\u6210\u7247\u4E0D\u52A0\u5B57\u5E55\uFF1A${err instanceof Error ? err.message : err}`);
    if (videoPath2 !== outPath) fs31.copyFileSync(videoPath2, outPath);
    return { burned: [], skipped: skipped + items.length };
  }
  const burned = [];
  const overlays = [];
  for (const item of items) {
    const png = path30.join(workDir, item.file);
    if (!fs31.existsSync(png)) {
      log2(`\u5B57\u5E55\u56FE\u7F3A\u5931 ${item.file}\uFF0C\u8DF3\u8FC7`);
      skipped++;
      continue;
    }
    overlays.push({ png, start: item.absStart, end: item.absEnd, text: item.text });
    burned.push({ file: item.file, absStart: item.absStart, absEnd: item.absEnd, text: item.text });
  }
  if (!overlays.length) {
    if (videoPath2 !== outPath) fs31.copyFileSync(videoPath2, outPath);
    return { burned: [], skipped };
  }
  const inputs = ["-i", videoPath2, ...overlays.flatMap((o) => ["-i", o.png])];
  const filters = [];
  let last = "0:v";
  for (let i = 0; i < overlays.length; i++) {
    const o = overlays[i];
    const outLabel = i === overlays.length - 1 ? "vout" : `v${i + 1}`;
    const enable = `between(t\\,${o.start.toFixed(3)}\\,${o.end.toFixed(3)})`;
    filters.push(`[${last}][${i + 1}:v]overlay=0:0:enable='${enable}'[${outLabel}]`);
    last = outLabel;
  }
  const tmp = path30.join(workDir, "with-subs.mp4");
  try {
    await run3(ffmpegExe(), [
      "-y",
      ...inputs,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[vout]",
      "-map",
      "0:a?",
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "copy",
      "-shortest",
      "-movflags",
      "+faststart",
      tmp
    ]);
    fs31.copyFileSync(tmp, outPath);
    log2(`\u5DF2\u70E7\u5F55 ${overlays.length} \u6761\u5B57\u5E55`);
  } catch (err) {
    log2(`\u5B57\u5E55\u5408\u5165\u5931\u8D25\uFF0C\u4FDD\u7559\u65E0\u5B57\u5E55\u6210\u7247\uFF1A${err instanceof Error ? err.message : err}`);
    if (videoPath2 !== outPath) fs31.copyFileSync(videoPath2, outPath);
    return { burned: [], skipped: skipped + overlays.length };
  }
  return { burned, skipped };
}
async function extractFrame(video, atSec, outPng) {
  await run3(ffmpegExe(), [
    "-y",
    "-ss",
    Math.max(0, atSec).toFixed(3),
    "-i",
    video,
    "-frames:v",
    "1",
    "-q:v",
    "2",
    outPng
  ]);
}
var init_animate_subtitle = __esm({
  "packages/core/src/comic/animate-subtitle.ts"() {
    "use strict";
    init_spec();
    init_paths();
    init_python();
    init_services();
    init_animate_audio();
  }
});

// packages/core/src/comic/index.ts
var comic_exports = {};
__export(comic_exports, {
  BusyError: () => BusyError,
  COMIC_PATHS: () => COMIC_PATHS,
  ComfyError: () => ComfyError,
  DEFAULT_ANIMATE: () => DEFAULT_ANIMATE,
  DEFAULT_AUDIO: () => DEFAULT_AUDIO,
  DEFAULT_BGM: () => DEFAULT_BGM,
  DEFAULT_INTERP: () => DEFAULT_INTERP,
  DEFAULT_LAYOUT: () => DEFAULT_LAYOUT,
  DEFAULT_SUBTITLE: () => DEFAULT_SUBTITLE,
  DRIFT_THRESHOLD_DEG: () => DRIFT_THRESHOLD_DEG,
  EASE_MODES: () => EASE_MODES,
  FONT_CANDIDATES: () => FONT_CANDIDATES,
  MOTION_MODES: () => MOTION_MODES,
  PngError: () => PngError,
  PythonError: () => PythonError,
  RenderError: () => RenderError,
  SEGMENT_ORDER: () => SEGMENT_ORDER,
  SpecError: () => SpecError2,
  absoluteSubtitleCues: () => absoluteSubtitleCues,
  animatePath: () => animatePath,
  assertProjectDir: () => assertProjectDir,
  assertRunId: () => assertRunId,
  assertSafeName: () => assertSafeName,
  assertTakeId: () => assertTakeId,
  bgmDir: () => bgmDir,
  burnAnimateSubtitles: () => burnAnimateSubtitles,
  cancelJob: () => cancelJob,
  circularStats: () => circularStats,
  comfyAlive: () => comfyAlive,
  comicProjectDir: () => comicProjectDir,
  compileAll: () => compileAll,
  compilePrompt: () => compilePrompt,
  composePages: () => composePages,
  contactSheet: () => contactSheet,
  countSpecDir: () => countSpecDir,
  createProject: () => createProject,
  createRuns: () => createRuns,
  decodePng: () => decodePng,
  deleteProject: () => deleteProject,
  deleteRun: () => deleteRun,
  drift: () => drift,
  exportZip: () => exportZip,
  extractFrame: () => extractFrame,
  findDuplicates: () => findDuplicates,
  fitDialogue: () => fitDialogue,
  formatDrift: () => formatDrift,
  formatReport: () => formatReport,
  getJob: () => getJob,
  hairHue: () => hairHue,
  interpVideo: () => interpVideo,
  listBgmFiles: () => listBgmFiles,
  listJobs: () => listJobs2,
  listProjects: () => listProjects,
  listRuns: () => listRuns,
  listTakes: () => listTakes,
  loadAnimateConfig: () => loadAnimateConfig,
  loadFixes: () => loadFixes,
  loadFixesAbout: () => loadFixesAbout,
  loadLayout: () => loadLayout,
  loadPromptLib: () => loadPromptLib,
  loadSpec: () => loadSpec,
  localAiRoot: () => localAiRoot,
  missingPanels: () => missingPanels,
  mixBgm: () => mixBgm,
  normalizeAnimateConfig: () => normalizeAnimateConfig,
  normalizeAudioConfig: () => normalizeAudioConfig,
  normalizeBgm: () => normalizeBgm,
  normalizeEase: () => normalizeEase,
  normalizeMotion: () => normalizeMotion,
  normalizeSubtitleConfig: () => normalizeSubtitleConfig,
  pagesDir: () => pagesDir,
  pagesStale: () => pagesStale,
  panelAudioSummary: () => panelAudioSummary,
  panelFile: () => panelFile,
  panelsDir: () => panelsDir,
  parseStamp: () => parseStamp,
  previewPanel: () => previewPanel,
  probeDuration: () => probeDuration,
  promoteTake: () => promoteTake,
  pythonStatus: () => pythonStatus,
  readRunLog: () => readRunLog,
  removeTake: () => removeTake,
  resolveBgmFile: () => resolveBgmFile,
  resolveGeneration: () => resolveGeneration,
  resolveLoras: () => resolveLoras,
  resolvePersona: () => resolvePersona,
  resolvePython: () => resolvePython,
  resolveSeed: () => resolveSeed,
  resolveSpecPath: () => resolveSpecPath,
  resolveView: () => resolveView,
  rgbToHsv: () => rgbToHsv,
  runComic: () => runComic,
  runningJob: () => runningJob,
  saveAnimateConfig: () => saveAnimateConfig,
  saveFixes: () => saveFixes,
  saveSpec: () => saveSpec,
  seedFromName: () => seedFromName,
  segmentsOf: () => segmentsOf,
  specDir: () => specDir,
  splitIssue: () => splitIssue,
  startJob: () => startJob,
  validate: () => validate2,
  writeFixes: () => writeFixes,
  writeLayoutFile: () => writeLayoutFile,
  writeSpecFile: () => writeSpecFile
});
var init_comic = __esm({
  "packages/core/src/comic/index.ts"() {
    "use strict";
    init_types();
    init_compile();
    init_compile();
    init_validate();
    init_drift();
    init_runner();
    init_render();
    init_comfy();
    init_takes();
    init_png();
    init_python();
    init_paths();
    init_spec();
    init_views();
    init_project();
    init_jobs();
    init_animate();
    init_animate_audio();
    init_animate_subtitle();
    init_animate_interp();
    init_bgm();
  }
});

// packages/core/src/comic/jobs.ts
function registry() {
  const g = globalThis;
  if (!g.__comicJobs) {
    g.__comicJobs = { jobs: /* @__PURE__ */ new Map(), controllers: /* @__PURE__ */ new Map() };
  }
  return g.__comicJobs;
}
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function touch(job, event) {
  job.events.push(event);
  if (job.events.length > MAX_EVENTS) job.events.splice(0, job.events.length - MAX_EVENTS);
  job.updatedAt = event.at;
}
function sweep() {
  const reg = registry();
  const cutoff = Date.now() - KEEP_FINISHED_MS;
  for (const [id, job] of reg.jobs) {
    if (["running", "cancelling", "unknown"].includes(job.status)) continue;
    const ended = job.finishedAt ? Date.parse(job.finishedAt) : Date.parse(job.createdAt);
    if (Number.isFinite(ended) && ended < cutoff) {
      reg.jobs.delete(id);
      reg.controllers.delete(id);
    }
  }
}
function listJobs2() {
  sweep();
  return [...registry().jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function getJob(id) {
  sweep();
  return registry().jobs.get(id) ?? null;
}
function runningJob() {
  return listJobs2().find((job) => ["running", "cancelling", "unknown"].includes(job.status)) ?? null;
}
function cancelJob(id) {
  const reg = registry();
  const job = reg.jobs.get(id);
  if (!job || job.status !== "running") return false;
  reg.controllers.get(id)?.abort();
  job.status = "cancelling";
  touch(job, { at: nowIso(), phase: "log", message: "\u5DF2\u8BF7\u6C42\u53D6\u6D88" });
  return true;
}
function newId() {
  return `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}
function startJob(input) {
  const reg = registry();
  if (ONE_AT_A_TIME) {
    const busy = runningJob();
    if (busy) {
      throw new BusyError(`\u5DF2\u6709\u6F2B\u753B\u4F5C\u4E1A\u5728\u8DD1\uFF08${busy.action} \xB7 ${busy.project}\uFF09\u3002\u7B49\u5B83\u7ED3\u675F\u6216\u5148\u53D6\u6D88\u3002`);
    }
  }
  const job = {
    id: newId(),
    project: input.project,
    specPath: input.specPath,
    action: input.action,
    only: input.only ?? [],
    force: Boolean(input.force),
    reshuffleSeed: Boolean(input.reshuffleSeed),
    status: "running",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    events: [],
    progress: { done: 0, total: 0 }
  };
  reg.jobs.set(job.id, job);
  const controller = new AbortController();
  reg.controllers.set(job.id, controller);
  void runDetached(job, controller.signal).catch(() => void 0);
  return { ok: true, job };
}
async function runDetached(job, signal) {
  const reg = registry();
  try {
    if (job.action === "generate") {
      const result = await withGpuLease({ owner: "comic", task: job.id, phase: "generate" }, () => observeComfy(signal, () => runComic({
        project: job.specPath,
        only: job.only.length ? job.only : void 0,
        force: job.force,
        reshuffleSeed: job.reshuffleSeed,
        signal,
        onProgress: (event) => {
          job.prompts = ownedPrompts(signal);
          job.progress = { done: event.index, total: event.total };
          touch(job, {
            at: nowIso(),
            phase: event.phase,
            panelId: event.panelId,
            index: event.index,
            total: event.total,
            message: event.message,
            seconds: event.seconds,
            error: event.error
          });
        }
      })));
      job.result = {
        generated: result.generated,
        failed: result.failed,
        seconds: result.seconds,
        // 失败的格单独列出来，界面要能一眼看到哪几格没出成
        failedPanels: result.results.filter((r) => r.error).map((r) => ({ panel: r.panel, error: r.error }))
      };
      job.status = result.failed ? "failed" : "succeeded";
      if (result.failed) job.error = `${result.failed} \u683C\u751F\u6210\u5931\u8D25`;
    } else {
      const { composePages: composePages2, contactSheet: contactSheet2 } = await Promise.resolve().then(() => (init_comic(), comic_exports));
      if (job.action === "compose") {
        const result = composePages2({ project: job.specPath });
        for (const line of result.lines) touch(job, { at: nowIso(), phase: "log", message: line });
        job.result = { pages: result.pages.length, lines: result.lines };
        job.status = "succeeded";
      } else if (job.action === "contact") {
        const result = contactSheet2({ project: job.specPath });
        for (const line of result.lines) touch(job, { at: nowIso(), phase: "log", message: line });
        job.result = { file: result.file };
        job.status = "succeeded";
      } else {
        job.result = {};
        job.status = "succeeded";
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (err instanceof ComfyExecutionUnknown) {
      job.status = "unknown";
      job.error = message;
    } else if (signal.aborted || /已取消/.test(message)) {
      job.status = "cancelling";
      touch(job, { at: nowIso(), phase: "log", message: "\u6B63\u5728\u786E\u8BA4\u8FDC\u7AEF\u4EFB\u52A1\u505C\u6B62" });
    } else {
      job.status = "failed";
      job.error = message;
      touch(job, { at: nowIso(), phase: "log", message: `\u5931\u8D25: ${message}` });
    }
  } finally {
    job.prompts = ownedPrompts(signal);
    if (signal.aborted && job.status !== "unknown") {
      job.status = "cancelling";
      try {
        await cancelOwnedPrompts(signal);
        job.status = "cancelled";
      } catch (error) {
        job.status = "unknown";
        job.error = error instanceof Error ? error.message : String(error);
      }
    }
    if (job.status !== "unknown") job.finishedAt = nowIso();
    job.updatedAt = nowIso();
    reg.controllers.delete(job.id);
  }
}
var MAX_EVENTS, KEEP_FINISHED_MS, ONE_AT_A_TIME, BusyError;
var init_jobs = __esm({
  "packages/core/src/comic/jobs.ts"() {
    "use strict";
    init_comic();
    init_comfy_cancellation();
    init_services();
    MAX_EVENTS = 400;
    KEEP_FINISHED_MS = 30 * 60 * 1e3;
    ONE_AT_A_TIME = true;
    BusyError = class extends Error {
    };
  }
});

// node_modules/cosmokit/lib/index.cjs
var require_lib = __commonJS({
  "node_modules/cosmokit/lib/index.cjs"(exports, module) {
    "use strict";
    var __defProp2 = Object.defineProperty;
    var __getOwnPropDesc2 = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames2 = Object.getOwnPropertyNames;
    var __hasOwnProp2 = Object.prototype.hasOwnProperty;
    var __export2 = (target, all) => {
      for (var name2 in all)
        __defProp2(target, name2, { get: all[name2], enumerable: true });
    };
    var __copyProps2 = (to, from, except, desc) => {
      if (from && typeof from === "object" || typeof from === "function") {
        for (let key of __getOwnPropNames2(from))
          if (!__hasOwnProp2.call(to, key) && key !== except)
            __defProp2(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc2(from, key)) || desc.enumerable });
      }
      return to;
    };
    var __toCommonJS = (mod) => __copyProps2(__defProp2({}, "__esModule", { value: true }), mod);
    var index_exports = {};
    __export2(index_exports, {
      Binary: () => Binary,
      Time: () => Time,
      arrayBufferToBase64: () => arrayBufferToBase64,
      arrayBufferToHex: () => arrayBufferToHex,
      base64ToArrayBuffer: () => base64ToArrayBuffer,
      camelCase: () => camelCase,
      camelize: () => camelize,
      capitalize: () => capitalize,
      clone: () => clone,
      contain: () => contain,
      deduplicate: () => deduplicate,
      deepEqual: () => deepEqual,
      defineProperty: () => defineProperty,
      difference: () => difference,
      filterKeys: () => filterKeys,
      formatProperty: () => formatProperty,
      hexToArrayBuffer: () => hexToArrayBuffer,
      hyphenate: () => hyphenate,
      intersection: () => intersection,
      is: () => is,
      isNonNullable: () => isNonNullable,
      isNullable: () => isNullable,
      isPlainObject: () => isPlainObject,
      makeArray: () => makeArray,
      mapValues: () => mapValues,
      noop: () => noop,
      omit: () => omit,
      paramCase: () => paramCase,
      pick: () => pick2,
      remove: () => remove,
      sanitize: () => sanitize,
      snakeCase: () => snakeCase,
      trimSlash: () => trimSlash,
      uncapitalize: () => uncapitalize,
      union: () => union,
      valueMap: () => mapValues
    });
    module.exports = __toCommonJS(index_exports);
    function noop() {
    }
    function isNullable(value) {
      return value === null || value === void 0;
    }
    function isNonNullable(value) {
      return !isNullable(value);
    }
    function isPlainObject(data) {
      return data && typeof data === "object" && !Array.isArray(data);
    }
    function filterKeys(object2, filter) {
      return Object.fromEntries(Object.entries(object2).filter(([key, value]) => filter(key, value)));
    }
    function mapValues(object2, transform) {
      return Object.fromEntries(Object.entries(object2).map(([key, value]) => [key, transform(value, key)]));
    }
    function pick2(source, keys, forced) {
      if (!keys) return { ...source };
      const result = {};
      for (const key of keys) {
        if (forced || source[key] !== void 0) result[key] = source[key];
      }
      return result;
    }
    function omit(source, keys) {
      if (!keys) return { ...source };
      const result = { ...source };
      for (const key of keys) {
        Reflect.deleteProperty(result, key);
      }
      return result;
    }
    function defineProperty(object2, key, value) {
      return Object.defineProperty(object2, key, { writable: true, value, enumerable: false });
    }
    function contain(array1, array2) {
      return array2.every((item) => array1.includes(item));
    }
    function intersection(array1, array2) {
      return array1.filter((item) => array2.includes(item));
    }
    function difference(array1, array2) {
      return array1.filter((item) => !array2.includes(item));
    }
    function union(array1, array2) {
      return Array.from(/* @__PURE__ */ new Set([...array1, ...array2]));
    }
    function deduplicate(array) {
      return [...new Set(array)];
    }
    function remove(list, item) {
      const index = list?.indexOf(item);
      if (index >= 0) {
        list.splice(index, 1);
        return true;
      } else {
        return false;
      }
    }
    function makeArray(source) {
      return Array.isArray(source) ? source : isNullable(source) ? [] : [source];
    }
    function is(type, value) {
      if (arguments.length === 1) return (value2) => is(type, value2);
      return type in globalThis && value instanceof globalThis[type] || Object.prototype.toString.call(value).slice(8, -1) === type;
    }
    function isArrayBufferLike(value) {
      return is("ArrayBuffer", value) || is("SharedArrayBuffer", value);
    }
    function isArrayBufferSource(value) {
      return isArrayBufferLike(value) || ArrayBuffer.isView(value);
    }
    var Binary;
    ((Binary2) => {
      Binary2.is = isArrayBufferLike;
      Binary2.isSource = isArrayBufferSource;
      function fromSource(source) {
        if (ArrayBuffer.isView(source)) {
          return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
        } else {
          return source;
        }
      }
      Binary2.fromSource = fromSource;
      function toBase64(source) {
        source = fromSource(source);
        if (typeof Buffer !== "undefined") {
          return Buffer.from(source).toString("base64");
        }
        let binary = "";
        const bytes = new Uint8Array(source);
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
      }
      Binary2.toBase64 = toBase64;
      function fromBase64(source) {
        if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "base64"));
        return Uint8Array.from(atob(source), (c) => c.charCodeAt(0));
      }
      Binary2.fromBase64 = fromBase64;
      function toHex(source) {
        source = fromSource(source);
        if (typeof Buffer !== "undefined") return Buffer.from(source).toString("hex");
        return Array.from(new Uint8Array(source), (byte) => byte.toString(16).padStart(2, "0")).join("");
      }
      Binary2.toHex = toHex;
      function fromHex(source) {
        if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "hex"));
        const hex = source.length % 2 === 0 ? source : source.slice(0, source.length - 1);
        const buffer = [];
        for (let i = 0; i < hex.length; i += 2) {
          buffer.push(parseInt(`${hex[i]}${hex[i + 1]}`, 16));
        }
        return Uint8Array.from(buffer).buffer;
      }
      Binary2.fromHex = fromHex;
    })(Binary || (Binary = {}));
    var base64ToArrayBuffer = Binary.fromBase64;
    var arrayBufferToBase64 = Binary.toBase64;
    var hexToArrayBuffer = Binary.fromHex;
    var arrayBufferToHex = Binary.toHex;
    function clone(source, refs = /* @__PURE__ */ new Map()) {
      if (!source || typeof source !== "object") return source;
      if (is("Date", source)) return new Date(source.valueOf());
      if (is("RegExp", source)) return new RegExp(source.source, source.flags);
      if (isArrayBufferLike(source)) return source.slice(0);
      if (ArrayBuffer.isView(source)) return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
      const cached5 = refs.get(source);
      if (cached5) return cached5;
      if (Array.isArray(source)) {
        const result2 = [];
        refs.set(source, result2);
        source.forEach((value, index) => {
          result2[index] = Reflect.apply(clone, null, [value, refs]);
        });
        return result2;
      }
      const result = Object.create(Object.getPrototypeOf(source));
      refs.set(source, result);
      for (const key of Reflect.ownKeys(source)) {
        const descriptor = { ...Reflect.getOwnPropertyDescriptor(source, key) };
        if ("value" in descriptor) {
          descriptor.value = Reflect.apply(clone, null, [descriptor.value, refs]);
        }
        Reflect.defineProperty(result, key, descriptor);
      }
      return result;
    }
    function deepEqual(a, b, strict) {
      if (a === b) return true;
      if (!strict && isNullable(a) && isNullable(b)) return true;
      if (typeof a !== typeof b) return false;
      if (typeof a !== "object") return false;
      if (!a || !b) return false;
      function check(test, then) {
        return test(a) ? test(b) ? then(a, b) : false : test(b) ? false : void 0;
      }
      return check(Array.isArray, (a2, b2) => a2.length === b2.length && a2.every((item, index) => deepEqual(item, b2[index]))) ?? check(is("Date"), (a2, b2) => a2.valueOf() === b2.valueOf()) ?? check(is("RegExp"), (a2, b2) => a2.source === b2.source && a2.flags === b2.flags) ?? check(isArrayBufferLike, (a2, b2) => {
        if (a2.byteLength !== b2.byteLength) return false;
        const viewA = new Uint8Array(a2);
        const viewB = new Uint8Array(b2);
        for (let i = 0; i < viewA.length; i++) {
          if (viewA[i] !== viewB[i]) return false;
        }
        return true;
      }) ?? Object.keys({ ...a, ...b }).every((key) => deepEqual(a[key], b[key], strict));
    }
    function capitalize(source) {
      return source.charAt(0).toUpperCase() + source.slice(1);
    }
    function uncapitalize(source) {
      return source.charAt(0).toLowerCase() + source.slice(1);
    }
    function camelCase(source) {
      return source.replace(/[_-][a-z]/g, (str) => str.slice(1).toUpperCase());
    }
    function tokenize(source, delimiters, delimiter) {
      const output = [];
      let state = 0;
      for (let i = 0; i < source.length; i++) {
        const code = source.charCodeAt(i);
        if (code >= 65 && code <= 90) {
          if (state === 1) {
            const next = source.charCodeAt(i + 1);
            if (next >= 97 && next <= 122) {
              output.push(delimiter);
            }
            output.push(code + 32);
          } else {
            if (state !== 0) {
              output.push(delimiter);
            }
            output.push(code + 32);
          }
          state = 1;
        } else if (code >= 97 && code <= 122) {
          output.push(code);
          state = 2;
        } else if (delimiters.includes(code)) {
          if (state !== 0) {
            output.push(delimiter);
          }
          state = 0;
        } else {
          output.push(code);
        }
      }
      return String.fromCharCode(...output);
    }
    function paramCase(source) {
      return tokenize(source, [45, 95], 45);
    }
    function snakeCase(source) {
      return tokenize(source, [45, 95], 95);
    }
    var camelize = camelCase;
    var hyphenate = paramCase;
    function formatProperty(key) {
      if (typeof key !== "string") return `[${key.toString()}]`;
      return /^[a-z_$][\w$]*$/i.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
    }
    function trimSlash(source) {
      return source.replace(/\/$/, "");
    }
    function sanitize(source) {
      if (!source.startsWith("/")) source = "/" + source;
      return trimSlash(source);
    }
    var Time;
    ((Time2) => {
      Time2.millisecond = 1;
      Time2.second = 1e3;
      Time2.minute = Time2.second * 60;
      Time2.hour = Time2.minute * 60;
      Time2.day = Time2.hour * 24;
      Time2.week = Time2.day * 7;
      let timezoneOffset = (/* @__PURE__ */ new Date()).getTimezoneOffset();
      function setTimezoneOffset(offset) {
        timezoneOffset = offset;
      }
      Time2.setTimezoneOffset = setTimezoneOffset;
      function getTimezoneOffset() {
        return timezoneOffset;
      }
      Time2.getTimezoneOffset = getTimezoneOffset;
      function getDateNumber(date2 = /* @__PURE__ */ new Date(), offset) {
        if (typeof date2 === "number") date2 = new Date(date2);
        if (offset === void 0) offset = timezoneOffset;
        return Math.floor((date2.valueOf() / Time2.minute - offset) / 1440);
      }
      Time2.getDateNumber = getDateNumber;
      function fromDateNumber(value, offset) {
        const date2 = new Date(value * Time2.day);
        if (offset === void 0) offset = timezoneOffset;
        return new Date(+date2 + offset * Time2.minute);
      }
      Time2.fromDateNumber = fromDateNumber;
      const numeric = /\d+(?:\.\d+)?/.source;
      const timeRegExp = new RegExp(`^${[
        "w(?:eek(?:s)?)?",
        "d(?:ay(?:s)?)?",
        "h(?:our(?:s)?)?",
        "m(?:in(?:ute)?(?:s)?)?",
        "s(?:ec(?:ond)?(?:s)?)?"
      ].map((unit) => `(${numeric}${unit})?`).join("")}$`);
      function parseTime(source) {
        const capture = timeRegExp.exec(source);
        if (!capture) return 0;
        return (parseFloat(capture[1]) * Time2.week || 0) + (parseFloat(capture[2]) * Time2.day || 0) + (parseFloat(capture[3]) * Time2.hour || 0) + (parseFloat(capture[4]) * Time2.minute || 0) + (parseFloat(capture[5]) * Time2.second || 0);
      }
      Time2.parseTime = parseTime;
      function parseDate(date2) {
        const parsed = parseTime(date2);
        if (parsed) {
          date2 = Date.now() + parsed;
        } else if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(date2)) {
          date2 = `${(/* @__PURE__ */ new Date()).toLocaleDateString()}-${date2}`;
        } else if (/^\d{1,2}-\d{1,2}-\d{1,2}(:\d{1,2}){1,2}$/.test(date2)) {
          date2 = `${(/* @__PURE__ */ new Date()).getFullYear()}-${date2}`;
        }
        return date2 ? new Date(date2) : /* @__PURE__ */ new Date();
      }
      Time2.parseDate = parseDate;
      function format(ms) {
        const abs = Math.abs(ms);
        if (abs >= Time2.day - Time2.hour / 2) {
          return Math.round(ms / Time2.day) + "d";
        } else if (abs >= Time2.hour - Time2.minute / 2) {
          return Math.round(ms / Time2.hour) + "h";
        } else if (abs >= Time2.minute - Time2.second / 2) {
          return Math.round(ms / Time2.minute) + "m";
        } else if (abs >= Time2.second) {
          return Math.round(ms / Time2.second) + "s";
        }
        return ms + "ms";
      }
      Time2.format = format;
      function toDigits(source, length = 2) {
        return source.toString().padStart(length, "0");
      }
      Time2.toDigits = toDigits;
      function template(template2, time = /* @__PURE__ */ new Date()) {
        return template2.replace("yyyy", time.getFullYear().toString()).replace("yy", time.getFullYear().toString().slice(2)).replace("MM", toDigits(time.getMonth() + 1)).replace("dd", toDigits(time.getDate())).replace("hh", toDigits(time.getHours())).replace("mm", toDigits(time.getMinutes())).replace("ss", toDigits(time.getSeconds())).replace("SSS", toDigits(time.getMilliseconds(), 3));
      }
      Time2.template = template;
    })(Time || (Time = {}));
  }
});

// node_modules/schemastery/lib/index.cjs
var require_lib2 = __commonJS({
  "node_modules/schemastery/lib/index.cjs"(exports, module) {
    "use strict";
    var __defProp2 = Object.defineProperty;
    var __name = (target, value) => __defProp2(target, "name", { value, configurable: true });
    var import_cosmokit = require_lib();
    var kSchema = /* @__PURE__ */ Symbol.for("schemastery");
    var kValidationError = /* @__PURE__ */ Symbol.for("ValidationError");
    globalThis.__schemastery_index__ ??= 0;
    globalThis.__schemastery_refs__ = void 0;
    var ValidationError = class extends TypeError {
      constructor(message, options) {
        let prefix = "$";
        for (const segment of options.path || []) {
          if (typeof segment === "string") {
            prefix += "." + segment;
          } else if (typeof segment === "number") {
            prefix += "[" + segment + "]";
          } else if (typeof segment === "symbol") {
            prefix += `[Symbol(${segment.toString()})]`;
          }
        }
        if (prefix.startsWith(".")) prefix = prefix.slice(1);
        super((prefix === "$" ? "" : `${prefix} `) + message);
        this.options = options;
      }
      static {
        __name(this, "ValidationError");
      }
      name = "ValidationError";
      static is(error) {
        return !!error?.[kValidationError];
      }
    };
    Object.defineProperty(ValidationError.prototype, kValidationError, {
      value: true
    });
    var Schema = /* @__PURE__ */ __name(function(options) {
      const schema = /* @__PURE__ */ __name(function(data, options2 = {}) {
        return Schema.resolve(data, schema, options2)[0];
      }, "schema");
      if (options.refs) {
        const refs = (0, import_cosmokit.valueMap)(options.refs, (options2) => new Schema(options2));
        const getRef = /* @__PURE__ */ __name((uid) => refs[uid], "getRef");
        for (const key in refs) {
          const options2 = refs[key];
          options2.sKey = getRef(options2.sKey);
          options2.inner = getRef(options2.inner);
          options2.list = options2.list && options2.list.map(getRef);
          options2.dict = options2.dict && (0, import_cosmokit.valueMap)(options2.dict, getRef);
        }
        return refs[options.uid];
      }
      Object.assign(schema, options);
      if (typeof schema.callback === "string") {
        try {
          schema.callback = new Function("return " + schema.callback)();
        } catch {
        }
      }
      Object.defineProperty(schema, "uid", { value: globalThis.__schemastery_index__++ });
      Object.setPrototypeOf(schema, Schema.prototype);
      schema.meta ||= {};
      schema.toString = schema.toString.bind(schema);
      return schema;
    }, "Schema");
    Schema.prototype = Object.create(Function.prototype);
    Schema.prototype[kSchema] = true;
    Object.defineProperty(Schema.prototype, "~standard", {
      get() {
        return {
          version: 1,
          vendor: "schemastery",
          validate: /* @__PURE__ */ __name((value) => {
            try {
              return { value: Schema.resolve(value, this, {})[0] };
            } catch (error) {
              if (ValidationError.is(error)) {
                return { issues: [{ message: error.message, path: error.options.path }] };
              }
              throw error;
            }
          }, "validate")
        };
      }
    });
    Schema.ValidationError = ValidationError;
    Schema.prototype.toJSON = /* @__PURE__ */ __name(function toJSON() {
      if (globalThis.__schemastery_refs__) {
        globalThis.__schemastery_refs__[this.uid] ??= JSON.parse(JSON.stringify({ ...this }));
        return this.uid;
      }
      globalThis.__schemastery_refs__ = { [this.uid]: { ...this } };
      globalThis.__schemastery_refs__[this.uid] = JSON.parse(JSON.stringify({ ...this }));
      const result = { uid: this.uid, refs: globalThis.__schemastery_refs__ };
      globalThis.__schemastery_refs__ = void 0;
      return result;
    }, "toJSON");
    Schema.prototype.set = /* @__PURE__ */ __name(function set(key, value) {
      this.dict[key] = value;
      return this;
    }, "set");
    Schema.prototype.push = /* @__PURE__ */ __name(function push(value) {
      this.list.push(value);
      return this;
    }, "push");
    function mergeDesc(original, messages) {
      const result = typeof original === "string" ? { "": original } : { ...original };
      for (const locale in messages) {
        const value = messages[locale];
        if (value?.$description || value?.$desc) {
          result[locale] = value.$description || value.$desc;
        } else if (typeof value === "string") {
          result[locale] = value;
        }
      }
      return result;
    }
    __name(mergeDesc, "mergeDesc");
    function getInner(value) {
      return value?.$value ?? value?.$inner;
    }
    __name(getInner, "getInner");
    function extractKeys(data) {
      return (0, import_cosmokit.filterKeys)(data ?? {}, (key) => !key.startsWith("$"));
    }
    __name(extractKeys, "extractKeys");
    Schema.prototype.i18n = /* @__PURE__ */ __name(function i18n(messages) {
      const schema = Schema(this);
      const desc = mergeDesc(schema.meta.description, messages);
      if (Object.keys(desc).length) schema.meta.description = desc;
      if (schema.dict) {
        schema.dict = (0, import_cosmokit.valueMap)(schema.dict, (inner, key) => {
          return inner.i18n((0, import_cosmokit.valueMap)(messages, (data) => getInner(data)?.[key] ?? data?.[key]));
        });
      }
      if (schema.list) {
        schema.list = schema.list.map((inner, index) => {
          return inner.i18n((0, import_cosmokit.valueMap)(messages, (data = {}) => {
            if (Array.isArray(getInner(data))) return getInner(data)[index];
            if (Array.isArray(data)) return data[index];
            return extractKeys(data);
          }));
        });
      }
      if (schema.inner) {
        schema.inner = schema.inner.i18n((0, import_cosmokit.valueMap)(messages, (data) => {
          if (getInner(data)) return getInner(data);
          return extractKeys(data);
        }));
      }
      if (schema.sKey) {
        schema.sKey = schema.sKey.i18n((0, import_cosmokit.valueMap)(messages, (data) => data?.$key));
      }
      return schema;
    }, "i18n");
    Schema.prototype.extra = /* @__PURE__ */ __name(function extra(key, value) {
      const schema = Schema(this);
      schema.meta = { ...schema.meta, [key]: value };
      return schema;
    }, "extra");
    for (const key of ["required", "disabled", "collapse", "hidden", "loose"]) {
      Object.assign(Schema.prototype, {
        [key](value = true) {
          const schema = Schema(this);
          schema.meta = { ...schema.meta, [key]: value };
          return schema;
        }
      });
    }
    Schema.prototype.deprecated = /* @__PURE__ */ __name(function deprecated() {
      const schema = Schema(this);
      schema.meta.badges ||= [];
      schema.meta.badges.push({ text: "deprecated", type: "danger" });
      return schema;
    }, "deprecated");
    Schema.prototype.experimental = /* @__PURE__ */ __name(function experimental() {
      const schema = Schema(this);
      schema.meta.badges ||= [];
      schema.meta.badges.push({ text: "experimental", type: "warning" });
      return schema;
    }, "experimental");
    Schema.prototype.pattern = /* @__PURE__ */ __name(function pattern(regexp) {
      const schema = Schema(this);
      const pattern2 = (0, import_cosmokit.pick)(regexp, ["source", "flags"]);
      schema.meta = { ...schema.meta, pattern: pattern2 };
      return schema;
    }, "pattern");
    Schema.prototype.simplify = /* @__PURE__ */ __name(function simplify(value) {
      if ((0, import_cosmokit.deepEqual)(value, this.meta.default, this.type === "dict")) return null;
      if ((0, import_cosmokit.isNullable)(value)) return value;
      if (this.type === "object" || this.type === "dict") {
        const result = {};
        for (const key in value) {
          const schema = this.type === "object" ? this.dict[key] : this.inner;
          const item = schema?.simplify(value[key]);
          if (this.type === "dict" || !(0, import_cosmokit.isNullable)(item)) result[key] = item;
        }
        if ((0, import_cosmokit.deepEqual)(result, this.meta.default, this.type === "dict")) return null;
        return result;
      } else if (this.type === "array" || this.type === "tuple") {
        const result = [];
        value.forEach((value2, index) => {
          const schema = this.type === "array" ? this.inner : this.list[index];
          const item = schema ? schema.simplify(value2) : value2;
          result.push(item);
        });
        return result;
      } else if (this.type === "intersect") {
        const result = {};
        for (const item of this.list) {
          Object.assign(result, item.simplify(value));
        }
        return result;
      } else if (this.type === "union") {
        for (const schema of this.list) {
          try {
            Schema.resolve(value, schema, {});
            return schema.simplify(value);
          } catch {
          }
        }
      }
      return value;
    }, "simplify");
    Schema.prototype.toString = /* @__PURE__ */ __name(function toString(inline) {
      return formatters[this.type]?.(this, inline) ?? `Schema<${this.type}>`;
    }, "toString");
    Schema.prototype.role = /* @__PURE__ */ __name(function role(role, extra2) {
      const schema = Schema(this);
      schema.meta = { ...schema.meta, role, extra: extra2 };
      return schema;
    }, "role");
    for (const key of ["default", "link", "comment", "description", "max", "min", "step"]) {
      Object.assign(Schema.prototype, {
        [key](value) {
          const schema = Schema(this);
          schema.meta = { ...schema.meta, [key]: value };
          return schema;
        }
      });
    }
    var resolvers = {};
    Schema.extend = /* @__PURE__ */ __name(function extend(type, resolve22) {
      resolvers[type] = resolve22;
    }, "extend");
    Schema.resolve = /* @__PURE__ */ __name(function resolve3(data, schema, options = {}, strict = false) {
      if (!schema) return [data];
      if (options.ignore?.(data, schema)) return [data];
      if ((0, import_cosmokit.isNullable)(data) && schema.type !== "lazy") {
        if (schema.meta.required) throw new ValidationError(`missing required value`, options);
        let current3 = schema;
        let fallback = schema.meta.default;
        while (current3?.type === "intersect" && (0, import_cosmokit.isNullable)(fallback)) {
          current3 = current3.list[0];
          fallback = current3?.meta.default;
        }
        if ((0, import_cosmokit.isNullable)(fallback)) return [data];
        data = (0, import_cosmokit.clone)(fallback);
      }
      const callback = resolvers[schema.type];
      if (!callback) throw new ValidationError(`unsupported type "${schema.type}"`, options);
      try {
        return callback(data, schema, options, strict);
      } catch (error) {
        if (!schema.meta.loose) throw error;
        return [schema.meta.default];
      }
    }, "resolve");
    Schema.from = /* @__PURE__ */ __name(function from(source) {
      if ((0, import_cosmokit.isNullable)(source)) {
        return Schema.any();
      } else if (["string", "number", "boolean"].includes(typeof source)) {
        return Schema.const(source).required();
      } else if (source[kSchema]) {
        return source;
      } else if (typeof source === "function") {
        switch (source) {
          case String:
            return Schema.string().required();
          case Number:
            return Schema.number().required();
          case Boolean:
            return Schema.boolean().required();
          case Function:
            return Schema.function().required();
          default:
            return Schema.is(source).required();
        }
      } else {
        throw new TypeError(`cannot infer schema from ${source}`);
      }
    }, "from");
    Schema.lazy = /* @__PURE__ */ __name(function lazy(builder) {
      const toJSON2 = /* @__PURE__ */ __name(() => {
        if (!schema.inner[kSchema]) {
          schema.inner = schema.builder();
          schema.inner.meta = { ...schema.meta, ...schema.inner.meta };
        }
        return schema.inner.toJSON();
      }, "toJSON");
      const schema = new Schema({ type: "lazy", builder, inner: { toJSON: toJSON2 } });
      return schema;
    }, "lazy");
    Schema.natural = /* @__PURE__ */ __name(function natural() {
      return Schema.number().step(1).min(0);
    }, "natural");
    Schema.percent = /* @__PURE__ */ __name(function percent() {
      return Schema.number().step(0.01).min(0).max(1).role("slider");
    }, "percent");
    Schema.date = /* @__PURE__ */ __name(function date2() {
      return Schema.union([
        Schema.is(Date),
        Schema.transform(Schema.string().role("datetime"), (value, options) => {
          const date22 = new Date(value);
          if (isNaN(+date22)) throw new ValidationError(`invalid date "${value}"`, options);
          return date22;
        }, true)
      ]);
    }, "date");
    Schema.regExp = /* @__PURE__ */ __name(function regExp(flag = "") {
      return Schema.union([
        Schema.is(RegExp),
        Schema.transform(Schema.string().role("regexp", { flag }), (value, options) => {
          try {
            return new RegExp(value, flag);
          } catch (e) {
            throw new ValidationError(e.message, options);
          }
        }, true)
      ]);
    }, "regExp");
    Schema.arrayBuffer = /* @__PURE__ */ __name(function arrayBuffer(encoding) {
      return Schema.union([
        Schema.is(ArrayBuffer),
        Schema.is(SharedArrayBuffer),
        Schema.transform(Schema.any(), (value, options) => {
          if (import_cosmokit.Binary.isSource(value)) return import_cosmokit.Binary.fromSource(value);
          throw new ValidationError(`expected ArrayBufferSource but got ${value}`, options);
        }, true),
        ...encoding ? [Schema.transform(Schema.string(), (value, options) => {
          try {
            return encoding === "base64" ? import_cosmokit.Binary.fromBase64(value) : import_cosmokit.Binary.fromHex(value);
          } catch (e) {
            throw new ValidationError(e.message, options);
          }
        }, true)] : []
      ]);
    }, "arrayBuffer");
    Schema.extend("lazy", (data, schema, options, strict) => {
      if (!schema.inner[kSchema]) {
        schema.inner = schema.builder();
        schema.inner.meta = { ...schema.meta, ...schema.inner.meta };
      }
      return Schema.resolve(data, schema.inner, options, strict);
    });
    Schema.extend("any", (data) => {
      return [data];
    });
    Schema.extend("never", (data, _, options) => {
      throw new ValidationError(`expected nullable but got ${data}`, options);
    });
    Schema.extend("const", (data, { value }, options) => {
      if ((0, import_cosmokit.deepEqual)(data, value)) return [value];
      throw new ValidationError(`expected ${value} but got ${data}`, options);
    });
    function checkWithinRange(data, meta, description, options, skipMin = false) {
      const { max = Infinity, min = -Infinity } = meta;
      if (data > max) throw new ValidationError(`expected ${description} <= ${max} but got ${data}`, options);
      if (data < min && !skipMin) throw new ValidationError(`expected ${description} >= ${min} but got ${data}`, options);
    }
    __name(checkWithinRange, "checkWithinRange");
    Schema.extend("string", (data, { meta }, options) => {
      if (typeof data !== "string") throw new ValidationError(`expected string but got ${data}`, options);
      if (meta.pattern) {
        const regexp = new RegExp(meta.pattern.source, meta.pattern.flags);
        if (!regexp.test(data)) throw new ValidationError(`expect string to match regexp ${regexp}`, options);
      }
      checkWithinRange(data.length, meta, "string length", options);
      return [data];
    });
    function decimalShift(data, digits) {
      const str = data.toString();
      if (str.includes("e")) return data * Math.pow(10, digits);
      const index = str.indexOf(".");
      if (index === -1) return data * Math.pow(10, digits);
      const frac = str.slice(index + 1);
      const integer2 = str.slice(0, index);
      if (frac.length <= digits) return +(integer2 + frac.padEnd(digits, "0"));
      return +(integer2 + frac.slice(0, digits) + "." + frac.slice(digits));
    }
    __name(decimalShift, "decimalShift");
    function isMultipleOf(data, min, step) {
      step = Math.abs(step);
      if (!/^\d+\.\d+$/.test(step.toString())) {
        return (data - min) % step === 0;
      }
      const index = step.toString().indexOf(".");
      const digits = step.toString().slice(index + 1).length;
      return Math.abs(decimalShift(data, digits) - decimalShift(min, digits)) % decimalShift(step, digits) === 0;
    }
    __name(isMultipleOf, "isMultipleOf");
    Schema.extend("number", (data, { meta }, options) => {
      if (typeof data !== "number") throw new ValidationError(`expected number but got ${data}`, options);
      checkWithinRange(data, meta, "number", options);
      const { step } = meta;
      if (step && !isMultipleOf(data, meta.min ?? 0, step)) {
        throw new ValidationError(`expected number multiple of ${step} but got ${data}`, options);
      }
      return [data];
    });
    Schema.extend("boolean", (data, _, options) => {
      if (typeof data === "boolean") return [data];
      throw new ValidationError(`expected boolean but got ${data}`, options);
    });
    Schema.extend("bitset", (data, { bits, meta }, options) => {
      let value = 0, keys = [];
      if (typeof data === "number") {
        value = data;
        for (const key in bits) {
          if (data & bits[key]) {
            keys.push(key);
          }
        }
      } else if (Array.isArray(data)) {
        keys = data;
        for (const key of keys) {
          if (typeof key !== "string") throw new ValidationError(`expected string but got ${key}`, options);
          if (key in bits) value |= bits[key];
        }
      } else {
        throw new ValidationError(`expected number or array but got ${data}`, options);
      }
      if (value === meta.default) return [value];
      return [value, keys];
    });
    Schema.extend("function", (data, _, options) => {
      if (typeof data === "function") return [data];
      throw new ValidationError(`expected function but got ${data}`, options);
    });
    Schema.extend("is", (data, { constructor }, options) => {
      if (typeof constructor === "function") {
        if (data instanceof constructor) return [data];
        throw new ValidationError(`expected ${constructor.name} but got ${data}`, options);
      } else {
        if ((0, import_cosmokit.isNullable)(data)) {
          throw new ValidationError(`expected ${constructor} but got ${data}`, options);
        }
        let prototype = Object.getPrototypeOf(data);
        while (prototype) {
          if (prototype.constructor?.name === constructor) return [data];
          prototype = Object.getPrototypeOf(prototype);
        }
        throw new ValidationError(`expected ${constructor} but got ${data}`, options);
      }
    });
    function property(data, key, schema, options) {
      try {
        const [value, adapted] = Schema.resolve(data[key], schema, {
          ...options,
          path: [...options.path || [], key]
        });
        if (adapted !== void 0) data[key] = adapted;
        return value;
      } catch (e) {
        if (!options?.autofix) throw e;
        delete data[key];
        return schema.meta.default;
      }
    }
    __name(property, "property");
    Schema.extend("array", (data, { inner, meta }, options) => {
      if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
      checkWithinRange(data.length, meta, "array length", options, !(0, import_cosmokit.isNullable)(inner.meta.default));
      return [data.map((_, index) => property(data, index, inner, options))];
    });
    Schema.extend("dict", (data, { inner, sKey }, options, strict) => {
      if (!(0, import_cosmokit.isPlainObject)(data)) throw new ValidationError(`expected object but got ${data}`, options);
      const result = {};
      for (const key in data) {
        let rKey;
        try {
          rKey = Schema.resolve(key, sKey, options)[0];
        } catch (error) {
          if (strict) continue;
          throw error;
        }
        result[rKey] = property(data, key, inner, options);
        data[rKey] = data[key];
        if (key !== rKey) delete data[key];
      }
      return [result];
    });
    Schema.extend("tuple", (data, { list }, options, strict) => {
      if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
      const result = list.map((inner, index) => property(data, index, inner, options));
      if (strict) return [result];
      result.push(...data.slice(list.length));
      return [result];
    });
    function merge(result, data) {
      for (const key in data) {
        if (key in result) continue;
        result[key] = data[key];
      }
    }
    __name(merge, "merge");
    Schema.extend("object", (data, { dict }, options, strict) => {
      if (!(0, import_cosmokit.isPlainObject)(data)) throw new ValidationError(`expected object but got ${data}`, options);
      const result = {};
      for (const key in dict) {
        const value = property(data, key, dict[key], options);
        if (!(0, import_cosmokit.isNullable)(value) || key in data) {
          result[key] = value;
        }
      }
      if (!strict) merge(result, data);
      return [result];
    });
    Schema.extend("union", (data, { list, toString: toString2 }, options, strict) => {
      const messages = [];
      for (const inner of list) {
        try {
          return Schema.resolve(data, inner, options, strict);
        } catch (error) {
          messages.push(error);
        }
      }
      throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
    });
    Schema.extend("intersect", (data, { list, toString: toString2 }, options, strict) => {
      if (!list.length) return [data];
      let result;
      for (const inner of list) {
        const value = Schema.resolve(data, inner, options, true)[0];
        if ((0, import_cosmokit.isNullable)(value)) continue;
        if ((0, import_cosmokit.isNullable)(result)) {
          result = value;
        } else if (typeof result !== typeof value) {
          throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
        } else if (typeof value === "object") {
          merge(result ??= {}, value);
        } else if (result !== value) {
          throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
        }
      }
      if (!strict && (0, import_cosmokit.isPlainObject)(data)) merge(result, data);
      return [result];
    });
    Schema.extend("transform", (data, { inner, callback, preserve }, options) => {
      const [result, adapted = data] = Schema.resolve(data, inner, options, true);
      if (preserve) {
        return [callback(result)];
      } else {
        return [callback(result), callback(adapted)];
      }
    });
    var formatters = {};
    function defineMethod(name2, keys, format) {
      formatters[name2] = format;
      Object.assign(Schema, {
        [name2](...args) {
          const schema = new Schema({ type: name2 });
          keys.forEach((key, index) => {
            switch (key) {
              case "sKey":
                schema.sKey = args[index] ?? Schema.string();
                break;
              case "inner":
                schema.inner = Schema.from(args[index]);
                break;
              case "list":
                schema.list = args[index].map(Schema.from);
                break;
              case "dict":
                schema.dict = (0, import_cosmokit.valueMap)(args[index], Schema.from);
                break;
              case "bits": {
                schema.bits = {};
                for (const key2 in args[index]) {
                  if (typeof args[index][key2] !== "number") continue;
                  schema.bits[key2] = args[index][key2];
                }
                break;
              }
              case "callback": {
                const callback = schema.callback = args[index];
                callback["toJSON"] ||= () => callback.toString();
                break;
              }
              case "constructor": {
                const constructor = schema.constructor = args[index];
                if (typeof constructor === "function") {
                  ;
                  constructor["toJSON"] ||= () => constructor["name"];
                }
                break;
              }
              default:
                schema[key] = args[index];
            }
          });
          if (name2 === "object" || name2 === "dict") {
            schema.meta.default = {};
          } else if (name2 === "array" || name2 === "tuple") {
            schema.meta.default = [];
          } else if (name2 === "bitset") {
            schema.meta.default = 0;
          }
          return schema;
        }
      });
    }
    __name(defineMethod, "defineMethod");
    defineMethod("is", ["constructor"], ({ constructor }) => {
      if (typeof constructor === "function") {
        return constructor.name;
      } else {
        return constructor;
      }
    });
    defineMethod("any", [], () => "any");
    defineMethod("never", [], () => "never");
    defineMethod("const", ["value"], ({ value }) => typeof value === "string" ? JSON.stringify(value) : value);
    defineMethod("string", [], () => "string");
    defineMethod("number", [], () => "number");
    defineMethod("boolean", [], () => "boolean");
    defineMethod("bitset", ["bits"], () => "bitset");
    defineMethod("function", [], () => "function");
    defineMethod("array", ["inner"], ({ inner }) => `${inner.toString(true)}[]`);
    defineMethod("dict", ["inner", "sKey"], ({ inner, sKey }) => `{ [key: ${sKey.toString()}]: ${inner.toString()} }`);
    defineMethod("tuple", ["list"], ({ list }) => `[${list.map((inner) => inner.toString()).join(", ")}]`);
    defineMethod("object", ["dict"], ({ dict }) => {
      if (Object.keys(dict).length === 0) return "{}";
      return `{ ${Object.entries(dict).map(([key, inner]) => {
        return `${key}${inner.meta.required ? "" : "?"}: ${inner.toString()}`;
      }).join(", ")} }`;
    });
    defineMethod("union", ["list"], ({ list }, inline) => {
      const result = list.map(({ toString: format }) => format()).join(" | ");
      return inline ? `(${result})` : result;
    });
    defineMethod("intersect", ["list"], ({ list }) => {
      return `${list.map((inner) => inner.toString(true)).join(" & ")}`;
    });
    defineMethod("transform", ["inner", "callback", "preserve"], ({ inner }, isInner) => inner.toString(isInner));
    module.exports = Schema;
  }
});

// packages/plugin/src/host/index.ts
init_lora_presets();

// packages/core/src/civitai-token.ts
init_config();
import fs8 from "node:fs";
import path8 from "node:path";
function tokenFile() {
  return path8.join(localAiRoot(), "workstation", "data", "secrets", "civitai-token.json");
}
function getCivitaiToken() {
  const file2 = tokenFile();
  if (fs8.existsSync(file2)) return String(JSON.parse(fs8.readFileSync(file2, "utf8")).token ?? "").trim();
  return (process.env.CIVITAI_TOKEN ?? "").trim();
}
function saveCivitaiToken(value) {
  if (typeof value !== "string" || value.length > 4096 || /[\r\n]/.test(value)) throw new Error("Token \u683C\u5F0F\u4E0D\u6B63\u786E");
  const file2 = tokenFile();
  fs8.mkdirSync(path8.dirname(file2), { recursive: true });
  const temp = file2 + ".tmp";
  fs8.writeFileSync(temp, JSON.stringify({ token: value.trim() }), { mode: 384 });
  fs8.renameSync(temp, file2);
}

// packages/core/src/models/lora-management.ts
init_loras();
init_lora_store();
import fs9 from "node:fs";
import path9 from "node:path";
function validate(body, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw Error("Expected an object");
  const allowed = ["name", "label", "kind", "trigger", "baseModels", "strengthHint", "note", "downloadUrl", "downloads"];
  if (Object.keys(body).some((key) => !allowed.includes(key))) throw Error("Unknown field");
  if (!partial && !validLoraName(body.name)) throw Error("Invalid LoRA name");
  for (const key of ["label", "trigger", "note", "downloadUrl"]) if (body[key] !== void 0 && (typeof body[key] !== "string" || body[key].length > 2e4)) throw Error(`Invalid ${key}`);
  if (body.kind !== void 0 && !["style", "character", "detail", "slider", "other"].includes(body.kind)) throw Error("Invalid kind");
  if (body.baseModels !== void 0 && (!Array.isArray(body.baseModels) || body.baseModels.some((v) => typeof v !== "string" || !v || v.length > 200))) throw Error("Invalid baseModels");
  if (body.strengthHint !== void 0 && (!body.strengthHint || !Number.isFinite(body.strengthHint.model) || !Number.isFinite(body.strengthHint.clip))) throw Error("Invalid strengthHint");
  if (body.downloads !== void 0 && (!Number.isSafeInteger(body.downloads) || body.downloads < 0)) throw Error("Invalid downloads");
  if (body.downloadUrl) {
    const url2 = new URL(body.downloadUrl);
    if (!["http:", "https:"].includes(url2.protocol)) throw Error("Invalid downloadUrl");
  }
}
function view(name2) {
  const entry = listLoras().find((item) => item.name === name2);
  if (!entry) throw Error("LoRA not found");
  const { compatibleWith: compatibleWith2, ...data } = entry;
  return data;
}
async function loraManage(request, pathname) {
  if (pathname !== "/loras" && !pathname.startsWith("/loras/")) return null;
  if (pathname === "/loras" && request.method === "GET") return null;
  const match = /^\/loras\/([^/]+)(\/preview)?$/.exec(pathname);
  try {
    if (pathname === "/loras/import-local" && request.method === "POST") {
      const body = await request.json();
      const candidates = [...localLoraFiles().keys()].filter((name3) => /\.safetensors$/i.test(name3) && !listLoras().some((item) => item.name === name3 && item.catalogued));
      if (body.scan === true) return Response.json({ ok: true, data: candidates });
      if (!Array.isArray(body.names) || body.names.some((name3) => !validLoraName(name3) || !candidates.includes(name3))) throw Error("Invalid local selection");
      changeLoraIndex((index) => {
        for (const name3 of body.names) {
          index.items[name3] = { name: name3, label: name3, baseModels: ["*"], source: "local", createdAt: (/* @__PURE__ */ new Date()).toISOString(), updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
          index.deleted = index.deleted.filter((n) => n !== name3);
        }
      });
      return Response.json({ ok: true, data: body.names.map(view) });
    }
    if (pathname === "/loras" && request.method === "POST") {
      const body = await request.json();
      validate(body);
      if (listLoras().some((item) => item.name === body.name && item.catalogued)) throw Error("LoRA already registered");
      if (!localLoraFiles().has(body.name) && !body.downloadUrl) throw Error("A local file or downloadUrl is required");
      changeLoraIndex((index) => {
        index.items[body.name] = { ...body, baseModels: body.baseModels ?? ["*"], source: body.downloadUrl ? "remote" : "local", createdAt: (/* @__PURE__ */ new Date()).toISOString(), updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
        index.deleted = index.deleted.filter((n) => n !== body.name);
      });
      return Response.json({ ok: true, data: view(body.name) });
    }
    if (!match) return null;
    const name2 = decodeURIComponent(match[1]);
    if (!validLoraName(name2)) throw Error("Invalid LoRA name");
    if (match[2] && request.method === "POST") {
      view(name2);
      const form = await request.formData();
      const file2 = form.get("file");
      if (form.get("remove") === "true") {
        changeLoraIndex((index) => {
          index.items[name2] = { ...view(name2), previewRemoved: true, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
        });
      } else {
        if (!(file2 instanceof File) || file2.size > 10 * 1024 * 1024 || !file2.size) throw Error("Invalid preview (max 10 MB)");
        const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" }[file2.type];
        if (!ext) throw Error("Unsupported image type");
        const bytes = new Uint8Array(await file2.arrayBuffer());
        const target = path9.join(loraDirs()[0], `${name2}.preview.${ext}`);
        const previous = fs9.existsSync(target) ? fs9.readFileSync(target) : null;
        let written = false;
        try {
          changeLoraIndex((index) => {
            atomicWrite(target, bytes);
            written = true;
            index.items[name2] = { ...view(name2), ...index.items[name2], previewExt: ext, previewRemoved: false, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
          });
        } catch (error) {
          if (written) {
            if (previous) atomicWrite(target, previous);
            else fs9.rmSync(target, { force: true });
          }
          throw error;
        }
      }
      return Response.json({ ok: true, data: view(name2) });
    }
    if (request.method === "PATCH" && !match[2]) {
      const body = await request.json();
      validate(body, true);
      if (body.name !== void 0 && body.name !== name2) throw Error("Name is immutable");
      changeLoraIndex((index) => {
        index.items[name2] = { ...view(name2), ...index.items[name2], ...body, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
      });
      return Response.json({ ok: true, data: view(name2) });
    }
    if (request.method === "DELETE" && !match[2]) {
      view(name2);
      const purge = new URL(request.url).searchParams.get("purge");
      if (purge !== null && !["true", "false"].includes(purge)) throw Error("Invalid purge");
      const moved = [];
      try {
        changeLoraIndex((index) => {
          if (purge === "true") for (const dir of loraDirs()) {
            const from = path9.join(dir, name2);
            if (!fs9.existsSync(from)) continue;
            if (!fs9.lstatSync(from).isFile()) throw Error("Unsafe file");
            const to = path9.join(loraDirs()[0], "_trash", `${Date.now()}-${moved.length}`, name2);
            fs9.mkdirSync(path9.dirname(to), { recursive: true });
            fs9.renameSync(from, to);
            moved.push({ from, to });
          }
          delete index.items[name2];
          index.deleted = [.../* @__PURE__ */ new Set([...index.deleted, name2])];
        });
      } catch (e) {
        for (const item of moved.reverse()) fs9.renameSync(item.to, item.from);
        throw e;
      }
      return Response.json({ ok: true, data: { name: name2, trash: moved.map((item) => item.to) } });
    }
    return null;
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}

// packages/core/src/comic/http.ts
init_comfy();
init_services();
import fs34 from "node:fs";
import path33 from "node:path";

// packages/core/src/comic/detail.ts
init_compile();
init_comfy();
init_jobs();
init_paths();
init_render();
init_spec();
init_takes();
init_validate();
init_views();
import fs32 from "node:fs";
import path31 from "node:path";
var THUMB_W = 420;
async function buildComicDetail(project, run5, assetBase = "/api/comic") {
  assetBase = assetBase.replace(/\/+$/, "");
  const view2 = resolveView(project, run5);
  const dir = view2.dir;
  const specPath = view2.specPath;
  const { spec } = loadSpec(specPath);
  const layout = loadLayout(specPath);
  const fixes = loadFixes(specPath);
  const lib = loadPromptLib();
  const report = validate2({ specPath });
  const runQuery = view2.run ? `&run=${encodeURIComponent(view2.run)}` : "";
  const asset2 = (rel, mtimeMs, variants = "") => `${assetBase}/${encodeURIComponent(project)}/assets?name=${encodeURIComponent(rel)}&v=${Math.round(mtimeMs)}${runQuery}${variants}`;
  const statOf = (file2) => fs32.existsSync(file2) ? fs32.statSync(file2) : null;
  const panels = spec.panels.map((panel) => {
    const file2 = panelFile(specPath, panel.id);
    const stat = statOf(file2);
    const gen = resolveGeneration(lib, spec, panel);
    return {
      id: panel.id,
      title: panel.title ?? "",
      scene: panel.scene,
      unfilled: Boolean(panel.unfilled),
      /*
       * 只回「这一格自己的种子」，不回继承来的全篇种子。
       * 回了继承值，界面就会把它当成「本格已有独立种子」显示出来，
       * 按保存时又会写死进 spec —— 继承关系就丢了。
       * 真正生效的种子在 compiled 里给。
       */
      seed: panel.seed ?? null,
      dialogue: panel.dialogue ?? [],
      persona: panel.persona ?? "",
      negative: panel.negative ?? "",
      /*
       * 生成方式：只回「这一格自己的覆盖」，继承来的值放在 resolved* 里。
       * 与上面的 seed 同一个理由 —— 回了继承值，界面会当成本格已有设置，
       * 保存时写死进 spec，「留空 = 继承」的语义就丢了。
       */
      mode: panel.mode ?? null,
      reference_panel: panel.reference_panel ?? "",
      denoise: panel.denoise ?? null,
      resolvedMode: gen.mode,
      resolvedDenoise: gen.denoise,
      generated: Boolean(stat),
      bytes: stat?.size ?? 0,
      mtime: stat ? stat.mtime.toISOString() : null,
      /* 数值型 mtime：界面要拿它跟成品页比「谁更新」，
         用来判断重跑分格后成品页是不是已经过期。字符串不便于比较大小。 */
      mtimeMs: stat ? stat.mtimeMs : null,
      image: stat ? asset2(`panels/${panel.id}.png`, stat.mtimeMs) : null,
      thumb: stat ? asset2(`panels/${panel.id}.png`, stat.mtimeMs, `&w=${THUMB_W}`) : null,
      fixed: fixes[panel.id] ?? null,
      /*
       * 历史版本（重跑前的旧图）。走同一个 assets 接口取图，
       * 相对路径就在项目目录内，assets 已有 resolve+startsWith 复核。
       */
      takes: listTakes(specPath, panel.id).map((t) => ({
        id: t.id,
        seed: t.seed,
        at: t.at,
        bytes: t.bytes,
        full: asset2(`panels/.takes/${panel.id}/${t.id}`, 0),
        thumb: asset2(`panels/.takes/${panel.id}/${t.id}`, 0, `&w=${THUMB_W}`)
      }))
    };
  });
  let compiled = [];
  try {
    compiled = compileAll(lib, spec, fixes).map(({ panel, compiled: c }) => ({
      id: panel.id,
      persona: c.persona,
      personaSource: c.personaSource,
      loras: c.loras ?? [],
      scene: c.scene,
      style: c.style,
      positive: c.positive,
      negative: c.negative,
      seed: c.seed
    }));
  } catch {
    compiled = [];
  }
  const pages = spec.pages.map((page) => {
    const rel = `pages/page_${String(page.page).padStart(2, "0")}.png`;
    const stat = statOf(path31.join(dir, rel));
    return {
      page: page.page,
      caption: page.caption ?? "",
      panels: page.panels,
      image: stat ? asset2(rel, stat.mtimeMs) : null,
      thumb: stat ? asset2(rel, stat.mtimeMs, `&w=${THUMB_W}`) : null,
      mtime: stat ? stat.mtime.toISOString() : null,
      mtimeMs: stat ? stat.mtimeMs : null
    };
  });
  const contactRel = "contact_sheet.png";
  const contactStat = statOf(path31.join(dir, contactRel));
  const alive = await comfyAlive();
  const stale = pagesStale(specPath);
  const baseDir = resolveView(project, null).dir;
  const coverFor = (runId, panelIds2) => {
    try {
      const runDir = path31.join(baseDir, "runs", runId);
      for (const pid of panelIds2) {
        const file2 = path31.join(runDir, "panels", `${pid}.png`);
        if (!fs32.existsSync(file2)) continue;
        const st = fs32.statSync(file2);
        const q = `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}&run=${encodeURIComponent(runId)}`;
        return {
          image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
          thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`
        };
      }
    } catch {
    }
    return null;
  };
  const panelIds = spec.panels.map((p) => p.id);
  const allRuns = listRuns(project);
  const matrix = [];
  const collect = (runId, root) => {
    for (const pid of panelIds) {
      const file2 = path31.join(root, "panels", `${pid}.png`);
      if (!fs32.existsSync(file2)) continue;
      const st = fs32.statSync(file2);
      const q = `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}` + (runId ? `&run=${encodeURIComponent(runId)}` : "");
      matrix.push({
        panelId: pid,
        runId,
        image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
        thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`,
        mtimeMs: st.mtimeMs
      });
    }
  };
  collect("", baseDir);
  for (const r of allRuns) collect(r.id, path31.join(baseDir, "runs", r.id));
  const baseCover = (() => {
    for (const pid of panelIds) {
      const file2 = path31.join(baseDir, "panels", `${pid}.png`);
      if (!fs32.existsSync(file2)) continue;
      const st = fs32.statSync(file2);
      const q = `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}`;
      return {
        image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
        thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`
      };
    }
    return null;
  })();
  const runs = allRuns.map((r) => ({
    ...r,
    cover: coverFor(r.id, panelIds)
  }));
  const baseSpec = JSON.parse(fs32.readFileSync(path31.join(baseDir, "comic.json"), "utf8"));
  const base3 = {
    ...countSpecDir(baseDir, baseSpec, ""),
    cover: baseCover
  };
  return {
    project,
    /** 当前视图：run=null 表示基准项目 */
    view: { project, run: view2.run, label: view2.label, dir },
    /** 这个项目的所有变体（含基准之外的组），供界面做切换 */
    runs,
    /** 基准项目的真实计数与封面（不随 ?run= 变化） */
    base: base3,
    /** 跨组矩阵：每格在每组里的图（只含有图的）。界面用来做「行=格、列=组」的视图。 */
    matrix,
    /** 基准确认用的封面（基准不在 runs 里，单独给） */
    baseCover,
    dir,
    spec,
    layout,
    fixes,
    validation: report,
    compiled,
    options: {
      characters: Object.keys(lib.character),
      styles: Object.keys(lib.style),
      /*
       * 风格串原文表。界面需要它才能在**保存之前**把「当前风格串」显示对 ——
       * 只给键名的话，界面只能去读服务端编译结果，而那是按已保存的
       * style_tag 算的，于是改下拉框时那个串不动，看起来像坏了。
       */
      styleStrings: lib.style,
      negatives: Object.keys(lib.negative),
      canvas: lib.canvas,
      sampling: lib.sampling,
      /** 人设提示词的默认原文：界面在 spec 未覆盖时把它显示在输入框里 */
      persona: {
        positive: lib._persona?.positive ?? "",
        negative: lib._persona?.negative ?? "",
        source: lib._persona?._source ?? ""
      },
      /**
       * LoRA：available = 库里声明「有哪些可选」；active = 当前实际生效的那组。
       * 界面照 available 列勾选项，并用 active 回显强度。
       */
      lora: {
        available: lib.lora?.available ?? [],
        // 本项目生效的那组（界面勾选后存进 comic.json）
        active: spec.loras ?? lib.model.lora ?? []
      }
    },
    panels,
    pages,
    /**
     * 成品页是否过期，以及是不是「因为改了 comic.json（对白框/标题/分页）」。
     * 界面用它决定提示语，别再自己比 mtime —— 两处判据必然分叉。
     */
    pagesStale: stale.stale,
    pagesStaleReason: stale.reason,
    pagesStaleKind: stale.stale ? stale.panelsAt !== null && stale.pagesAt !== null && stale.panelsAt > stale.pagesAt + 1e3 ? "panels" : "spec" : null,
    contactSheet: contactStat ? asset2(contactRel, contactStat.mtimeMs) : null,
    contactSheetThumb: contactStat ? asset2(contactRel, contactStat.mtimeMs, `&w=760`) : null,
    env: { comfyOnline: alive },
    runningJob: runningJob()
  };
}

// packages/core/src/comic/http.ts
init_drift();
init_jobs();
init_paths();
init_animate_audio();
init_animate();
init_project();
init_render();
init_spec();
init_takes();
init_validate();
init_views();

// packages/core/src/comic/thumb.ts
init_python();
import fs33 from "node:fs";
import path32 from "node:path";
import { spawnSync as spawnSync4 } from "node:child_process";
var THUMB_DIR = ".thumbs";
function ensureThumbnail(source, width) {
  const stat = fs33.statSync(source);
  const dir = path32.join(path32.dirname(source), "..", THUMB_DIR);
  fs33.mkdirSync(dir, { recursive: true });
  const base3 = path32.basename(source, path32.extname(source));
  const key = `${base3}-w${width}-${Math.round(stat.mtimeMs)}`;
  const dest = path32.join(dir, `${key}.png`);
  if (fs33.existsSync(dest)) {
    return { file: dest, width, height: 0 };
  }
  const python = resolvePython();
  const code = [
    "import sys",
    "from PIL import Image",
    "src, dst, w = sys.argv[1], sys.argv[2], int(sys.argv[3])",
    "im = Image.open(src).convert('RGB')",
    "h = max(1, round(im.height * w / im.width))",
    "im.resize((w, h), Image.LANCZOS).save(dst, optimize=True)",
    "print(im.width, im.height)"
  ].join("\n");
  const res = spawnSync4(python, ["-c", code, source, dest, String(width)], {
    encoding: "utf8",
    timeout: 6e4,
    windowsHide: true,
    env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" }
  });
  if (res.status !== 0 || !fs33.existsSync(dest)) {
    throw new Error(`\u751F\u6210\u7F29\u7565\u56FE\u5931\u8D25: ${res.stderr?.trim() || res.error?.message || "\u672A\u77E5\u9519\u8BEF"}`);
  }
  return { file: dest, width, height: 0 };
}

// packages/core/src/comic/http.ts
init_paths();
var ASSET_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4"
};
function fail(error, status = 400) {
  const message = error instanceof Error ? error.message : String(error);
  return Response.json({ error: message }, { status });
}
async function comicCollectionGet() {
  try {
    const lib = loadPromptLib();
    return Response.json({
      projects: listProjects(),
      options: {
        characters: Object.keys(lib.character),
        styles: Object.keys(lib.style),
        styleStrings: lib.style,
        negatives: Object.keys(lib.negative),
        canvas: lib.canvas
      }
    });
  } catch (error) {
    return fail(error, 500);
  }
}
async function comicCollectionPost(request) {
  try {
    const body = await request.json();
    if (String(body.action ?? "") !== "create") return Response.json({ error: "\u672A\u77E5\u64CD\u4F5C" }, { status: 400 });
    const project = createProject({
      name: String(body.name ?? ""),
      title: body.title == null ? void 0 : String(body.title),
      characterTag: String(body.characterTag ?? ""),
      styleTag: String(body.styleTag ?? ""),
      negativeTag: String(body.negativeTag ?? "panel"),
      panelCount: Number(body.panelCount ?? 8),
      seed: body.seed == null || body.seed === "" ? void 0 : Number(body.seed)
    });
    return Response.json({ project, projects: listProjects() });
  } catch (error) {
    return fail(error);
  }
}
async function comicProjectDelete(name2) {
  try {
    deleteProject(decodeURIComponent(name2));
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
async function comicProjectHead(name2) {
  try {
    const dir = assertProjectDir(decodeURIComponent(name2));
    return new Response(null, { status: fs34.existsSync(path33.join(dir, "comic.json")) ? 200 : 404 });
  } catch {
    return new Response(null, { status: 404 });
  }
}
async function comicProjectPut(request, name2) {
  try {
    const url2 = new URL(request.url);
    const view2 = resolveView(decodeURIComponent(name2), url2.searchParams.get("run"));
    const clearFix = url2.searchParams.get("clearFix");
    if (clearFix) {
      const { loadFixes: loadFixes2, saveFixes: saveFixes2 } = await Promise.resolve().then(() => (init_spec(), spec_exports));
      const fixes = loadFixes2(view2.specPath);
      if (fixes[clearFix]) {
        delete fixes[clearFix];
        saveFixes2(view2.specPath, fixes);
      }
      return Response.json({ ok: true, cleared: clearFix, file: view2.specPath });
    }
    const body = await request.json();
    if (body.action === "promoteTake" || body.action === "removeTake") {
      const panelId = String(body.panelId ?? "");
      const takeId = String(body.takeId ?? "");
      if (!panelId) return Response.json({ error: "\u7F3A\u5C11 panelId" }, { status: 400 });
      const known = new Set(loadSpec(view2.specPath).spec.panels.map((panel) => panel.id));
      if (!known.has(panelId)) return Response.json({ error: `\u6CA1\u6709\u8FD9\u4E00\u683C: ${panelId}` }, { status: 400 });
      if (body.action === "promoteTake") {
        const file2 = promoteTake(view2.specPath, panelId, takeId);
        return Response.json({ ok: true, adopted: takeId, panelId, file: file2 });
      }
      removeTake(view2.specPath, panelId, takeId);
      return Response.json({ ok: true, removed: takeId, panelId });
    }
    if (!body.spec || !Array.isArray(body.spec.panels)) {
      return Response.json({ error: "\u7F3A\u5C11 spec.panels" }, { status: 400 });
    }
    saveSpec(view2.dir, body.spec);
    return Response.json({ ok: true, file: view2.specPath, savedAt: (/* @__PURE__ */ new Date()).toISOString() });
  } catch (error) {
    return fail(error);
  }
}
async function comicDetailGet(request, name2, assetBase = "/api/comic") {
  try {
    const project = decodeURIComponent(name2);
    const run5 = new URL(request.url).searchParams.get("run");
    return Response.json(await buildComicDetail(project, run5, assetBase));
  } catch (error) {
    return fail(error, 404);
  }
}
async function comicPreviewPost(request, name2) {
  try {
    const project = decodeURIComponent(name2);
    const run5 = new URL(request.url).searchParams.get("run");
    const view2 = resolveView(project, run5);
    const body = await request.json();
    const panelId = String(body.panelId ?? "");
    const { spec } = loadSpec(view2.specPath);
    if (!panelId || !spec.panels.some((panel) => panel.id === panelId)) {
      return Response.json({ error: `\u6CA1\u6709\u8FD9\u4E00\u683C: ${panelId}` }, { status: 400 });
    }
    const result = await previewPanel({
      project,
      run: view2.run,
      panelId,
      dialogue: sanitizeDialogue(body.dialogue)
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}
async function comicExportGet(request, name2) {
  try {
    const project = decodeURIComponent(name2);
    const params = new URL(request.url).searchParams;
    const view2 = resolveView(project, params.get("run"));
    const result = exportZip({
      project,
      run: view2.run,
      includePanels: params.get("panels") === "1",
      includeSpec: params.get("spec") === "1"
    });
    const data = fs34.readFileSync(result.file);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Length": String(data.length),
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="${result.downloadName}"`,
        "X-Export-Pages": String(result.pages),
        "X-Export-Bytes": String(result.bytes),
        "X-Export-Recomposed": result.recomposed ? "1" : "0"
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message.includes("\u8FD8\u6CA1\u6709\u6210\u54C1\u9875") ? 409 : 400;
    return Response.json({ error: message }, { status });
  }
}
async function comicExportHead(request, name2) {
  try {
    const run5 = new URL(request.url).searchParams.get("run");
    const view2 = resolveView(decodeURIComponent(name2), run5);
    const exportsDir = path33.join(view2.dir, "exports");
    const files = fs34.existsSync(exportsDir) ? fs34.readdirSync(exportsDir).filter((file2) => file2.endsWith(".zip")) : [];
    return new Response(null, { status: 200, headers: { "X-Export-Count": String(files.length) } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
async function comicAssetsGet(request, name2) {
  try {
    const params = new URL(request.url).searchParams;
    const view2 = resolveView(decodeURIComponent(name2), params.get("run"));
    const rel = params.get("name") ?? "";
    const ext = path33.extname(rel).toLowerCase();
    if (!ASSET_TYPES[ext]) return new Response("\u4E0D\u652F\u6301\u7684\u6587\u4EF6\u7C7B\u578B", { status: 400 });
    if (ext === ".mp4" && !rel.replace(/\\/g, "/").startsWith("animate/")) {
      return new Response("\u53EA\u5141\u8BB8\u9884\u89C8 animate/ \u4E0B\u7684\u89C6\u9891", { status: 400 });
    }
    const abs = path33.resolve(view2.dir, rel);
    const root = path33.resolve(view2.dir);
    if (abs !== root && !abs.startsWith(root + path33.sep)) return new Response("\u8DEF\u5F84\u8D8A\u754C", { status: 400 });
    if (!fs34.existsSync(abs) || !fs34.statSync(abs).isFile()) return new Response("\u627E\u4E0D\u5230\u6587\u4EF6", { status: 404 });
    let served = abs;
    const want = Number(params.get("w") ?? 0);
    if (ext !== ".mp4" && Number.isFinite(want) && want >= 64 && want <= 1024) {
      try {
        served = ensureThumbnail(abs, Math.round(want)).file;
      } catch {
        served = abs;
      }
    }
    const data = fs34.readFileSync(served);
    const stat = fs34.statSync(served);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": ASSET_TYPES[ext] ?? "application/octet-stream",
        "Content-Length": String(data.length),
        "Cache-Control": "no-cache",
        ETag: `"${stat.mtimeMs.toString(36)}-${data.length.toString(36)}"`
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(message, { status: 400 });
  }
}
async function comicRunsGet(name2) {
  try {
    const project = decodeURIComponent(name2);
    assertProjectDir(project);
    return Response.json({ runs: listRuns(project) });
  } catch (error) {
    return fail(error, 404);
  }
}
async function comicRunsPost(request, name2) {
  try {
    const project = decodeURIComponent(name2);
    assertProjectDir(project);
    const body = await request.json();
    const styles = Array.isArray(body.styles) ? body.styles.map((item) => String(item)).filter(Boolean) : [];
    const runs = createRuns({
      project,
      styles,
      presetIds: Array.isArray(body.presetIds) ? body.presetIds.map(String) : void 0,
      sourceRun: typeof body.sourceRun === "string" ? body.sourceRun : null,
      copyCurrent: body.copyCurrent === true,
      copyScenes: body.copyScenes === void 0 ? true : Boolean(body.copyScenes),
      reshuffleSeed: Boolean(body.reshuffleSeed),
      titlePrefix: body.titlePrefix == null ? void 0 : String(body.titlePrefix)
    });
    return Response.json({ runs, all: listRuns(project) });
  } catch (error) {
    return fail(error);
  }
}
async function comicRunGet(name2, run5) {
  try {
    const view2 = resolveView(decodeURIComponent(name2), decodeURIComponent(run5));
    const layout = JSON.parse(fs34.readFileSync(path33.join(view2.dir, "layout.json"), "utf8"));
    return Response.json({ run: view2.run, dir: view2.dir, layout });
  } catch (error) {
    return fail(error, 404);
  }
}
async function comicRunPut(request, name2, run5) {
  try {
    const view2 = resolveView(decodeURIComponent(name2), decodeURIComponent(run5));
    const body = await request.json();
    if (!body.spec || !Array.isArray(body.spec.panels)) {
      return Response.json({ error: "\u7F3A\u5C11 spec.panels" }, { status: 400 });
    }
    saveSpec(view2.dir, body.spec);
    return Response.json({ ok: true, file: view2.specPath, savedAt: (/* @__PURE__ */ new Date()).toISOString() });
  } catch (error) {
    return fail(error);
  }
}
async function comicRunDelete(name2, run5) {
  try {
    deleteRun(decodeURIComponent(name2), decodeURIComponent(run5));
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
async function comicJobsGet(request) {
  const project = new URL(request.url).searchParams.get("project");
  const jobs3 = listJobs2().filter((job) => !project || job.project === project);
  return Response.json({ jobs: jobs3 });
}
var ASYNC_ACTIONS = ["generate", "compose", "contact"];
async function comicJobsPost(request) {
  try {
    const body = await request.json();
    const project = String(body.project ?? "");
    const action = String(body.action ?? "");
    const view2 = resolveView(project, body.run == null || body.run === "" ? null : String(body.run));
    if (action === "validate") return Response.json({ sync: true, validation: validate2({ specPath: view2.specPath }) });
    if (action === "drift") {
      const minPct = body.minPct == null ? 5 : Number(body.minPct);
      return Response.json({ sync: true, drift: drift(view2.specPath, { minPct }) });
    }
    if (!ASYNC_ACTIONS.includes(action)) return Response.json({ error: `\u672A\u77E5\u52A8\u4F5C: ${action}` }, { status: 400 });
    if (action === "generate") {
      const report = validate2({ specPath: view2.specPath });
      if (!report.ok) {
        return Response.json(
          { error: `\u6821\u9A8C\u672A\u901A\u8FC7\uFF0C\u5148\u4FEE\u597D\u518D\u51FA\u56FE\uFF1A
${report.errors.join("\n")}`, validation: report },
          { status: 400 }
        );
      }
      if (!await comfyAlive()) await ensureService("comfyui");
    }
    const { spec } = loadSpec(view2.specPath);
    const only = Array.isArray(body.only) ? body.only.map((item) => String(item)).filter((id) => spec.panels.some((panel) => panel.id === id)) : [];
    const { job } = startJob({
      project: view2.run ? `${project} / ${view2.run}` : project,
      specPath: view2.specPath,
      action,
      only,
      force: Boolean(body.force),
      reshuffleSeed: Boolean(body.reshuffleSeed)
    });
    return Response.json({ job });
  } catch (error) {
    if (error instanceof GpuBusyError) {
      const failure = failureOf(error);
      return Response.json(failure.body, { status: failure.status });
    }
    const status = error instanceof BusyError ? 409 : 400;
    return fail(error, status);
  }
}
function comicJobGet(id) {
  const job = getJob(id);
  if (!job) return Response.json({ error: "\u627E\u4E0D\u5230\u4F5C\u4E1A" }, { status: 404 });
  return Response.json({ job });
}
function comicJobDelete(id) {
  const ok = cancelJob(id);
  const job = getJob(id);
  if (!job) return Response.json({ error: "\u627E\u4E0D\u5230\u4F5C\u4E1A" }, { status: 404 });
  return Response.json({ ok, job });
}
function comicJobStream(request, id) {
  const initial = getJob(id);
  if (!initial) return Response.json({ error: "\u627E\u4E0D\u5230\u4F5C\u4E1A" }, { status: 404 });
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      let finished = false;
      let timer2 = null;
      let lastSignature = "";
      const stopTimer = () => {
        if (timer2) clearInterval(timer2);
        timer2 = null;
      };
      const enqueue = (chunk) => {
        if (finished) return false;
        try {
          controller.enqueue(encoder.encode(chunk));
          return true;
        } catch {
          finished = true;
          stopTimer();
          return false;
        }
      };
      const send3 = (event, data) => enqueue(`event: ${event}
data: ${JSON.stringify(data)}

`);
      const close = () => {
        try {
          controller.close();
        } catch {
        }
      };
      const finish2 = (job) => {
        if (finished) return;
        stopTimer();
        send3("end", { job });
        setTimeout(() => {
          finished = true;
          close();
        }, 0);
      };
      const tick2 = () => {
        const job = getJob(id);
        if (!job) {
          finish2({ ...initial, status: "failed", error: "\u4F5C\u4E1A\u8BB0\u5F55\u5DF2\u88AB\u56DE\u6536" });
          return;
        }
        const signature = `${job.status}|${job.events.length}|${job.progress.done}/${job.progress.total}`;
        if (signature !== lastSignature) {
          lastSignature = signature;
          if (!send3("job", job)) return;
        }
        if (job.status !== "running" && job.status !== "cancelling") finish2(job);
      };
      timer2 = setInterval(tick2, 1e3);
      tick2();
      request.signal.addEventListener("abort", () => {
        if (finished) return;
        finished = true;
        stopTimer();
        close();
      });
    }
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    }
  });
}
var ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
var EXT_OK = /* @__PURE__ */ new Set([".png", ".jpg", ".jpeg", ".webp"]);
var MAX_BYTES = 32 * 1024 * 1024;
function deriveId(filename) {
  const stem = path33.basename(filename, path33.extname(filename));
  const cleaned = stem.toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32);
  return cleaned || `ref_${Date.now().toString(36)}`;
}
async function comicReferencePost(request, name2) {
  try {
    const view2 = resolveView(decodeURIComponent(name2), null);
    const { spec } = loadSpec(view2.specPath);
    const ctype = request.headers.get("content-type") ?? "";
    let bytes;
    let ext;
    let rawName = "";
    let idWanted = "";
    let label = "";
    if (ctype.includes("multipart/form-data")) {
      let form;
      try {
        form = await request.formData();
      } catch {
        return Response.json({ error: "\u8868\u5355\u89E3\u6790\u5931\u8D25" }, { status: 400 });
      }
      const file2 = form.get("image");
      if (!(file2 instanceof File)) return Response.json({ error: "\u7F3A\u5C11 image \u6587\u4EF6" }, { status: 400 });
      if (file2.size === 0) return Response.json({ error: "\u6587\u4EF6\u662F\u7A7A\u7684" }, { status: 400 });
      if (file2.size > MAX_BYTES) {
        return Response.json(
          { error: `\u6587\u4EF6 ${(file2.size / 1024 / 1024).toFixed(1)} MB \u8D85\u8FC7 ${MAX_BYTES / 1024 / 1024} MB \u4E0A\u9650` },
          { status: 400 }
        );
      }
      rawName = file2.name || "upload";
      ext = path33.extname(rawName).toLowerCase();
      if (!ext) {
        const mime = file2.type;
        ext = mime === "image/jpeg" ? ".jpg" : mime === "image/webp" ? ".webp" : ".png";
      }
      idWanted = String(form.get("id") ?? "").trim();
      label = String(form.get("label") ?? "").trim();
      bytes = Buffer.from(await file2.arrayBuffer());
    } else {
      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({ error: "\u8BF7\u6C42\u4F53\u65E2\u4E0D\u662F multipart \u4E5F\u4E0D\u662F\u5408\u6CD5 JSON" }, { status: 400 });
      }
      const src = String(body.path ?? "").trim();
      if (!src) return Response.json({ error: "\u7F3A\u5C11 path\uFF08\u672C\u673A\u56FE\u7247\u8DEF\u5F84\uFF09" }, { status: 400 });
      if (!fs34.existsSync(src) || !fs34.statSync(src).isFile()) {
        return Response.json({ error: `\u627E\u4E0D\u5230\u8FD9\u4E2A\u6587\u4EF6\uFF1A${src}` }, { status: 400 });
      }
      ext = path33.extname(src).toLowerCase();
      rawName = path33.basename(src);
      idWanted = String(body.id ?? "").trim();
      label = String(body.label ?? "").trim();
      bytes = fs34.readFileSync(src);
    }
    if (!EXT_OK.has(ext)) {
      return Response.json({ error: `\u4E0D\u652F\u6301\u7684\u683C\u5F0F ${ext || "\uFF08\u672A\u77E5\uFF09"}\uFF0C\u53EA\u63A5\u53D7 ${[...EXT_OK].join(" / ")}` }, { status: 400 });
    }
    const head8 = bytes.subarray(0, 8);
    const isPng = head8.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && bytes.length > 33 && bytes.subarray(12, 16).toString("ascii") === "IHDR";
    const isJpg = bytes[0] === 255 && bytes[1] === 216 && bytes.length > 128 && bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217;
    const isWebp = bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP" && bytes.length > 30;
    if (!isPng && !isJpg && !isWebp) {
      return Response.json(
        { error: "\u8FD9\u4E2A\u6587\u4EF6\u7684\u5185\u5BB9\u4E0D\u50CF\u662F\u5B8C\u6574\u7684 PNG / JPEG / WebP\uFF08\u53EF\u80FD\u662F\u622A\u65AD\u7684\u3001\u6216\u6269\u5C55\u540D\u4E0D\u5BF9\uFF09" },
        { status: 400 }
      );
    }
    const id = idWanted || deriveId(rawName);
    if (!ID_RE.test(id)) {
      return Response.json({ error: `\u5F15\u7528\u540D "${id}" \u4E0D\u5408\u6CD5\uFF0C\u53EA\u80FD\u7528\u5B57\u6BCD\u6570\u5B57\u4E0B\u5212\u7EBF\u77ED\u6A2A\uFF08\u226432 \u5B57\uFF09` }, { status: 400 });
    }
    if ((spec.references ?? []).some((item) => item.id === id)) {
      return Response.json({ error: `\u5F15\u7528\u540D "${id}" \u5DF2\u5B58\u5728\uFF0C\u6362\u4E00\u4E2A\u6216\u5148\u5220\u6389` }, { status: 409 });
    }
    const dir = path33.join(specDir(view2.specPath), "references");
    fs34.mkdirSync(dir, { recursive: true });
    const rel = `references/${id}${ext}`;
    const dest = path33.join(specDir(view2.specPath), rel);
    fs34.writeFileSync(dest, bytes);
    let staged = false;
    let stageError = "";
    try {
      await comfyUploadImage(dest);
      staged = true;
    } catch (error) {
      stageError = error instanceof Error ? error.message : String(error);
    }
    try {
      saveSpec(view2.dir, {
        ...spec,
        references: [...spec.references ?? [], { id, file: rel, label: label || id }]
      });
    } catch (error) {
      fs34.rmSync(dest, { force: true });
      throw error;
    }
    return Response.json({
      reference: { id, file: rel, label: label || id },
      staged,
      stageError,
      bytes: bytes.length,
      references: loadSpec(view2.specPath).spec.references ?? []
    });
  } catch (error) {
    return fail(error);
  }
}
async function comicReferenceDelete(request, name2) {
  try {
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const view2 = resolveView(decodeURIComponent(name2), null);
    const { spec } = loadSpec(view2.specPath);
    const hit = (spec.references ?? []).find((item) => item.id === id);
    if (!hit) return Response.json({ error: `\u6CA1\u6709\u767B\u8BB0\u8FC7 "${id}"` }, { status: 404 });
    const file2 = path33.join(specDir(view2.specPath), hit.file);
    if (fs34.existsSync(file2)) fs34.rmSync(file2, { force: true });
    const next = { ...spec, references: (spec.references ?? []).filter((item) => item.id !== id) };
    saveSpec(view2.dir, next);
    return Response.json({ removed: id, references: next.references });
  } catch (error) {
    return fail(error);
  }
}
var DIALOGUE_KEYS = ["kind", "at", "size", "tail", "tail_from", "tail_width", "no_tail", "no_fill", "text", "zh", "lead"];
var KINDS = /* @__PURE__ */ new Set(["speech", "thought", "narration"]);
async function comicAnimateGet(request, name2) {
  try {
    const run5 = new URL(request.url).searchParams.get("run");
    const view2 = resolveView(decodeURIComponent(name2), run5);
    const { spec } = loadSpec(view2.specPath);
    const config = loadAnimateConfig(view2.project, view2.run);
    const panels = spec.panels.map((panel) => {
      const file2 = panelFile(view2.specPath, panel.id);
      const exists = fs34.existsSync(file2);
      const videoSec = config.panels[panel.id]?.seconds ?? config.seconds;
      return {
        id: panel.id,
        title: panel.title ?? panel.id,
        ready: exists,
        imageRel: exists ? path33.relative(view2.dir, file2).replace(/\\/g, "/") : null,
        override: config.panels[panel.id] ?? null,
        audio: panelAudioSummary(view2.project, panel.id, videoSec)
      };
    });
    const animateDir = path33.join(view2.dir, "animate");
    const book = path33.join(animateDir, "animate.mp4");
    return Response.json({
      project: view2.project,
      run: view2.run,
      title: spec.title ?? view2.label,
      dir: view2.dir,
      config,
      panels,
      video: fs34.existsSync(book) ? { file: "animate/animate.mp4", mtimeMs: fs34.statSync(book).mtimeMs } : null
    });
  } catch (error) {
    return fail(error, 404);
  }
}
async function comicAnimatePut(request, name2) {
  try {
    const run5 = new URL(request.url).searchParams.get("run");
    const body = await request.json();
    const config = saveAnimateConfig(decodeURIComponent(name2), body, run5);
    return Response.json({ ok: true, config });
  } catch (error) {
    return fail(error);
  }
}
function pair(value) {
  if (!Array.isArray(value) || value.length !== 2) return void 0;
  const out = value.map(Number);
  if (!out.every((item) => Number.isFinite(item))) return void 0;
  return [Math.min(1, Math.max(0, out[0])), Math.min(1, Math.max(0, out[1]))];
}
function sanitizeDialogue(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 12).map((raw) => {
    const src = raw ?? {};
    const out = {};
    for (const key of DIALOGUE_KEYS) {
      if (!(key in src)) continue;
      const value = src[key];
      if (key === "text" || key === "zh") out[key] = String(value ?? "").slice(0, 500);
      else if (key === "at" || key === "size" || key === "tail" || key === "tail_from") {
        const point = pair(value);
        if (point) out[key] = point;
      } else if (key === "no_tail" || key === "no_fill") out[key] = Boolean(value);
      else if (key === "tail_width") {
        const n = Number(value);
        if (Number.isFinite(n) && n > 0) out[key] = Math.min(0.5, Math.max(4e-3, n));
      } else if (key === "kind") out[key] = KINDS.has(String(value)) ? String(value) : "speech";
      else if (key === "lead") {
        const n = Number(value);
        if (Number.isFinite(n)) out[key] = n;
      }
    }
    if (typeof out.text !== "string") out.text = "";
    return out;
  });
}

// packages/plugin/src/host/comic-route.ts
var ASSET_BASE = "/dsh-local/ws/comic";
async function nodeToRequest(req) {
  const method = String(req.method ?? "GET");
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : String(value));
  }
  const href = new URL(req.url ?? "/", "http://127.0.0.1").href;
  if (method === "GET" || method === "HEAD") return new Request(href, { method, headers });
  let body;
  if (typeof req.body === "string") body = Buffer.from(req.body);
  else if (Buffer.isBuffer(req.body)) body = req.body;
  else if (req.body && typeof req.body === "object") {
    if (!headers.get("content-type")) headers.set("content-type", "application/json");
    body = Buffer.from(JSON.stringify(req.body));
  } else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    body = Buffer.concat(chunks);
  } else {
    body = Buffer.alloc(0);
  }
  return new Request(href, { method, headers, body });
}
async function writeWebResponse(req, res, response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === "transfer-encoding") return;
    res.setHeader(key, value);
  });
  if (!response.body) {
    res.end();
    return;
  }
  const type = response.headers.get("content-type") ?? "";
  if (type.includes("text/event-stream")) {
    if (typeof res.flushHeaders === "function") res.flushHeaders();
    const reader = response.body.getReader();
    const abort = () => {
      void reader.cancel();
    };
    req.on?.("close", abort);
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
        if (typeof res.flush === "function") res.flush();
      }
    } finally {
      req.off?.("close", abort);
      res.end();
    }
    return;
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  res.setHeader("content-length", bytes.length);
  res.end(bytes);
}
async function handleComic(req, res, path53) {
  if (path53 !== "/comic" && !path53.startsWith("/comic/")) return false;
  const request = await nodeToRequest(req);
  const method = String(req.method ?? "GET");
  let response;
  if (path53 === "/comic" && method === "GET") response = await comicCollectionGet();
  else if (path53 === "/comic" && method === "POST") response = await comicCollectionPost(request);
  else if (path53 === "/comic/jobs" && method === "GET") response = await comicJobsGet(request);
  else if (path53 === "/comic/jobs" && method === "POST") response = await comicJobsPost(request);
  else {
    const stream = /^\/comic\/jobs\/([\w-]+)\/stream$/.exec(path53);
    const job = /^\/comic\/jobs\/([\w-]+)$/.exec(path53);
    const runs = /^\/comic\/([^/]+)\/runs$/.exec(path53);
    const run5 = /^\/comic\/([^/]+)\/runs\/([^/]+)$/.exec(path53);
    const detail = /^\/comic\/([^/]+)\/detail$/.exec(path53);
    const animate = /^\/comic\/([^/]+)\/animate$/.exec(path53);
    const preview = /^\/comic\/([^/]+)\/preview$/.exec(path53);
    const exp = /^\/comic\/([^/]+)\/export$/.exec(path53);
    const reference = /^\/comic\/([^/]+)\/reference$/.exec(path53);
    const assets = /^\/comic\/([^/]+)\/assets$/.exec(path53);
    const project = /^\/comic\/([^/]+)$/.exec(path53);
    if (stream && method === "GET") response = comicJobStream(request, stream[1]);
    else if (job && method === "GET") response = comicJobGet(job[1]);
    else if (job && method === "DELETE") response = comicJobDelete(job[1]);
    else if (runs && method === "GET") response = await comicRunsGet(runs[1]);
    else if (runs && method === "POST") response = await comicRunsPost(request, runs[1]);
    else if (run5 && method === "GET") response = await comicRunGet(run5[1], run5[2]);
    else if (run5 && method === "PUT") response = await comicRunPut(request, run5[1], run5[2]);
    else if (run5 && method === "DELETE") response = await comicRunDelete(run5[1], run5[2]);
    else if (detail && method === "GET") response = await comicDetailGet(request, detail[1], ASSET_BASE);
    else if (animate && method === "GET") response = await comicAnimateGet(request, animate[1]);
    else if (animate && method === "PUT") response = await comicAnimatePut(request, animate[1]);
    else if (preview && method === "POST") response = await comicPreviewPost(request, preview[1]);
    else if (exp && method === "GET") response = await comicExportGet(request, exp[1]);
    else if (exp && method === "HEAD") response = await comicExportHead(request, exp[1]);
    else if (reference && method === "POST") response = await comicReferencePost(request, reference[1]);
    else if (reference && method === "DELETE") response = await comicReferenceDelete(request, reference[1]);
    else if (assets && method === "GET") response = await comicAssetsGet(request, assets[1]);
    else if (project && method === "PUT") response = await comicProjectPut(request, project[1]);
    else if (project && method === "DELETE") response = await comicProjectDelete(project[1]);
    else if (project && method === "HEAD") response = await comicProjectHead(project[1]);
    else response = Response.json({ ok: false, error: "not found", path: path53 }, { status: 404 });
  }
  await writeWebResponse(req, res, response);
  return true;
}

// packages/plugin/src/host/index.ts
import { spawn as spawn7 } from "node:child_process";
import path52 from "node:path";
import { basename, join as joinPath, resolve as resolve2, sep as sep2 } from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";
import fs55 from "node:fs";

// packages/plugin/src/host/output-directory.ts
import fs35 from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
function findOutputDirectory(candidates, rootDirectory, isDirectory = (directory) => {
  try {
    return fs35.statSync(directory).isDirectory();
  } catch {
    return false;
  }
}) {
  const root = resolve(rootDirectory);
  const inside = (directory) => {
    const rel = relative(root, directory);
    return !isAbsolute(rel) && rel !== ".." && !rel.startsWith(`..${sep}`);
  };
  const paths = candidates.filter(Boolean).map((candidate) => resolve(candidate)).filter(inside);
  for (const directory of paths) if (isDirectory(directory)) return directory;
  for (const directory of paths) {
    let current3 = directory;
    while (inside(current3)) {
      if (isDirectory(current3)) return current3;
      if (current3 === root) break;
      const parent = dirname(current3);
      if (parent === current3) break;
      current3 = parent;
    }
  }
  return null;
}

// packages/plugin/src/host/index.ts
var import_schemastery = __toESM(require_lib2(), 1);
import os4 from "node:os";

// packages/core/src/index.ts
init_config();
init_paths2();

// packages/core/src/doctor.ts
init_config();
init_paths2();
import fs37 from "node:fs";
import path35 from "node:path";

// packages/core/src/models/catalog.ts
init_config();
import fs36 from "node:fs";
import path34 from "node:path";
function catalogFile() {
  return path34.join(localAiRoot(), "scripts", "comic", "catalog.json");
}
function modelsRoot() {
  return path34.join(localAiRoot(), "models");
}
function loadCatalog() {
  try {
    const raw = JSON.parse(fs36.readFileSync(catalogFile(), "utf8"));
    if (!Array.isArray(raw.items)) return [];
    return raw.items.filter((item) => {
      if (!item || typeof item !== "object") return false;
      const value = item;
      return typeof value.id === "string" && typeof value.label === "string" && typeof value.target === "string" && Array.isArray(value.urls);
    }).map((item) => ({
      ...item,
      bytes: Number(item.bytes) || 0,
      sha256: String(item.sha256 ?? ""),
      urls: item.urls.map(String)
    }));
  } catch {
    return [];
  }
}
function targetPath(item) {
  const root = path34.resolve(modelsRoot());
  const target = path34.resolve(root, item.target);
  if (target !== root && !target.startsWith(root + path34.sep)) {
    throw new Error(`catalog \u76EE\u6807\u8D8A\u754C\uFF1A${item.target}`);
  }
  return target;
}
function catalogView() {
  return loadCatalog().map((item) => {
    let target = "";
    try {
      target = targetPath(item);
    } catch {
      return { ...item, status: "missing", targetPath: "", actualBytes: 0 };
    }
    let actualBytes = 0;
    let status = "missing";
    if (fs36.existsSync(target)) {
      try {
        actualBytes = fs36.statSync(target).size;
        status = actualBytes === item.bytes || item.bytes <= 0 && actualBytes > 0 ? "installed" : "partial";
      } catch {
        status = "missing";
      }
    } else if (fs36.existsSync(`${target}.part`)) {
      status = "partial";
      try {
        actualBytes = fs36.statSync(`${target}.part`).size;
      } catch {
        actualBytes = 0;
      }
    }
    return { ...item, status, targetPath: target, actualBytes };
  });
}
function itemById(id) {
  return loadCatalog().find((item) => item.id === id) ?? null;
}

// packages/core/src/doctor.ts
init_proc();
init_env();
async function runDoctor() {
  const loaded2 = currentSettings();
  const settings = loaded2.settings;
  const checks = [];
  checks.push({
    id: "node",
    label: "Node",
    level: Number(process.versions.node.split(".")[0]) >= 22 ? "ok" : "warn",
    detail: `${process.version} \xB7 ${process.platform} \xB7 ${process.arch}`,
    fix: "\u9884\u89C8\u7248\u8981\u6C42 Node ^22.19 \u6216 >=24"
  });
  checks.push({
    id: "config",
    label: "\u914D\u7F6E\u6587\u4EF6",
    level: loaded2.exists ? "ok" : "warn",
    detail: loaded2.exists ? loaded2.file : `\u4E0D\u5B58\u5728\uFF0C\u4F7F\u7528\u9ED8\u8BA4\u503C\uFF1A${loaded2.file}`,
    fix: "\u590D\u5236 config.example.json \u4E3A config.json"
  });
  checks.push({
    id: "root",
    label: "\u6839\u76EE\u5F55",
    level: fs37.existsSync(settings.root) ? "ok" : "error",
    detail: settings.root,
    fix: "\u5728\u8BBE\u7F6E\u9875\u6539\u6B63 root\uFF0C\u6216\u521B\u5EFA\u8BE5\u76EE\u5F55"
  });
  for (const [key, dir] of [
    ["models", path35.join(settings.root, "models")],
    ["tools", path35.join(settings.root, "tools")],
    ["projects", path35.join(settings.root, "projects")]
  ]) {
    checks.push({
      id: `dir-${key}`,
      label: `${key} \u76EE\u5F55`,
      level: fs37.existsSync(dir) ? "ok" : "warn",
      detail: dir,
      fix: key === "projects" ? "\u9996\u6B21\u751F\u6210\u65F6\u4F1A\u81EA\u52A8\u521B\u5EFA" : "\u68C0\u67E5 root \u662F\u5426\u6307\u5411 Local_AI"
    });
  }
  const ffmpeg = ffmpegPath(settings.root);
  const ffmpegBundled = path35.join(settings.root, "tools", "ffmpeg", "bin", "ffmpeg.exe");
  checks.push({
    id: "ffmpeg",
    label: "ffmpeg",
    level: fs37.existsSync(ffmpegBundled) ? "ok" : "warn",
    detail: fs37.existsSync(ffmpegBundled) ? ffmpegBundled : `${ffmpeg}\uFF08\u8D70 PATH\uFF09`,
    fix: "\u628A ffmpeg.exe / ffprobe.exe \u653E\u5230 tools/ffmpeg/bin \u5373\u53EF\u5185\u805A\uFF0C\u5426\u5219\u4F9D\u8D56 PATH"
  });
  const pythons = [
    ["ComfyUI", PATHS.comfyPython || resolveUserPython()],
    ["IndexTTS", PATHS.indexPython],
    ["RVC", PATHS.rvcPython],
    ["GPT-SoVITS", PATHS.gptsovitsPython]
  ];
  for (const [label, file2] of pythons) {
    checks.push({
      id: `python-${label}`,
      label: `${label} Python`,
      level: !file2 ? "warn" : fs37.existsSync(file2) ? "ok" : "error",
      detail: file2 || "\u81EA\u52A8\u63A2\u6D4B\u672A\u627E\u5230",
      fix: "\u88C5\u597D\u5BF9\u5E94\u73AF\u5883\uFF08\u6216\u8BBE COMFY_PYTHON / RVC_PYTHON / GPTSOVITS_PYTHON \u73AF\u5883\u53D8\u91CF\uFF09"
    });
  }
  const catalog = catalogView();
  const installed = catalog.filter((item) => item.status === "installed").length;
  const missingRequired = catalog.filter((item) => item.required && item.status !== "installed");
  checks.push({
    id: "catalog",
    label: "\u6743\u91CD\u76EE\u5F55",
    level: !catalog.length ? "warn" : missingRequired.length ? "error" : "ok",
    detail: catalog.length ? `${installed}/${catalog.length} \u5DF2\u5B89\u88C5${missingRequired.length ? `\uFF1B\u7F3A ${missingRequired.map((item) => item.label).join("\u3001")}` : ""}` : "\u6CA1\u6709 scripts/comic/catalog.json",
    fix: "\u6253\u5F00\u300C\u6A21\u578B\u300D\u9875\u4E0B\u8F7D\uFF0C\u6216\u6309 catalog \u7684 source \u624B\u52A8\u653E\u7F6E"
  });
  if (loaded2.issues.length) {
    for (const issue of loaded2.issues) {
      checks.push({
        id: `config-${issue.field}`,
        label: `\u914D\u7F6E\uFF1A${issue.field}`,
        level: issue.level,
        detail: issue.message,
        fix: "\u5728\u8BBE\u7F6E\u9875\u4FEE\u6B63\u540E\u4FDD\u5B58"
      });
    }
  }
  const services = configuredServices();
  for (const [id, item] of Object.entries(services)) {
    const listening = item.enabled ? await portOpen(item.port) : false;
    checks.push({
      id: `port-${id}`,
      label: `\u7AEF\u53E3 ${id}`,
      level: item.enabled ? "ok" : "warn",
      detail: `${item.port} \xB7 ${item.enabled ? listening ? "\u6B63\u5728\u76D1\u542C" : "\u7A7A\u95F2" : "\u5DF2\u7981\u7528"}`,
      fix: item.enabled ? void 0 : "\u9700\u8981\u65F6\u5728\u8BBE\u7F6E\u9875\u542F\u7528"
    });
  }
  const summary = checks.reduce(
    (acc, item) => {
      acc[item.level]++;
      return acc;
    },
    { ok: 0, warn: 0, error: 0 }
  );
  return { generatedAt: (/* @__PURE__ */ new Date()).toISOString(), summary, checks };
}

// packages/core/src/review.ts
init_paths2();
init_store();
import fs39 from "fs";
import path37 from "path";

// packages/core/src/voices.ts
init_paths2();
import fs38 from "fs";
import path36 from "path";
var NAME_RE = /^[\p{L}\p{N}_-]+$/u;
function assertCharacterName(name2) {
  if (!NAME_RE.test(name2) || name2.startsWith("_") || name2.includes("..")) {
    throw new Error("\u89D2\u8272\u540D\u53EA\u80FD\u5305\u542B\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u548C\u77ED\u6A2A\u7EBF");
  }
}
function voiceDir(name2) {
  assertCharacterName(name2);
  return path36.join(PATHS.voices, name2);
}
function parseBuild(text) {
  const map = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (match) map[match[1]] = match[2].trim();
  }
  const num2 = (key) => {
    if (map[key] == null || map[key] === "") return null;
    const value = Number(map[key]);
    return Number.isFinite(value) ? value : null;
  };
  return {
    f0Lo: num2("f0_lo"),
    f0Hi: num2("f0_hi"),
    lang: map.lang === "JA" ? "JA" : "ZH"
  };
}
function formatBuild(config) {
  return `f0_lo=${config.f0Lo ?? ""}
f0_hi=${config.f0Hi ?? ""}
lang=${config.lang}
`;
}
function readBuild(name2) {
  const file2 = path36.join(voiceDir(name2), "build.txt");
  if (!fs38.existsSync(file2)) return { f0Lo: null, f0Hi: null, lang: "ZH" };
  return parseBuild(fs38.readFileSync(file2, "utf8"));
}
function writeBuild(name2, config) {
  const dir = voiceDir(name2);
  fs38.mkdirSync(dir, { recursive: true });
  fs38.writeFileSync(path36.join(dir, "build.txt"), formatBuild(config), "utf8");
}
function readPersona(name2) {
  const file2 = path36.join(voiceDir(name2), "persona.txt");
  if (!fs38.existsSync(file2)) return "";
  return fs38.readFileSync(file2, "utf8");
}
function listVoices() {
  if (!fs38.existsSync(PATHS.voices)) return [];
  return fs38.readdirSync(PATHS.voices, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith("_") && !entry.name.startsWith(".")).map((entry) => {
    const dir = path36.join(PATHS.voices, entry.name);
    const build = readBuild(entry.name);
    const ref = path36.join(dir, "ref.wav");
    const raw = path36.join(dir, "train_raw");
    const rawCount = fs38.existsSync(raw) ? fs38.readdirSync(raw).filter((name2) => name2.toLowerCase().endsWith(".wav")).length : 0;
    const weight = path36.join(PATHS.rvcWeights, `${entry.name}.pth`);
    return {
      name: entry.name,
      lang: build.lang,
      f0Lo: build.f0Lo,
      f0Hi: build.f0Hi,
      hasRef: fs38.existsSync(ref),
      rawCount,
      hasModel: fs38.existsSync(weight),
      persona: readPersona(entry.name)
    };
  });
}
function ensureCharacterDefaults() {
  const saki = path36.join(PATHS.voices, "saki");
  if (!fs38.existsSync(saki)) return;
  const build = path36.join(saki, "build.txt");
  if (!fs38.existsSync(build)) {
    writeBuild("saki", { f0Lo: 165, f0Hi: 420, lang: "ZH" });
  }
  const persona = path36.join(saki, "persona.txt");
  if (!fs38.existsSync(persona)) fs38.writeFileSync(persona, "", "utf8");
}
function ensureCharacterDir(name2, build) {
  const dir = voiceDir(name2);
  fs38.mkdirSync(path36.join(dir, "train_raw"), { recursive: true });
  const persona = path36.join(dir, "persona.txt");
  if (!fs38.existsSync(persona)) fs38.writeFileSync(persona, "", "utf8");
  const existing = fs38.existsSync(path36.join(dir, "build.txt")) ? readBuild(name2) : { f0Lo: null, f0Hi: null, lang: "ZH" };
  writeBuild(name2, {
    f0Lo: build.f0Lo,
    f0Hi: build.f0Hi,
    lang: existing.lang
  });
  return dir;
}

// packages/core/src/review.ts
function safeName(name2) {
  if (!name2 || name2 !== path37.basename(name2) || name2.includes("..")) throw new Error("\u975E\u6CD5\u7247\u6BB5\u540D");
  return name2;
}
function copyClip(batchDir, bucket, name2, destDir) {
  const src = path37.join(batchDir, "slices", bucket, safeName(name2));
  if (!fs39.existsSync(src)) throw new Error(`\u627E\u4E0D\u5230\u7247\u6BB5 ${name2}`);
  let destName = name2;
  if (fs39.existsSync(path37.join(destDir, destName))) {
    destName = `${path37.basename(batchDir)}_${name2}`;
  }
  fs39.copyFileSync(src, path37.join(destDir, destName));
  return { src, dest: path37.join(destDir, destName) };
}
function pickAuto(files) {
  const ranked = files.map((file2) => ({ file: file2, size: fs39.statSync(file2).size })).sort((a, b) => b.size - a.size);
  return ranked.length > 5 ? ranked[5].file : null;
}
async function continueCharacter(id, body) {
  const job = readJob(id);
  if (!job || job.type !== "character") throw new Error("\u4E0D\u662F\u89D2\u8272\u6784\u5EFA\u4F5C\u4E1A");
  if (job.status !== "awaiting_review") throw new Error("\u5F53\u524D\u4E0D\u5728\u8BD5\u542C\u6B65\u9AA4");
  const manifest = job.output?.manifest;
  if (!manifest) throw new Error("\u6CA1\u6709\u5207\u7247\u6E05\u5355");
  const character = String(job.input.character);
  const batchDir = String(job.input.batchDir);
  const trainRaw = path37.join(voiceDir(character), "train_raw");
  fs39.mkdirSync(trainRaw, { recursive: true });
  const passed = new Map(manifest.passed.map((clip) => [clip.name, clip]));
  const rejected = new Map(manifest.rejectedPitch.map((clip) => [clip.name, clip]));
  const selected = [];
  for (const name2 of body.keep ?? []) {
    const clip = passed.get(safeName(name2));
    if (!clip) throw new Error(`\u4E3B\u5217\u8868\u6CA1\u6709 ${name2}`);
    selected.push({ clip, bucket: "passed" });
  }
  for (const name2 of body.restore ?? []) {
    const clip = rejected.get(safeName(name2));
    if (!clip) throw new Error(`\u97F3\u9AD8\u4E0D\u7B26\u5217\u8868\u6CA1\u6709 ${name2}`);
    selected.push({ clip, bucket: "rejected_pitch" });
  }
  const copied = [];
  for (const item of selected) {
    copied.push(copyClip(batchDir, item.bucket, item.clip.name, trainRaw).dest);
  }
  const refPath = path37.join(voiceDir(character), "ref.wav");
  const hadRef = fs39.existsSync(refPath) && fs39.statSync(refPath).size > 0;
  if (body.ref) {
    const match = selected.find((item) => item.clip.name === body.ref);
    if (!match) throw new Error("\u53C2\u8003\u97F3\u5FC5\u987B\u662F\u8FD9\u6B21\u7559\u4E0B\u7684\u7247\u6BB5");
    const src = path37.join(batchDir, "slices", match.bucket, safeName(body.ref));
    fs39.copyFileSync(src, refPath);
  } else if (!hadRef) {
    const auto = pickAuto(copied);
    if (!auto) throw new Error("\u7559\u4E0B\u7684\u65B0\u7247\u6BB5\u5C11\u4E8E 6 \u6761\uFF0C\u8BF7\u6307\u5B9A\u4E00\u6761\u53C2\u8003\u97F3");
    fs39.copyFileSync(auto, refPath);
  }
  const existingWavs = fs39.readdirSync(trainRaw).filter((name2) => name2.toLowerCase().endsWith(".wav"));
  if (!existingWavs.length) throw new Error("\u6CA1\u6709\u53EF\u8BAD\u7EC3\u7684\u5E72\u58F0");
  const seconds = (manifest.existingSec || 0) + selected.reduce((sum, item) => sum + item.clip.seconds, 0);
  await updateJob(id, (current3) => ({
    ...current3,
    status: "queued",
    phase: "train",
    waitReason: void 0,
    output: {
      ...current3.output ?? {},
      added: selected.map((item) => item.clip.name),
      trainSeconds: seconds,
      short: seconds < 300
    }
  }));
  return { seconds, short: seconds < 300, count: existingWavs.length };
}
function mediaFile(jobId, kind, name2) {
  const job = readJob(jobId);
  if (!job) throw new Error("\u4F5C\u4E1A\u4E0D\u5B58\u5728");
  const safe = safeName(name2);
  if (kind === "output") {
    const candidates = [path37.join(jobDir(job), "output", safe)];
    const stored = typeof job.output?.dir === "string" ? job.output.dir : "";
    if (stored) candidates.push(path37.join(stored, safe));
    const hit = candidates.find((file2) => fs39.existsSync(file2));
    return hit ?? candidates[0];
  }
  if (kind === "passed" || kind === "rejected_pitch") {
    return path37.join(String(job.input.batchDir), "slices", kind, safe);
  }
  throw new Error("\u672A\u77E5\u6587\u4EF6\u7C7B\u578B");
}

// packages/core/src/runners.ts
init_models();
init_loras();
init_animate_audio();
init_animate_interp();
init_bgm();
init_animate();
init_animate_subtitle();
init_animate_audio();
init_paths();
import { spawnSync as spawnSync5 } from "child_process";
import fs41 from "fs";
import path39 from "path";

// packages/core/src/comfy.ts
init_comfy_cancellation();
init_services();
import fs40 from "fs";
import path38 from "path";
async function comfyPrompt(prompt, signal) {
  signal.throwIfAborted();
  const baseUrl = serviceUrl("comfyui");
  const res = await submitRequest(baseUrl, JSON.stringify({ prompt, client_id: "local-ai-workstation" }));
  const body = await res.json();
  if (!res.ok || !body.prompt_id) {
    throw new Error(`ComfyUI \u62D2\u7EDD\u4E86\u5DE5\u4F5C\u6D41: ${JSON.stringify(body.error ?? body.node_errors ?? body)}`);
  }
  rememberPrompt(signal, body.prompt_id, baseUrl);
  return body.prompt_id;
}
async function comfyInterrupt(signal) {
  await cancelOwnedPrompts(signal);
}
async function comfyWait2(promptId, signal) {
  return observeComfy(signal, async () => {
    const started = Date.now();
    while (Date.now() - started < 60 * 60 * 1e3) {
      if (signal.aborted) {
        await comfyInterrupt(signal);
        throw new DOMException("Aborted", "AbortError");
      }
      const res = await fetch(`${serviceUrl("comfyui")}/history/${promptId}`, { signal });
      const data = await res.json();
      const item = data[promptId];
      if (item?.status?.status_str === "error") {
        throw new Error(`ComfyUI \u6267\u884C\u5931\u8D25: ${JSON.stringify(item.status.messages ?? item.status)}`);
      }
      if (item?.status?.status_str === "success" || item?.outputs && Object.keys(item.outputs).length > 0 && item.status?.status_str !== "error") {
        if (item.status?.status_str === "success" || hasFiles(item.outputs)) return item.outputs ?? {};
      }
      await new Promise((resolve3) => setTimeout(resolve3, 1500));
    }
    throw new Error("ComfyUI \u7B49\u5F85\u7ED3\u679C\u8D85\u65F6");
  });
}
function hasFiles(outputs) {
  return collectOutputs2(outputs ?? {}).length > 0;
}
async function comfyDownload2(file2, dest, signal) {
  return observeComfy(signal, async () => {
    const params = new URLSearchParams({
      filename: file2.filename,
      subfolder: file2.subfolder ?? "",
      type: file2.type ?? "output"
    });
    const res = await fetch(`${serviceUrl("comfyui")}/view?${params}`, { signal });
    if (!res.ok) throw new Error(`\u4E0B\u8F7D ComfyUI \u6587\u4EF6\u5931\u8D25: ${file2.filename}`);
    const buf = Buffer.from(await res.arrayBuffer());
    fs40.mkdirSync(path38.dirname(dest), { recursive: true });
    signal?.throwIfAborted();
    fs40.writeFileSync(dest, buf);
  });
}
async function comfyUploadImage2(filePath, signal) {
  const bytes = fs40.readFileSync(filePath);
  const body = new FormData();
  body.append("image", new Blob([new Uint8Array(bytes)]), path38.basename(filePath));
  body.append("overwrite", "true");
  const res = await fetch(`${serviceUrl("comfyui")}/upload/image`, { method: "POST", body, signal });
  const data = await res.json();
  if (!res.ok || !data.name) throw new Error("\u4E0A\u4F20\u56FE\u7247\u5230 ComfyUI \u5931\u8D25");
  return data.name;
}
function modelPrompt(input) {
  return {
    "1": {
      class_type: "LoadImage",
      inputs: { image: input.imageName, upload: "image" }
    },
    "3": {
      class_type: "TripoSGLocalRun",
      inputs: {
        image: ["1", 0],
        seed: input.seed,
        steps: 50,
        guidance_scale: 7,
        faces: input.faces
      }
    },
    "5": {
      class_type: "SaveGLB",
      inputs: { mesh: ["3", 0], filename_prefix: "3d/workstation" }
    }
  };
}
function collectOutputs2(outputs) {
  const files = [];
  for (const node of Object.values(outputs ?? {})) {
    for (const value of Object.values(node)) {
      if (!Array.isArray(value)) continue;
      for (const item of value) {
        if (item && typeof item === "object" && "filename" in item) {
          files.push(item);
        }
      }
    }
  }
  return files;
}

// packages/core/src/runners.ts
init_comfy();
init_spec();
init_paths2();
init_proc();
init_services();
init_store();
var MOTION_SCRIPT = () => path39.join(localAiRoot(), "tools", "comic-motion", "make_motion.py");
var MOTION_MODEL = () => path39.join(localAiRoot(), "models", "comic-motion", "dav2-small");
var motionPythonCache = null;
function resolveMotionPython() {
  if (motionPythonCache) return motionPythonCache;
  const tried = [];
  const candidates = [PATHS.comfyPython, ...pythonCandidates()].filter(Boolean);
  for (const exe2 of candidates) {
    if (exe2.includes(":") && !fs41.existsSync(exe2)) continue;
    tried.push(exe2);
    const probe = spawnSync5(exe2, ["-c", "import torch, transformers, PIL, numpy"], {
      encoding: "utf8",
      timeout: 6e4,
      windowsHide: true
    });
    if (probe.status === 0) {
      motionPythonCache = exe2;
      return exe2;
    }
  }
  throw new Error(`\u627E\u4E0D\u5230\u5E26 torch/transformers \u7684 Python\u3002\u8BD5\u8FC7\uFF1A${tried.join(", ")}`);
}
function motionEnv() {
  const env = { ...process.env };
  const ffmpegDir2 = path39.dirname(ffmpegExe());
  const pathKey = process.platform === "win32" ? "Path" : "PATH";
  env[pathKey] = [ffmpegDir2, env[pathKey] ?? env.PATH ?? ""].filter(Boolean).join(path39.delimiter);
  env.FFMPEG_PATH = ffmpegExe();
  env.COMIC_MOTION_MODEL = MOTION_MODEL();
  env.PYTHONUTF8 = "1";
  env.PYTHONUNBUFFERED = "1";
  return env;
}
function panelParams(id, defaults, overrides) {
  const over = overrides[id] ?? {};
  return {
    seconds: Number.isFinite(Number(over.seconds)) ? Number(over.seconds) : defaults.seconds,
    strength: Number.isFinite(Number(over.strength)) ? Number(over.strength) : defaults.strength,
    zoom: Number.isFinite(Number(over.zoom)) ? Number(over.zoom) : defaults.zoom,
    motion: over.motion ? normalizeMotion(over.motion) : defaults.motion,
    ease: over.ease ? normalizeEase(over.ease) : defaults.ease,
    dof: Number.isFinite(Number(over.dof)) ? Math.max(0, Math.min(1, Number(over.dof))) : defaults.dof,
    handheld: Number.isFinite(Number(over.handheld)) ? Math.max(0, Math.min(1, Number(over.handheld))) : defaults.handheld
  };
}
function num(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
function hashCode(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(31, h) + text.charCodeAt(i) | 0;
  return h;
}
function randomSeed2() {
  return Math.floor(Math.random() * 2 ** 32);
}
async function throwIfAborted(signal) {
  if (signal.aborted) throw new Cancelled();
}
async function runImage(job, signal) {
  await ensureService("comfyui");
  await throwIfAborted(signal);
  const seed = job.input.seed == null || job.input.seed === "" ? randomSeed2() : num(job.input.seed, randomSeed2());
  const width = num(job.input.width, 896);
  const height = num(job.input.height, 1152);
  const mode = String(job.input.mode ?? "t2i");
  const denoise = job.input.denoise == null || job.input.denoise === "" ? void 0 : num(job.input.denoise, 0.55);
  const lib = loadPromptLib();
  if (job.input.modelVersion) {
    const m = resolveModel({ model: { version: String(job.input.modelVersion) } });
    lib.model = m;
    lib.sampling = { ...lib.sampling, ...m.sampling };
  }
  lib.canvas = { ...lib.canvas, width, height };
  const loras = job.input.loras?.filter((l) => l.enabled !== false);
  const catalog = listLoras();
  for (const l of loras ?? []) {
    const a = catalog.find((a2) => a2.name === l.name);
    if (!a?.present || lib.model.version && !a.compatibleWith(lib.model.version)) throw Error("LoRA \u7F3A\u5931\u6216\u4E0E\u5E95\u6A21\u4E0D\u517C\u5BB9\uFF1A" + l.name);
  }
  const graphOpts = { mode, denoise, loras };
  const reference = String(job.input.reference ?? "").trim();
  const mask = String(job.input.mask ?? "").trim();
  if (mode === "img2img" || mode === "inpaint" || mode === "edit") {
    if (!reference) throw new Error(`${mode} \u9700\u8981\u53C2\u8003\u56FE\uFF0C\u4F46\u8FD9\u4E2A\u4F5C\u4E1A\u6CA1\u6709 reference`);
    if (!fs41.existsSync(reference)) throw new Error(`\u627E\u4E0D\u5230\u53C2\u8003\u56FE\uFF1A${reference}`);
    graphOpts.inputImage = await comfyUploadImage2(reference, signal);
  }
  if (mode === "inpaint") {
    if (!mask) throw new Error("inpaint \u9700\u8981\u906E\u7F69\u56FE\uFF0C\u4F46\u8FD9\u4E2A\u4F5C\u4E1A\u6CA1\u6709 mask");
    if (!fs41.existsSync(mask)) throw new Error(`\u627E\u4E0D\u5230\u906E\u7F69\u56FE\uFF1A${mask}`);
    graphOpts.maskImage = await comfyUploadImage2(mask, signal);
  }
  appendLog(job.id, `${mode} seed=${seed} ${width}x${height}${denoise != null ? ` denoise=${denoise}` : ""}`);
  const promptId = await comfyPrompt(
    apiGraph(
      lib,
      [String(job.input.positive ?? ""), ...(loras ?? []).map((l) => l.trigger).filter(Boolean)].join(", "),
      String(job.input.negative ?? ""),
      seed,
      graphOpts
    ),
    signal
  );
  const outputs = await comfyWait2(promptId, signal);
  const files = collectOutputs2(outputs);
  if (!files.length) throw new Error("ComfyUI \u6CA1\u6709\u8FD4\u56DE\u56FE\u7247");
  const saved = [];
  const dir = path39.join(jobWorkDir(job.id), "output");
  for (const [index, file2] of files.entries()) {
    const ext = path39.extname(file2.filename) || ".png";
    const name2 = `image-${index}${ext}`;
    await comfyDownload2(file2, path39.join(dir, name2), signal);
    saved.push(name2);
  }
  await updateJob(job.id, (current3) => ({
    ...current3,
    status: "succeeded",
    output: { files: saved, seed, width, height }
  }));
}
async function runModel(job, signal) {
  await ensureService("comfyui");
  await throwIfAborted(signal);
  const source = String(job.input.imagePath ?? "");
  if (!fs41.existsSync(source)) throw new Error("\u627E\u4E0D\u5230\u8F93\u5165\u56FE\u7247");
  const seed = job.input.seed == null || job.input.seed === "" ? randomSeed2() : num(job.input.seed, randomSeed2());
  const faces = num(job.input.faces, 16e3);
  appendLog(job.id, `\u5EFA\u6A21 seed=${seed} faces=${faces}`);
  const uploaded = await comfyUploadImage2(source, signal);
  const promptId = await comfyPrompt(modelPrompt({ imageName: uploaded, seed, faces }), signal);
  const outputs = await comfyWait2(promptId, signal);
  const files = collectOutputs2(outputs).filter((file2) => file2.filename.toLowerCase().endsWith(".glb"));
  const picked = files[0] ?? collectOutputs2(outputs)[0];
  if (!picked) throw new Error("ComfyUI \u6CA1\u6709\u8FD4\u56DE GLB");
  const dest = path39.join(jobWorkDir(job.id), "output", "model.glb");
  await comfyDownload2(picked, dest, signal);
  if (!fs41.existsSync(dest)) throw new Error("GLB \u4E0B\u8F7D\u5931\u8D25");
  await updateJob(job.id, (current3) => ({
    ...current3,
    status: "succeeded",
    output: { files: ["model.glb"], seed, faces }
  }));
}
async function runTts(job, signal) {
  const character = String(job.input.character ?? "");
  const lang = job.input.lang === "JA" ? "JA" : "ZH";
  const text = String(job.input.text ?? "").trim();
  const ref = path39.join(voiceDir(character), "ref.wav");
  if (!text) throw new Error("\u6587\u7A3F\u662F\u7A7A\u7684");
  if (!fs41.existsSync(ref)) throw new Error(`\u627E\u4E0D\u5230\u53C2\u8003\u97F3 ${ref}`);
  await ensureService("indextts-worker", { lang });
  await throwIfAborted(signal);
  const outDir = path39.join(jobWorkDir(job.id), "output");
  fs41.mkdirSync(outDir, { recursive: true });
  const out = path39.join(outDir, "speech.wav");
  appendLog(job.id, `\u5FF5\u7A3F ${character} ${lang}`);
  const res = await fetch("http://127.0.0.1:7861/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ref, text, out, lang }),
    signal
  });
  const body = await res.text();
  appendLog(job.id, body);
  if (!res.ok) throw new Error(body || "IndexTTS \u5408\u6210\u5931\u8D25");
  if (!fs41.existsSync(out)) throw new Error("\u6CA1\u6709\u751F\u6210 wav");
  await updateJob(job.id, (current3) => ({
    ...current3,
    status: "succeeded",
    output: { files: ["speech.wav"], character, lang }
  }));
}
async function runCharacterPrepare(job, signal) {
  await ensureExclusive();
  await throwIfAborted(signal);
  const character = String(job.input.character);
  const batchDir = String(job.input.batchDir);
  const sources = job.input.sources;
  const rawDir = path39.join(batchDir, "raw");
  const vocalDir = path39.join(batchDir, "vocals");
  const insDir = path39.join(batchDir, "instrumental");
  for (const dir of [rawDir, vocalDir, insDir, path39.join(batchDir, "slices", "passed"), path39.join(batchDir, "slices", "rejected_pitch")]) {
    fs41.mkdirSync(dir, { recursive: true });
  }
  appendLog(job.id, `\u62BD\u97F3\u8F68 ${sources.length} \u4E2A\u6587\u4EF6`);
  for (const [index, source] of sources.entries()) {
    await throwIfAborted(signal);
    const base3 = `${String(index + 1).padStart(2, "0")}_${path39.parse(source).name}.wav`;
    const dest = path39.join(rawDir, base3);
    await runLogged(
      job.id,
      ffmpegExe(),
      ["-y", "-i", source, "-vn", "-ac", "1", "-ar", "44100", dest],
      { env: childEnvFor("uvr") },
      signal
    );
  }
  const model = String(job.input.uvr ?? "HP5_only_main_vocal");
  appendLog(job.id, `UVR ${model}`);
  await runLogged(
    job.id,
    PATHS.gptsovitsPython,
    [
      path39.join(PATHS.pythonDir, "uvr_separate.py"),
      "--input-dir",
      rawDir,
      "--vocal-dir",
      vocalDir,
      "--ins-dir",
      insDir,
      "--model",
      model,
      "--root",
      localAiRoot()
    ],
    { cwd: path39.join(PATHS.gptsovits, "tools", "uvr5"), env: childEnvFor("uvr") },
    signal
  );
  const manifestPath = path39.join(batchDir, "manifest.json");
  const build = readBuild(character);
  const f0Lo = job.input.f0Lo == null || job.input.f0Lo === "" ? "" : String(job.input.f0Lo);
  const f0Hi = job.input.f0Hi == null || job.input.f0Hi === "" ? "" : String(job.input.f0Hi);
  appendLog(job.id, `\u5207\u7247 f0=${f0Lo || "\u4E0D\u8FC7\u6EE4"}-${f0Hi || "\u4E0D\u8FC7\u6EE4"}`);
  await runLogged(
    job.id,
    PATHS.rvcPython,
    [
      path39.join(PATHS.pythonDir, "slice_vocals.py"),
      "--vocal-dir",
      vocalDir,
      "--out-dir",
      path39.join(batchDir, "slices"),
      "--manifest",
      manifestPath,
      "--train-raw",
      path39.join(voiceDir(character), "train_raw"),
      "--f0-lo",
      f0Lo,
      "--f0-hi",
      f0Hi,
      "--prefix",
      character
    ],
    { cwd: PATHS.rvc, env: childEnvFor("rvc") },
    signal
  );
  const manifest = JSON.parse(fs41.readFileSync(manifestPath, "utf8"));
  appendLog(
    job.id,
    `\u5207\u7247\u5B8C\u6210 \u901A\u8FC7 ${manifest.passed.length}\uFF0C\u97F3\u9AD8\u4E0D\u7B26 ${manifest.rejectedPitch.length}\uFF0C\u5DF2\u6709\u5E72\u58F0 ${manifest.existingSec.toFixed(1)} \u79D2`
  );
  void build;
  await updateJob(job.id, (current3) => ({
    ...current3,
    status: "awaiting_review",
    phase: "review",
    output: { manifest }
  }));
}
async function runAnimate(job, signal) {
  await throwIfAborted(signal);
  const specPath = String(job.input.specPath ?? "");
  const projectDir = String(job.input.projectDir ?? path39.dirname(specPath));
  const project = String(job.input.project ?? path39.basename(projectDir));
  const panelIds = Array.isArray(job.input.panels) ? job.input.panels.map(String) : [];
  if (!specPath || !panelIds.length) throw new Error("\u52A8\u753B\u4F5C\u4E1A\u7F3A\u5C11\u5206\u683C");
  const seconds = num(job.input.seconds, 2.6);
  const fps = Math.max(1, Math.round(num(job.input.fps, 24)));
  const strength = num(job.input.strength, 30);
  const zoom = num(job.input.zoom, 1.055);
  const transition = Math.max(0, num(job.input.transition, 0.5));
  const motion = normalizeMotion(job.input.motion ?? DEFAULT_ANIMATE.motion);
  const ease = normalizeEase(job.input.ease ?? DEFAULT_ANIMATE.ease);
  const dof = Math.max(0, Math.min(1, num(job.input.dof, DEFAULT_ANIMATE.dof)));
  const handheld = Math.max(0, Math.min(1, num(job.input.handheld, DEFAULT_ANIMATE.handheld)));
  const overrides = job.input.panelOverrides && typeof job.input.panelOverrides === "object" ? job.input.panelOverrides : {};
  const audioCfg = normalizeAudioConfig(
    job.input.audio ?? DEFAULT_AUDIO
  );
  const subtitleCfg = normalizeSubtitleConfig(
    job.input.subtitle ?? DEFAULT_SUBTITLE
  );
  const script = MOTION_SCRIPT();
  const modelDir = MOTION_MODEL();
  if (!fs41.existsSync(script)) throw new Error(`\u627E\u4E0D\u5230\u8FD0\u955C\u811A\u672C ${script}`);
  if (!fs41.existsSync(path39.join(modelDir, "model.safetensors"))) {
    throw new Error(`\u627E\u4E0D\u5230\u6DF1\u5EA6\u6A21\u578B ${modelDir}`);
  }
  const python = resolveMotionPython();
  const outDir = path39.join(jobWorkDir(job.id, projectDir), "output");
  const clipsDir = path39.join(outDir, "clips");
  const audioDir = path39.join(outDir, "audio");
  const subDir = path39.join(outDir, "subs");
  fs41.mkdirSync(clipsDir, { recursive: true });
  appendLog(
    job.id,
    `\u6709\u58F0\u52A8\u753B ${panelIds.length} \u683C \xB7 ${fps}fps \xB7 \u8F6C\u573A ${transition}s \xB7 \u8FD0\u955C ${motion}/${ease} \xB7 dof ${dof} \xB7 \u6296 ${handheld} \xB7 \u58F0\u97F3 ${audioCfg.mode}/${audioCfg.overflow} \xB7 \u5B57\u5E55 ${subtitleCfg.mode}`
  );
  const clipFiles = [];
  const clipSeconds = [];
  for (const [index, id] of panelIds.entries()) {
    await throwIfAborted(signal);
    const source = panelFile(specPath, id);
    if (!fs41.existsSync(source)) throw new Error(`\u627E\u4E0D\u5230\u5206\u683C\u56FE ${id}.png`);
    const params = panelParams(id, { seconds, strength, zoom, motion, ease, dof, handheld }, overrides);
    const clipName = `${id}.mp4`;
    const clipPath = path39.join(clipsDir, clipName);
    appendLog(
      job.id,
      `\u7B2C ${index + 1}/${panelIds.length} \u683C ${id}\uFF08${params.seconds}s \xB7 ${params.motion}/${params.ease} \xB7 strength=${params.strength}\uFF09`
    );
    await runLogged(
      job.id,
      python,
      [
        script,
        source,
        clipPath,
        "--seconds",
        String(params.seconds),
        "--fps",
        String(fps),
        "--strength",
        String(params.strength),
        "--zoom",
        String(params.zoom),
        "--motion",
        params.motion,
        "--ease",
        params.ease,
        "--dof",
        String(params.dof),
        "--handheld",
        String(params.handheld),
        "--seed",
        String(Math.abs(hashCode(id)) % 1e6),
        "--model-dir",
        modelDir
      ],
      { cwd: path39.dirname(script), env: motionEnv() },
      signal
    );
    if (!fs41.existsSync(clipPath)) throw new Error(`${id} \u6CA1\u6709\u751F\u6210\u7247\u6BB5`);
    clipFiles.push(clipPath);
    clipSeconds.push(params.seconds);
  }
  await throwIfAborted(signal);
  appendLog(job.id, `\u51C6\u5907\u97F3\u8F68\uFF08${audioCfg.mode}\uFF09`);
  const prepared = await preparePanelAudios({
    project,
    panelIds,
    videoSeconds: clipSeconds,
    videoClips: clipFiles,
    audio: audioCfg,
    workDir: audioDir,
    log: (msg) => appendLog(job.id, msg)
  });
  await throwIfAborted(signal);
  const silentName = audioCfg.mode === "none" ? "animate.mp4" : "animate.silent.mp4";
  const silentPath = path39.join(outDir, silentName);
  appendLog(job.id, `\u62FC\u63A5\u753B\u9762 ${prepared.videos.length} \u6BB5`);
  await concatClips(job.id, prepared.videos, prepared.durations, transition, silentPath, signal);
  const muxedPath = path39.join(outDir, subtitleCfg.mode === "dub" ? "animate.nosub.mp4" : "animate.mp4");
  if (audioCfg.mode === "none") {
    if (silentPath !== muxedPath) fs41.copyFileSync(silentPath, muxedPath);
  } else {
    appendLog(job.id, "\u5408\u5165 AAC \u97F3\u8F68");
    await muxAnimateAudio({
      silentVideo: silentPath,
      plans: prepared.plans,
      transition,
      outPath: muxedPath,
      workDir: audioDir
    });
  }
  await throwIfAborted(signal);
  const bookName = "animate.mp4";
  const bookPath = path39.join(outDir, bookName);
  let subtitleMeta = {
    burned: 0,
    skipped: 0,
    cues: []
  };
  try {
    const cues = absoluteSubtitleCues(prepared.plans, prepared.durations, transition);
    fs41.mkdirSync(subDir, { recursive: true });
    fs41.writeFileSync(
      path39.join(subDir, "cues.json"),
      JSON.stringify(
        cues.map((cue) => ({
          start: Number(cue.absStart.toFixed(3)),
          end: Number(cue.absEnd.toFixed(3)),
          speaker: cue.speakerName ?? "",
          zh: cue.zh ?? "",
          text: cue.text ?? ""
        })),
        null,
        1
      ),
      "utf-8"
    );
    appendLog(job.id, `\u5B57\u5E55\u65F6\u95F4\u8F74\u5DF2\u5B58\uFF08${cues.length} \u6761\uFF09`);
  } catch (err) {
    appendLog(job.id, `\u5B57\u5E55\u65F6\u95F4\u8F74\u6CA1\u5199\u6210\uFF1A${err instanceof Error ? err.message : err}`);
  }
  if (subtitleCfg.mode === "dub") {
    appendLog(job.id, "\u70E7\u5F55\u5B57\u5E55\uFF08\u6709\u58F0\u6F2B\u753B\u540C\u6B3E\u6392\u7248\uFF09");
    const result = await burnAnimateSubtitles({
      projectSpecPath: specPath,
      videoPath: muxedPath,
      outPath: bookPath,
      plans: prepared.plans,
      durations: prepared.durations,
      transition,
      subtitle: subtitleCfg,
      workDir: subDir,
      log: (msg) => appendLog(job.id, msg)
    });
    subtitleMeta = {
      burned: result.burned.length,
      skipped: result.skipped,
      cues: result.burned.map((c) => ({ start: c.absStart, end: c.absEnd, text: c.text }))
    };
    const framesDir = path39.join(outDir, "frames");
    fs41.mkdirSync(framesDir, { recursive: true });
    const picks = result.burned.slice(0, 2);
    for (const [i, cue] of picks.entries()) {
      const at2 = (cue.absStart + cue.absEnd) / 2;
      const dest = path39.join(framesDir, `sub_${i + 1}.png`);
      try {
        await extractFrame(bookPath, at2, dest);
        appendLog(job.id, `\u62BD\u5E27 ${path39.basename(dest)} @ ${at2.toFixed(2)}s`);
      } catch (err) {
        appendLog(job.id, `\u62BD\u5E27\u5931\u8D25\uFF1A${err instanceof Error ? err.message : err}`);
      }
    }
  } else if (muxedPath !== bookPath) {
    fs41.copyFileSync(muxedPath, bookPath);
  }
  const interpCfg = normalizeInterpConfig(
    job.input.interp ?? DEFAULT_INTERP
  );
  let interpMeta = {
    mode: interpCfg.mode,
    fps: interpCfg.fps,
    applied: false
  };
  if (interpCfg.mode !== "none") {
    await throwIfAborted(signal);
    appendLog(job.id, `\u8865\u5E27\uFF1A${interpCfg.mode} \u2192 ${interpCfg.fps}fps\uFF08\u8FD9\u4E00\u6B65\u6700\u6162\uFF0C\u522B\u6025\uFF09`);
    const interpPath = path39.join(outDir, "animate.interp.mp4");
    const res = await interpVideo(bookPath, interpPath, interpCfg.mode, interpCfg.fps, (msg) => appendLog(job.id, msg));
    if (res.ok && fs41.existsSync(interpPath)) {
      fs41.copyFileSync(interpPath, bookPath);
      interpMeta = { ...interpMeta, applied: true };
      appendLog(job.id, `\u8865\u5E27\u5B8C\u6210\uFF1A${interpCfg.fps}fps`);
    } else {
      appendLog(job.id, "\u8865\u5E27\u6CA1\u6210\uFF0C\u5148\u7528\u672A\u8865\u5E27\u7684\u7248\u672C");
    }
  }
  const projectOut = path39.join(projectDir, "animate");
  const totalSec = prepared.durations.reduce((a, b) => a + b, 0) - Math.max(0, prepared.videos.length - 1) * transition;
  const bgmCfg = normalizeBgm(job.input.bgm ?? DEFAULT_BGM);
  let bgmMeta = {
    mode: bgmCfg.mode,
    file: bgmCfg.file,
    applied: false,
    volume: bgmCfg.volume
  };
  if (bgmCfg.mode === "file") {
    await throwIfAborted(signal);
    const bgmPath = path39.join(outDir, "animate.bgm.mp4");
    const res = await mixBgm({
      video: bookPath,
      out: bgmPath,
      config: bgmCfg,
      durationSeconds: totalSec,
      workDir: path39.join(outDir, "bgm"),
      projectDir,
      log: (msg) => appendLog(job.id, msg)
    });
    if (res.applied && fs41.existsSync(bgmPath)) {
      fs41.copyFileSync(bgmPath, bookPath);
      bgmMeta = { ...bgmMeta, applied: true };
    }
  }
  fs41.mkdirSync(projectOut, { recursive: true });
  fs41.copyFileSync(bookPath, path39.join(projectOut, bookName));
  const frameFiles = fs41.existsSync(path39.join(outDir, "frames")) ? fs41.readdirSync(path39.join(outDir, "frames")).filter((name2) => name2.endsWith(".png")).map((name2) => `frames/${name2}`) : [];
  const files = [bookName, ...panelIds.map((id) => `clips/${id}.mp4`), ...frameFiles];
  await updateJob(job.id, (current3) => ({
    ...current3,
    status: "succeeded",
    output: {
      files,
      dir: outDir,
      projectDir: projectOut,
      panels: panelIds,
      seconds: totalSec,
      fps,
      transition,
      motion,
      ease,
      dof,
      handheld,
      audio: {
        mode: audioCfg.mode,
        overflow: audioCfg.overflow,
        gapSeconds: audioCfg.gapSeconds,
        panels: prepared.plans.map((plan) => ({
          id: plan.panelId,
          speechSeconds: plan.speechSeconds,
          videoSeconds: plan.videoSeconds,
          hasSpeech: plan.hasSpeech,
          trimmed: plan.trimmed,
          extended: plan.extended,
          sped: plan.sped,
          notes: plan.notes
        }))
      },
      subtitle: {
        mode: subtitleCfg.mode,
        showSpeaker: subtitleCfg.showSpeaker,
        ...subtitleMeta
      },
      interp: interpMeta,
      bgm: bgmMeta
    }
  }));
}
async function concatClips(jobId, clips, durations, transition, outPath, signal) {
  if (clips.length === 1) {
    fs41.copyFileSync(clips[0], outPath);
    return;
  }
  if (transition <= 0) {
    const listFile = `${outPath}.concat.txt`;
    const lines = clips.map((file2) => `file '${file2.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`);
    fs41.writeFileSync(listFile, `${lines.join("\n")}
`, "utf8");
    await runLogged(
      jobId,
      ffmpegExe(),
      ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", outPath],
      { env: motionEnv() },
      signal
    );
    return;
  }
  for (const [i, dur] of durations.entries()) {
    if (dur <= transition) {
      throw new Error(`\u7B2C ${i + 1} \u683C\u65F6\u957F ${dur}s \u5FC5\u987B\u5927\u4E8E\u8F6C\u573A ${transition}s`);
    }
  }
  const inputs = clips.flatMap((file2) => ["-i", file2]);
  const filters = [];
  let lastLabel = "0";
  let timeline = durations[0];
  for (let i = 1; i < clips.length; i++) {
    const offset = timeline - transition;
    const outLabel = i === clips.length - 1 ? "v" : `a${i}`;
    const left = i === 1 ? "[0]" : `[${lastLabel}]`;
    filters.push(`${left}[${i}]xfade=transition=fade:duration=${transition}:offset=${offset}[${outLabel}]`);
    lastLabel = outLabel;
    timeline = timeline + durations[i] - transition;
  }
  await runLogged(
    jobId,
    ffmpegExe(),
    [
      "-y",
      ...inputs,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[v]",
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outPath
    ],
    { env: motionEnv() },
    signal
  );
}
async function runCharacterTrain(job, signal) {
  await ensureExclusive();
  await throwIfAborted(signal);
  const character = String(job.input.character);
  const dataset = path39.join(voiceDir(character), "train_raw");
  appendLog(job.id, `\u5F00\u59CB\u8BAD\u7EC3 ${character}`);
  await runLogged(
    job.id,
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      path39.join(PATHS.pythonDir, "train_character.ps1"),
      "-Name",
      character,
      "-Dataset",
      dataset,
      "-LocalRoot",
      localAiRoot()
    ],
    { cwd: PATHS.rvc, env: childEnvFor("rvc") },
    signal
  );
  const weight = path39.join(PATHS.rvcWeights, `${character}.pth`);
  const index = path39.join(PATHS.rvcIndexes, `${character}.index`);
  if (!fs41.existsSync(weight)) throw new Error("\u8BAD\u7EC3\u7ED3\u675F\u4F46\u6CA1\u6709\u627E\u5230 pth");
  await updateJob(job.id, (current3) => ({
    ...current3,
    status: "succeeded",
    phase: "train",
    output: {
      ...current3.output ?? {},
      weight,
      index: fs41.existsSync(index) ? index : null
    }
  }));
}

// packages/core/src/queue.ts
init_services();
init_proc();
init_comfy_cancellation();
init_store();
var controllers = /* @__PURE__ */ new Map();
var timer = null;
var ticking = false;
var activeId = null;
var disposed = false;
var disposal = null;
var inFlight = /* @__PURE__ */ new Set();
function reportError(error) {
  console.error("[workstation scheduler]", error);
}
function requestTick() {
  if (!disposed) track(tick());
}
function track(promise) {
  const handled = promise.catch(reportError).finally(() => inFlight.delete(handled));
  inFlight.add(handled);
}
function dispose() {
  if (disposal) return disposal;
  disposed = true;
  if (timer) clearInterval(timer);
  timer = null;
  for (const controller of controllers.values()) controller.abort();
  disposal = (async () => {
    await Promise.all([...inFlight]);
    await stopOwnedAll();
    bootState().__wsBooted = false;
  })();
  return disposal;
}
function bootState() {
  const g = globalThis;
  return g;
}
function recoverInterruptedJobs() {
  for (const job of listJobs()) {
    if (job.status !== "running") continue;
    appendLog(job.id, "\u5DE5\u4F5C\u7AD9\u8FDB\u7A0B\u91CD\u542F\uFF0C\u4F5C\u4E1A\u5DF2\u4E2D\u65AD");
    track(updateJob(job.id, (current3) => ({
      ...current3,
      status: "failed",
      error: "\u5DE5\u4F5C\u7AD9\u8FDB\u7A0B\u91CD\u542F\uFF0C\u4F5C\u4E1A\u5DF2\u4E2D\u65AD"
    })).then(() => void 0));
  }
}
function boot() {
  if (disposed) return;
  const state = bootState();
  if (state.__wsBooted) return;
  state.__wsBooted = true;
  ensureCharacterDefaults();
  recoverInterruptedJobs();
  timer = setInterval(() => {
    requestTick();
  }, 1500);
  requestTick();
}
async function tick() {
  if (disposed || ticking || activeId) return;
  ticking = true;
  try {
    if (activeId || listJobs().some((job) => job.status === "running")) return;
    const next = listJobs().filter((job) => job.status === "queued").sort((a, b) => a.createdAt < b.createdAt ? -1 : 1)[0];
    if (!next) {
      await releaseIdle();
      return;
    }
    activeId = next.id;
    track(startJob2(next));
  } finally {
    ticking = false;
  }
}
async function startJob2(job) {
  const controller = new AbortController();
  controllers.set(job.id, controller);
  try {
    await withGpuLease({ owner: "queue", task: job.id, phase: job.phase ?? job.type }, async () => {
      const blocker = await gpuBlocker(needOf(job));
      if (controller.signal.aborted) throw new Cancelled();
      if (blocker) {
        await updateJob(job.id, (current3) => ({
          ...current3,
          status: "queued",
          waitReason: blocker
        }));
        return;
      }
      await updateJob(job.id, (current3) => ({
        ...current3,
        status: "running",
        waitReason: void 0,
        error: void 0
      }));
      if (controller.signal.aborted) throw new Cancelled();
      await observeComfy(controller.signal, async () => {
        if (job.type === "image") await runImage(job, controller.signal);
        else if (job.type === "model") await runModel(job, controller.signal);
        else if (job.type === "tts") await runTts(job, controller.signal);
        else if (job.type === "animate") await runAnimate(job, controller.signal);
        else if (job.phase === "train") await runCharacterTrain(job, controller.signal);
        else await runCharacterPrepare(job, controller.signal);
      });
    });
  } catch (err) {
    const unknown = err instanceof ComfyExecutionUnknown;
    const cancelled = !unknown && (err instanceof Cancelled || controller.signal.aborted);
    const message = err instanceof Error ? err.message : String(err);
    if (!cancelled && err instanceof GpuLeaseBusyError) {
      await updateJob(job.id, (current3) => ({ ...current3, status: "queued", waitReason: message }));
      return;
    }
    appendLog(job.id, cancelled ? "\u5DF2\u53D6\u6D88" : message);
    await updateJob(job.id, (current3) => ({
      ...current3,
      status: unknown ? "unknown" : cancelled ? "cancelled" : "failed",
      input: { ...current3.input, comfyPrompts: ownedPrompts(controller.signal) },
      error: cancelled ? void 0 : message
    }));
  } finally {
    controllers.delete(job.id);
    activeId = null;
    if (readJob(job.id)?.status !== "queued") requestTick();
  }
}
function needOf(job) {
  if (job.type === "image" || job.type === "model") return "comfyui";
  if (job.type === "tts") return "indextts-worker";
  return "subprocess";
}
async function cancelJob2(id) {
  boot();
  const job = readJob(id);
  if (!job) throw new Error("\u4F5C\u4E1A\u4E0D\u5B58\u5728");
  if (job.status === "queued" || job.status === "awaiting_review") {
    await updateJob(id, (current3) => ({ ...current3, status: "cancelled", waitReason: void 0 }));
    return;
  }
  if (job.status !== "running") throw new Error("\u8FD9\u4E2A\u4F5C\u4E1A\u4E0D\u80FD\u53D6\u6D88");
  controllers.get(id)?.abort();
  await updateJob(id, (current3) => current3.status === "running" ? { ...current3, status: "cancelling" } : current3);
}
function queueReady() {
  boot();
}

// packages/plugin/src/host/index.ts
init_services();

// packages/core/src/create-job.ts
init_animate();
init_bgm();
init_paths();
init_spec();
init_views();
import fs42 from "fs";
import path40 from "path";
init_paths2();
init_store();
function clean(text) {
  return text.replace(/\0/g, "").trim();
}
async function createJob(request) {
  const type = request.headers.get("content-type") ?? "";
  const job = type.includes("multipart/form-data") ? await createFromForm(await request.formData()) : createFromJson(await request.json());
  boot();
  return job;
}
function createFromJson(body) {
  const kind = String(body.type ?? "");
  if (kind === "image") return createImage(body);
  if (kind === "tts") return createTts(body);
  if (kind === "model") return createModelFromPath(body);
  if (kind === "animate") return createAnimate(body);
  if (kind === "character") {
    const listed = Array.isArray(body.sources) ? body.sources : Array.isArray(body.paths) ? body.paths : [];
    return createCharacter(body, listed.map((item) => String(item)));
  }
  throw new Error("\u672A\u77E5\u4F5C\u4E1A\u7C7B\u578B");
}
function createAnimate(body) {
  const project = String(body.project ?? "").trim();
  if (!project) throw new Error("\u9700\u8981 project");
  const run5 = body.run == null || body.run === "" ? null : String(body.run);
  const view2 = resolveView(project, run5);
  const stored = loadAnimateConfig(project, run5);
  const audioPatch = { ...stored.audio };
  if (typeof body.audio === "string") audioPatch.mode = body.audio;
  else if (body.audio && typeof body.audio === "object") Object.assign(audioPatch, body.audio);
  if (body.gap !== void 0) audioPatch.gapSeconds = Number(body.gap);
  if (body.gapSeconds !== void 0) audioPatch.gapSeconds = Number(body.gapSeconds);
  if (body.overflow !== void 0) audioPatch.overflow = body.overflow;
  if (body.audioOverflow !== void 0) audioPatch.overflow = body.audioOverflow;
  const subtitlePatch = { ...stored.subtitle };
  if (typeof body.subtitle === "string") subtitlePatch.mode = body.subtitle;
  else if (body.subtitle && typeof body.subtitle === "object") Object.assign(subtitlePatch, body.subtitle);
  if (body.showSpeaker !== void 0) subtitlePatch.showSpeaker = Boolean(body.showSpeaker);
  const interpPatch = { ...stored.interp };
  if (typeof body.interp === "string") interpPatch.mode = body.interp;
  else if (body.interp && typeof body.interp === "object") Object.assign(interpPatch, body.interp);
  if (body.interpFps !== void 0) interpPatch.fps = Number(body.interpFps);
  const bgmPatch = { ...stored.bgm };
  if (typeof body.bgm === "string") bgmPatch.mode = body.bgm === "none" ? "none" : "file";
  else if (body.bgm && typeof body.bgm === "object") Object.assign(bgmPatch, body.bgm);
  if (body.bgmFile !== void 0) bgmPatch.file = String(body.bgmFile);
  if (body.bgmVolume !== void 0) bgmPatch.volume = Number(body.bgmVolume);
  const merged = normalizeAnimateConfig({
    ...stored,
    seconds: Number(body.seconds ?? stored.seconds),
    fps: Number(body.fps ?? stored.fps),
    strength: Number(body.strength ?? stored.strength),
    zoom: Number(body.zoom ?? stored.zoom),
    transition: Number(body.transition ?? stored.transition),
    motion: body.motion !== void 0 ? body.motion : stored.motion,
    ease: body.ease !== void 0 ? body.ease : stored.ease,
    dof: Number(body.dof ?? stored.dof),
    handheld: Number(body.handheld ?? stored.handheld),
    audio: normalizeAudioConfig(audioPatch),
    subtitle: normalizeSubtitleConfig(subtitlePatch),
    interp: normalizeInterpConfig(interpPatch),
    bgm: normalizeBgm(bgmPatch)
  });
  const { spec } = loadSpec(view2.specPath);
  const allIds = spec.panels.map((panel) => panel.id);
  const requested = Array.isArray(body.panels) ? body.panels.map((item) => String(item).trim()).filter(Boolean) : [];
  const panelIds = requested.length ? requested : allIds;
  if (!panelIds.length) throw new Error("\u8FD9\u90E8\u6F2B\u753B\u6CA1\u6709\u5206\u683C");
  for (const id of panelIds) {
    if (!allIds.includes(id)) throw new Error(`\u672A\u77E5\u5206\u683C ${id}`);
    const file2 = panelFile(view2.specPath, id);
    if (!fs42.existsSync(file2)) throw new Error(`\u627E\u4E0D\u5230\u5206\u683C\u56FE ${id}.png`);
  }
  const overrides = { ...stored.panels };
  if (body.panelOverrides && typeof body.panelOverrides === "object" && !Array.isArray(body.panelOverrides)) {
    for (const [id, raw] of Object.entries(body.panelOverrides)) {
      if (!raw || typeof raw !== "object") continue;
      overrides[id] = { ...overrides[id] ?? {}, ...raw };
    }
  }
  const job = base("animate", `\u52A8\u753B ${view2.label}`, {
    project: view2.project,
    run: view2.run,
    specPath: view2.specPath,
    projectDir: view2.dir,
    panels: panelIds,
    seconds: merged.seconds,
    fps: merged.fps,
    strength: merged.strength,
    zoom: merged.zoom,
    transition: merged.transition,
    motion: merged.motion,
    ease: merged.ease,
    dof: merged.dof,
    handheld: merged.handheld,
    panelOverrides: overrides,
    audio: merged.audio,
    subtitle: merged.subtitle,
    interp: merged.interp,
    bgm: merged.bgm
  });
  writeJob(job);
  return job;
}
function createModelFromPath(body) {
  const image = String(body.image ?? body.imagePath ?? "");
  if (!image || !path40.isAbsolute(image) || !fs42.existsSync(image) || !fs42.statSync(image).isFile()) {
    throw new Error("\u627E\u4E0D\u5230\u56FE\u7247");
  }
  const faces = Number(body.faces ?? 16e3);
  if (!Number.isFinite(faces) || faces < 500 || faces > 2e4) throw new Error("\u9762\u6570\u9700\u5728 500 \u5230 20000 \u4E4B\u95F4");
  const id = newJobId();
  const inputDir = path40.join(jobWorkDir(id), "input");
  fs42.mkdirSync(inputDir, { recursive: true });
  const name2 = path40.basename(image).replace(/[\\/:*?"<>|]/g, "_") || "input.png";
  const dest = path40.join(inputDir, name2);
  fs42.copyFileSync(image, dest);
  const job = base(
    "model",
    "\u5EFA\u6A21",
    {
      imagePath: dest,
      seed: body.seed == null ? "" : String(body.seed),
      faces
    },
    id
  );
  writeJob(job);
  return job;
}
async function createFromForm(form) {
  const kind = String(form.get("type") ?? "");
  if (kind === "model") return createModel(form);
  if (kind === "image") return createImageForm(form);
  if (kind === "character") {
    const files = form.getAll("files").filter((item) => item instanceof File && item.size > 0);
    const saved = [];
    const id = newJobId();
    const inputDir = path40.join(jobWorkDir(id), "input");
    fs42.mkdirSync(inputDir, { recursive: true });
    for (const file2 of files) {
      const name2 = path40.basename(file2.name).replace(/[\\/:*?"<>|]/g, "_");
      const dest = path40.join(inputDir, name2);
      fs42.writeFileSync(dest, Buffer.from(await file2.arrayBuffer()));
      saved.push(dest);
    }
    const paths = String(form.get("paths") ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    return createCharacter(
      {
        character: form.get("character"),
        uvr: form.get("uvr"),
        f0Lo: form.get("f0Lo"),
        f0Hi: form.get("f0Hi")
      },
      [...saved, ...paths],
      id
    );
  }
  throw new Error("\u672A\u77E5\u4E0A\u4F20\u4F5C\u4E1A");
}
var IMAGE_MODES = /* @__PURE__ */ new Set(["t2i", "img2img", "inpaint", "edit"]);
function readImageMode(body, label = "") {
  const raw = String(body.mode ?? "t2i").trim() || "t2i";
  if (!IMAGE_MODES.has(raw)) throw new Error(`\u4E0D\u8BA4\u8BC6\u7684\u751F\u6210\u65B9\u5F0F\u300C${raw}\u300D\uFF0C\u53EF\u9009\uFF1At2i / img2img / inpaint / edit`);
  const mode = raw;
  const denoise = body.denoise == null || body.denoise === "" ? void 0 : Math.min(1, Math.max(0, Number(body.denoise)));
  const reference = String(body.reference ?? "").trim();
  const mask = String(body.mask ?? "").trim();
  if (mode !== "t2i" && !reference) throw new Error(`${label}${mode} \u9700\u8981\u53C2\u8003\u56FE\uFF0C\u4F46\u6CA1\u6709\u7ED9 reference`);
  if (mode === "inpaint" && !mask) throw new Error(`${label}inpaint \u9700\u8981\u906E\u7F69\u56FE\uFF0C\u4F46\u6CA1\u6709\u7ED9 mask`);
  return { mode, denoise, reference, mask };
}
function createImage(body, id) {
  const positive = clean(String(body.positive ?? ""));
  if (!positive) throw new Error("\u8BF7\u586B\u5199\u6B63\u5411\u63D0\u793A\u8BCD");
  const width = Number(body.width ?? 896);
  const height = Number(body.height ?? 1152);
  if (width < 256 || width > 2048 || height < 256 || height > 2048) throw new Error("\u5BBD\u9AD8\u9700\u5728 256 \u5230 2048 \u4E4B\u95F4");
  const gen = readImageMode(body);
  const job = base(
    "image",
    positive.slice(0, 32) || "\u6587\u751F\u56FE",
    {
      modelVersion: String(body.modelVersion ?? ""),
      loras: readJobLoras(body.loras),
      positive,
      negative: clean(String(body.negative ?? "")),
      seed: body.seed === "" || body.seed == null ? "" : Number(body.seed),
      width,
      height,
      mode: gen.mode,
      denoise: gen.denoise,
      reference: gen.reference,
      mask: gen.mask
    },
    id
  );
  writeJob(job);
  return job;
}
async function createImageForm(form) {
  const id = newJobId();
  const inputDir = path40.join(jobWorkDir(id), "input");
  fs42.mkdirSync(inputDir, { recursive: true });
  const save = async (field, fallback) => {
    const file2 = form.get(field);
    if (!(file2 instanceof File) || file2.size <= 0) return "";
    const name2 = path40.basename(file2.name).replace(/[\\/:*?"<>|]/g, "_") || fallback;
    const dest = path40.join(inputDir, `${field}-${name2}`);
    fs42.writeFileSync(dest, Buffer.from(await file2.arrayBuffer()));
    return dest;
  };
  const reference = await save("reference", "reference.png");
  const mask = await save("mask", "mask.png");
  return createImage(
    {
      modelVersion: form.get("modelVersion"),
      loras: JSON.parse(String(form.get("loras") ?? "[]")),
      positive: form.get("positive"),
      negative: form.get("negative"),
      seed: form.get("seed"),
      width: form.get("width"),
      height: form.get("height"),
      mode: form.get("mode"),
      denoise: form.get("denoise"),
      reference,
      mask
    },
    id
  );
}
async function createModel(form) {
  const file2 = form.get("image");
  if (!(file2 instanceof File) || file2.size <= 0) throw new Error("\u8BF7\u4E0A\u4F20\u56FE\u7247");
  const id = newJobId();
  const inputDir = path40.join(jobWorkDir(id), "input");
  fs42.mkdirSync(inputDir, { recursive: true });
  const name2 = path40.basename(file2.name).replace(/[\\/:*?"<>|]/g, "_") || "input.png";
  const dest = path40.join(inputDir, name2);
  fs42.writeFileSync(dest, Buffer.from(await file2.arrayBuffer()));
  const faces = Number(form.get("faces") ?? 16e3);
  if (faces < 500 || faces > 2e4) throw new Error("\u9762\u6570\u9700\u5728 500 \u5230 20000 \u4E4B\u95F4");
  const job = base(
    "model",
    "\u5EFA\u6A21",
    {
      imagePath: dest,
      seed: String(form.get("seed") ?? ""),
      faces
    },
    id
  );
  writeJob(job);
  return job;
}
function createTts(body) {
  const character = String(body.character ?? "");
  assertCharacterName(character);
  const text = clean(String(body.text ?? ""));
  if (!text) throw new Error("\u8BF7\u586B\u5199\u6587\u7A3F");
  const ref = path40.join(voiceDir(character), "ref.wav");
  if (!fs42.existsSync(ref)) throw new Error("\u8FD9\u4E2A\u89D2\u8272\u8FD8\u6CA1\u6709 ref.wav");
  const lang = body.lang === "JA" ? "JA" : "ZH";
  const job = base("tts", `\u5FF5\u7A3F ${character}`, { character, text, lang });
  writeJob(job);
  return job;
}
function createCharacter(body, sources, presetId) {
  const character = String(body.character ?? "").trim();
  assertCharacterName(character);
  const existing = sources.filter((item) => {
    if (!fs42.existsSync(item) || !fs42.statSync(item).isFile()) throw new Error(`\u627E\u4E0D\u5230\u6587\u4EF6: ${item}`);
    return true;
  });
  if (!existing.length) throw new Error("\u8BF7\u63D0\u4F9B\u81F3\u5C11\u4E00\u6BB5\u89C6\u9891\u6216\u97F3\u9891");
  const uvr = body.uvr === "HP2_all_vocals" ? "HP2_all_vocals" : "HP5_only_main_vocal";
  const f0Lo = body.f0Lo === "" || body.f0Lo == null ? null : Number(body.f0Lo);
  const f0Hi = body.f0Hi === "" || body.f0Hi == null ? null : Number(body.f0Hi);
  if (f0Lo == null !== (f0Hi == null) || f0Lo != null && !Number.isFinite(f0Lo) || f0Hi != null && !Number.isFinite(f0Hi)) {
    throw new Error("\u97F3\u9AD8\u4E0A\u4E0B\u9650\u9700\u8981\u540C\u65F6\u586B\u5199\uFF0C\u6216\u540C\u65F6\u7559\u7A7A");
  }
  const id = presetId ?? newJobId();
  const batchDir = path40.join(voiceDir(character), "_work", id);
  ensureCharacterDir(character, { f0Lo, f0Hi, lang: "ZH" });
  fs42.mkdirSync(batchDir, { recursive: true });
  const job = base("character", `\u6784\u5EFA ${character}`, { character, uvr, f0Lo, f0Hi, batchDir, sources: existing }, id);
  job.phase = "prepare";
  writeJob(job);
  return job;
}
function base(type, title, input, id = newJobId()) {
  const rawProjectDir = input.projectDir;
  const projectDir = typeof rawProjectDir === "string" && rawProjectDir.trim() ? rawProjectDir : null;
  fs42.mkdirSync(jobWorkDir(id, projectDir), { recursive: true });
  const now2 = (/* @__PURE__ */ new Date()).toISOString();
  return { id, type, title, status: "queued", createdAt: now2, updatedAt: now2, input };
}
function readJobLoras(value) {
  if (value === void 0) return void 0;
  if (!Array.isArray(value) || value.length > 32) throw Error("LoRA \u53C2\u6570\u65E0\u6548");
  return value.map((l) => {
    if (!l || typeof l.name !== "string" || !l.name || !Number.isFinite(l.strength_model) || !Number.isFinite(l.strength_clip) || Math.abs(l.strength_model) > 4 || Math.abs(l.strength_clip) > 4) throw Error("LoRA \u53C2\u6570\u65E0\u6548");
    return { name: l.name, strength_model: l.strength_model, strength_clip: l.strength_clip, enabled: l.enabled !== false, trigger: typeof l.trigger === "string" ? l.trigger : "" };
  });
}

// packages/core/src/media-http.ts
import fs44 from "node:fs";
import path42 from "node:path";

// packages/core/src/media-external.ts
init_paths2();
import fs43 from "node:fs";
import path41 from "node:path";
import zlib2 from "node:zlib";
var IMAGE_EXT = /* @__PURE__ */ new Set([".png", ".jpg", ".jpeg", ".webp"]);
var MAX_ITEMS = 200;
var PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
var CONTENT_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp"
};
function json(body, status) {
  return Response.json(body, { status });
}
function comfyOutputRoot() {
  return path41.resolve(PATHS.comfy, "output");
}
function resolveInsideOutput(relPath) {
  const raw = String(relPath ?? "").replace(/\\/g, "/").trim();
  if (!raw || raw.includes("\0") || path41.isAbsolute(raw)) return null;
  const root = comfyOutputRoot();
  const target = path41.resolve(root, raw);
  const rel = path41.relative(root, target);
  if (!rel || rel.startsWith("..") || path41.isAbsolute(rel)) return null;
  return target;
}
function emptyMeta() {
  return {
    positive: null,
    negative: null,
    seed: null,
    steps: null,
    cfg: null,
    sampler: null,
    checkpoint: null,
    loras: null,
    width: null,
    height: null
  };
}
function readPngPromptText(filePath) {
  let fd = null;
  try {
    fd = fs43.openSync(filePath, "r");
    const sig = Buffer.alloc(8);
    if (fs43.readSync(fd, sig, 0, 8, 0) !== 8) return null;
    if (!sig.equals(PNG_SIG)) return null;
    let offset = 8;
    const header = Buffer.alloc(8);
    const MAX_CHUNK = 32 * 1024 * 1024;
    for (; ; ) {
      const n = fs43.readSync(fd, header, 0, 8, offset);
      if (n < 8) return null;
      const len = header.readUInt32BE(0);
      const type = header.toString("ascii", 4, 8);
      offset += 8;
      if (len < 0 || len > MAX_CHUNK) return null;
      if (type === "IEND") return null;
      if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
        const data = Buffer.alloc(len);
        if (fs43.readSync(fd, data, 0, len, offset) !== len) return null;
        const text = decodePngTextChunk(type, data);
        if (text && text.keyword === "prompt" && text.value) return text.value;
      }
      offset += len + 4;
    }
  } catch {
    return null;
  } finally {
    if (fd != null) {
      try {
        fs43.closeSync(fd);
      } catch {
      }
    }
  }
}
function decodePngTextChunk(type, data) {
  try {
    const nul = data.indexOf(0);
    if (nul <= 0) return null;
    const keyword = data.toString("latin1", 0, nul);
    if (type === "tEXt") {
      return { keyword, value: data.toString("latin1", nul + 1) };
    }
    if (type === "zTXt") {
      if (nul + 2 > data.length) return null;
      const inflated = zlib2.inflateSync(data.subarray(nul + 2));
      return { keyword, value: inflated.toString("utf8") };
    }
    if (nul + 2 > data.length) return null;
    let p = nul + 1;
    const compressionFlag = data[p++];
    p += 1;
    const langEnd = data.indexOf(0, p);
    if (langEnd < 0) return null;
    p = langEnd + 1;
    const translatedEnd = data.indexOf(0, p);
    if (translatedEnd < 0) return null;
    p = translatedEnd + 1;
    const raw = data.subarray(p);
    const value = compressionFlag ? zlib2.inflateSync(raw).toString("utf8") : raw.toString("utf8");
    return { keyword, value };
  } catch {
    return null;
  }
}
function asLink(value) {
  if (!Array.isArray(value) || value.length < 1) return null;
  const id = String(value[0] ?? "");
  if (!id) return null;
  return [id, Number(value[1] ?? 0)];
}
function asString2(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return null;
}
function asNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
function resolveClipText(graph, link) {
  const ref = asLink(link);
  if (!ref) return null;
  const node = graph[ref[0]];
  if (!node) return null;
  const ct = String(node.class_type ?? "");
  if (ct.includes("CLIPTextEncode") || ct === "CLIPTextEncode") {
    return asString2(node.inputs?.text);
  }
  if (node.inputs && "text" in node.inputs) {
    return asString2(node.inputs.text);
  }
  return null;
}
function longestClipText(graph) {
  let best = null;
  for (const node of Object.values(graph)) {
    const ct = String(node.class_type ?? "");
    if (!ct.includes("CLIPTextEncode")) continue;
    const text = asString2(node.inputs?.text);
    if (!text) continue;
    if (!best || text.length > best.length) best = text;
  }
  return best;
}
function parseComfyPromptMeta(promptJson) {
  const blank = emptyMeta();
  try {
    const graph = JSON.parse(promptJson);
    if (!graph || typeof graph !== "object" || Array.isArray(graph)) return blank;
    let samplerNode = null;
    for (const node of Object.values(graph)) {
      const ct = String(node.class_type ?? "");
      if (ct === "KSampler" || ct === "KSamplerAdvanced" || ct.startsWith("KSampler")) {
        samplerNode = node;
        break;
      }
    }
    let positive = null;
    let negative = null;
    let seed = null;
    let steps = null;
    let cfg = null;
    let sampler = null;
    if (samplerNode?.inputs) {
      positive = resolveClipText(graph, samplerNode.inputs.positive);
      negative = resolveClipText(graph, samplerNode.inputs.negative);
      seed = asNumber(samplerNode.inputs.seed ?? samplerNode.inputs.noise_seed);
      steps = asNumber(samplerNode.inputs.steps);
      cfg = asNumber(samplerNode.inputs.cfg);
      sampler = asString2(samplerNode.inputs.sampler_name ?? samplerNode.inputs.sampler);
    }
    if (!positive) positive = longestClipText(graph);
    let checkpoint = null;
    for (const node of Object.values(graph)) {
      if (String(node.class_type ?? "") === "CheckpointLoaderSimple") {
        checkpoint = asString2(node.inputs?.ckpt_name);
        if (checkpoint) break;
      }
    }
    const loras = [];
    for (const node of Object.values(graph)) {
      const ct = String(node.class_type ?? "");
      if (ct !== "LoraLoader" && ct !== "LoraLoaderModelOnly") continue;
      const name2 = asString2(node.inputs?.lora_name);
      if (!name2) continue;
      loras.push({
        name: name2,
        strengthModel: asNumber(node.inputs?.strength_model),
        strengthClip: asNumber(node.inputs?.strength_clip)
      });
    }
    let width = null;
    let height = null;
    for (const node of Object.values(graph)) {
      const ct = String(node.class_type ?? "");
      if (ct === "EmptyLatentImage" || ct === "EmptySD3LatentImage" || ct.includes("EmptyLatent")) {
        width = asNumber(node.inputs?.width);
        height = asNumber(node.inputs?.height);
        if (width != null || height != null) break;
      }
    }
    return {
      positive,
      negative,
      seed,
      steps,
      cfg,
      sampler,
      checkpoint,
      loras: loras.length ? loras : null,
      width,
      height
    };
  } catch {
    return blank;
  }
}
function extractImageMeta(absPath) {
  try {
    const ext = path41.extname(absPath).toLowerCase();
    if (ext !== ".png") return emptyMeta();
    const promptText = readPngPromptText(absPath);
    if (!promptText) return emptyMeta();
    return parseComfyPromptMeta(promptText);
  } catch {
    return emptyMeta();
  }
}
function walkImages(root, dir, out) {
  let entries;
  try {
    entries = fs43.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const abs = path41.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkImages(root, abs, out);
      continue;
    }
    if (!entry.isFile()) continue;
    if (entry.name.startsWith(".") || entry.name.toLowerCase().endsWith(".tmp")) continue;
    const ext = path41.extname(entry.name).toLowerCase();
    if (!IMAGE_EXT.has(ext)) continue;
    let stat;
    try {
      stat = fs43.statSync(abs);
    } catch {
      continue;
    }
    if (!stat.isFile() || stat.size <= 0) continue;
    const rel = path41.relative(root, abs).split(path41.sep).join("/");
    out.push({ abs, rel, size: stat.size, mtimeMs: stat.mtimeMs });
  }
}
function externalMediaListGet(_request) {
  const root = comfyOutputRoot();
  if (!fs43.existsSync(root) || !fs43.statSync(root).isDirectory()) {
    return json({ ok: true, root, items: [] }, 200);
  }
  const collected = [];
  walkImages(root, root, collected);
  collected.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const items = collected.slice(0, MAX_ITEMS).map((row) => {
    const meta = extractImageMeta(row.abs);
    return {
      relPath: row.rel,
      name: path41.basename(row.rel),
      size: row.size,
      mtime: new Date(row.mtimeMs).toISOString(),
      url: `/media/external/file?path=${encodeURIComponent(row.rel)}`,
      ...meta
    };
  });
  return json({ ok: true, root, items }, 200);
}
function externalMediaFileGet(request) {
  const url2 = new URL(request.url);
  const rel = url2.searchParams.get("path") ?? "";
  const file2 = resolveInsideOutput(rel);
  if (!file2) return json({ error: "\u975E\u6CD5\u8DEF\u5F84" }, 400);
  if (!fs43.existsSync(file2) || !fs43.statSync(file2).isFile()) return json({ error: "\u6587\u4EF6\u4E0D\u5B58\u5728" }, 404);
  const ext = path41.extname(file2).toLowerCase();
  if (!IMAGE_EXT.has(ext)) return json({ error: "\u4E0D\u662F\u56FE\u7247" }, 400);
  const data = fs43.readFileSync(file2);
  if (data.byteLength === 0) return json({ error: "\u7A7A\u6587\u4EF6" }, 404);
  const type = CONTENT_TYPES[ext] ?? "application/octet-stream";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "no-store"
    }
  });
}

// packages/core/src/media-http.ts
var CONTENT_TYPES2 = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".glb": "model/gltf-binary"
};
function json2(body, status) {
  return Response.json(body, { status });
}
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
function jobMediaGet(request) {
  const url2 = new URL(request.url);
  const job = url2.searchParams.get("job") ?? "";
  const kind = url2.searchParams.get("kind") ?? "";
  const name2 = url2.searchParams.get("name") ?? "";
  if (!job || !kind || !name2) return json2({ error: "\u7F3A\u5C11 job\u3001kind \u6216 name" }, 400);
  let file2;
  try {
    file2 = mediaFile(job, kind, name2);
  } catch (error) {
    return json2({ error: messageOf(error) }, 400);
  }
  if (!fs44.existsSync(file2) || !fs44.statSync(file2).isFile()) return json2({ error: "\u6587\u4EF6\u4E0D\u5B58\u5728" }, 404);
  const data = fs44.readFileSync(file2);
  const type = CONTENT_TYPES2[path42.extname(file2).toLowerCase()] ?? "application/octet-stream";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "no-store"
    }
  });
}

// packages/plugin/src/host/index.ts
init_store();
init_paths2();

// packages/core/src/voices-http.ts
function voicesGet() {
  return Response.json({ voices: listVoices() });
}

// packages/plugin/src/host/actions.ts
init_services();
init_store();
function isServiceId(id) {
  return SERVICES.some((item) => item.id === id);
}
async function runServiceAction(id, action) {
  if (!isServiceId(id)) {
    return { status: 404, body: { ok: false, error: `\u672A\u77E5\u670D\u52A1 ${id}` } };
  }
  try {
    if (action === "stop") {
      await stopService(id);
      return { status: 200, body: { ok: true, services: await serviceViews() } };
    }
    if (action === "open") {
      const url2 = await openService(id);
      return { status: 200, body: { ok: true, url: url2, services: await serviceViews() } };
    }
    await startService(id);
    return { status: 200, body: { ok: true, services: await serviceViews() } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
var JSON_JOB_TYPES = /* @__PURE__ */ new Set(["image", "tts", "character", "model", "animate"]);
async function submitJob(body) {
  const kind = String(body.type ?? "");
  if (!JSON_JOB_TYPES.has(kind)) {
    return { status: 400, body: { ok: false, error: "\u672A\u77E5\u4F5C\u4E1A\u7C7B\u578B" } };
  }
  try {
    const job = await createJob(
      new Request("http://127.0.0.1/jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      })
    );
    return { status: 200, body: { ok: true, job } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
async function cancelJobAction(id) {
  if (!readJob(id)) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  try {
    await cancelJob2(id);
    return { status: 200, body: { ok: true } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
async function continueJobAction(id, body) {
  if (!readJob(id)) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  try {
    queueReady();
    const result = await continueCharacter(id, body);
    return { status: 200, body: { ok: true, ...result } };
  } catch (error) {
    const failure = failureOf(error);
    return { status: failure.status, body: failure.body };
  }
}
function jobStatus(id) {
  const job = readJob(id);
  if (!job) return { status: 404, body: { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728", id } };
  return { status: 200, body: { ok: true, job, log: readLogTail(id, 40) } };
}

// packages/plugin/src/host/body.ts
async function nodeRequest(req) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : String(value));
  }
  let text = "";
  if (typeof req.body === "string") text = req.body;
  else if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    text = JSON.stringify(req.body);
    if (!headers.get("content-type")) headers.set("content-type", "application/json");
  } else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    text = Buffer.concat(chunks).toString("utf8");
  }
  return new Request(new URL(req.url ?? "/", "http://127.0.0.1").href, {
    method: String(req.method ?? "GET"),
    headers,
    body: text || void 0
  });
}
async function rawRequest(req) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : String(value));
  }
  let body;
  if (Buffer.isBuffer(req.body)) body = req.body;
  else if (typeof req.body === "string") body = Buffer.from(req.body);
  else if (req.body && typeof req.body === "object") {
    body = Buffer.from(JSON.stringify(req.body));
    if (!headers.get("content-type")) headers.set("content-type", "application/json");
  } else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    if (chunks.length) body = Buffer.concat(chunks);
  }
  return new Request(new URL(req.url ?? "/", "http://127.0.0.1").href, {
    method: String(req.method ?? "GET"),
    headers,
    body: body && body.length ? body : void 0
  });
}

// packages/core/src/comic/loras-http.ts
init_lora_store();
init_loras();
import fs45 from "node:fs";
import path43 from "node:path";
function lorasGet() {
  const items = listLoras().map((item) => ({
    name: item.name,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    sizeBytes: item.sizeBytes,
    source: item.source,
    downloads: item.downloads,
    label: item.label,
    kind: item.kind,
    trigger: item.trigger,
    baseModels: item.baseModels,
    strengthHint: item.strengthHint,
    note: item.note,
    downloadUrl: item.downloadUrl,
    downloadNote: item.downloadNote,
    preview: item.preview,
    present: item.present,
    catalogued: item.catalogued,
    usedBy: item.usedBy
  }));
  return Response.json({ ok: true, data: { items }, items });
}
function loraPreviewGet(name2) {
  if (!validLoraName(name2)) return Response.json({ ok: false, error: "Invalid LoRA name" }, { status: 400 });
  const file2 = previewFile(name2);
  if (file2 && !readLoraIndex().items[name2]?.previewRemoved) return new Response(fs45.readFileSync(file2), { headers: { "content-type": "image/" + (path43.extname(file2) === ".jpg" ? "jpeg" : path43.extname(file2).slice(1)), "cache-control": "no-store" } });
  return Response.json({ ok: false, error: "Preview not found" }, { status: 404 });
}

// packages/core/src/comic/loras-import.ts
init_lora_store();
init_paths();
init_loras();
import fs46 from "node:fs";
import path44 from "node:path";
import { createHash, randomUUID as randomUUID3 } from "node:crypto";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
var importJobs = /* @__PURE__ */ new Map();
function startLoraImport(input) {
  parseCivitaiUrl(input);
  const url2 = input.trim();
  for (const job2 of importJobs.values()) {
    if (job2.phase === "completed" || job2.phase === "failed") continue;
    if (job2.url === url2) return { ...job2 };
    throw new Error("\u5DF2\u6709 LoRA \u6B63\u5728\u5BFC\u5165\uFF0C\u8BF7\u7B49\u5F53\u524D\u4E0B\u8F7D\u5B8C\u6210");
  }
  while (importJobs.size >= 50) importJobs.delete(importJobs.keys().next().value);
  const job = { id: randomUUID3(), url: url2, phase: "validating", bytes: 0 };
  importJobs.set(job.id, job);
  void importLoraFromCivitai(url2, (progress) => Object.assign(job, progress)).then(
    (result) => Object.assign(job, { phase: "completed", bytes: result.bytes, result }),
    (error) => Object.assign(job, {
      phase: "failed",
      error: error instanceof Error ? error.message : String(error)
    })
  );
  return { ...job };
}
function getLoraImport(id) {
  const job = importJobs.get(id);
  return job ? { ...job } : void 0;
}
var PROXY_CANDIDATES = resolveProxyCandidates();
function resolveProxyCandidates() {
  const explicit = [
    process.env.CIVITAI_PROXY,
    process.env.HTTPS_PROXY,
    process.env.https_proxy,
    process.env.HTTP_PROXY,
    process.env.http_proxy
  ].map((value) => (value ?? "").trim()).filter(Boolean);
  const local = [
    "http://127.0.0.1:7893",
    "http://127.0.0.1:7897",
    "http://127.0.0.1:10808",
    "http://127.0.0.1:10809",
    "http://127.0.0.1:7890"
  ];
  return [.../* @__PURE__ */ new Set([...explicit, ...local])];
}
var CIVITAI_SITES = ["civitai.com", "civitai.red"];
function civitaiSite(hostname) {
  const host = hostname.toLowerCase();
  for (const site of CIVITAI_SITES) {
    if (host === site || host.endsWith(`.${site}`)) return site;
  }
  return null;
}
function fail2(message) {
  throw new Error(message);
}
function parseCivitaiUrl(input) {
  const text = input.trim();
  if (!text) fail2("\u94FE\u63A5\u662F\u7A7A\u7684");
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
  let url2;
  try {
    url2 = new URL(withScheme);
  } catch {
    fail2("\u770B\u8D77\u6765\u4E0D\u662F\u5B8C\u6574\u94FE\u63A5\uFF0C\u8BF7\u8D34 https://civitai.com/... \u6216 https://civitai.red/... \u7684\u5730\u5740");
  }
  const site = civitaiSite(url2.hostname);
  if (!site) fail2("\u53EA\u652F\u6301 civitai.com / civitai.red \u7684\u94FE\u63A5");
  if (!["http:", "https:"].includes(url2.protocol) || url2.username || url2.password)
    fail2("\u8BF7\u4F7F\u7528 http / https \u7684 Civitai \u94FE\u63A5");
  const fromQuery = Number(url2.searchParams.get("modelVersionId") ?? "");
  const downloadMatch = /\/api\/download\/models\/(\d+)/i.exec(url2.pathname);
  const modelMatch = /\/models\/(\d+)/i.exec(url2.pathname);
  if (Number.isInteger(fromQuery) && fromQuery > 0)
    return { versionId: fromQuery, modelId: modelMatch ? Number(modelMatch[1]) : void 0, site };
  if (downloadMatch) return { versionId: Number(downloadMatch[1]), site };
  if (modelMatch) return { modelId: Number(modelMatch[1]), site };
  fail2("\u94FE\u63A5\u91CC\u6CA1\u627E\u5230\u6A21\u578B\u7F16\u53F7\uFF08/models/<id> \u6216 modelVersionId\uFF09");
}
async function pickDispatcher(proxy) {
  try {
    const undici = await import("undici");
    return new undici.ProxyAgent({ uri: proxy, connectTimeout: 8e3 });
  } catch {
    return null;
  }
}
async function tryInOrder(steps) {
  let lastError = null;
  for (const step of steps) {
    try {
      return await step();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError ?? "\u5168\u90E8\u5931\u8D25"));
}
function viaProxy(proxy, attempt) {
  return async () => {
    const dispatcher = await pickDispatcher(proxy);
    if (!dispatcher) throw new Error(`\u4EE3\u7406 ${proxy} \u8D77\u4E0D\u6765\uFF08undici \u4E0D\u53EF\u7528\uFF09`);
    try {
      return await attempt(dispatcher);
    } finally {
      await dispatcher.close?.();
    }
  };
}
async function getJson(url2) {
  const attempt = async (dispatcher) => {
    const response = await fetch(url2, {
      headers: { accept: "application/json", "user-agent": "local-ai-workstation/1.0" },
      signal: AbortSignal.timeout(2e4),
      ...dispatcher ? { dispatcher } : {}
    });
    if (!response.ok) throw new Error(`Civitai \u8FD4\u56DE HTTP ${response.status}`);
    return await response.json();
  };
  return await tryInOrder([
    () => attempt(),
    ...PROXY_CANDIDATES.map((proxy) => viaProxy(proxy, (dispatcher) => attempt(dispatcher)))
  ]);
}
async function downloadTo(url2, dest, options = {}) {
  const attempt = async (dispatcher) => {
    const response = await fetch(url2, {
      headers: { "user-agent": "local-ai-workstation/1.0" },
      redirect: "follow",
      signal: AbortSignal.timeout(options.model ? 30 * 6e4 : 3e4),
      ...dispatcher ? { dispatcher } : {}
    });
    if (response.status === 401) throw new Error("Civitai \u8BA4\u8BC1\u5931\u8D25\uFF1A\u8BF7\u5728\u5DE5\u4F5C\u7AD9\u8BBE\u7F6E\u7684 Civitai \u9875\u9762\u914D\u7F6E\u6709\u6548 Token\uFF0C\u5E76\u786E\u8BA4\u8D26\u53F7\u6709\u8BE5\u6A21\u578B\u7684\u4E0B\u8F7D\u6743\u9650");
    if (!response.ok || !response.body) throw new Error(`\u4E0B\u8F7D\u5931\u8D25 HTTP ${response.status}`);
    const contentType = response.headers.get("content-type") ?? "";
    if (options.model && /text\/|json|html/i.test(contentType)) {
      await response.body.cancel();
      throw new Error("\u4E0B\u8F7D\u5730\u5740\u8FD4\u56DE\u4E86\u7F51\u9875\u6216\u9519\u8BEF\u4FE1\u606F\uFF0C\u6CA1\u6709\u8FD4\u56DE LoRA \u6587\u4EF6");
    }
    fs46.mkdirSync(path44.dirname(dest), { recursive: true });
    const tmp = `${dest}.${randomUUID3()}.part`;
    let bytes = 0;
    const length = Number(response.headers.get("content-length"));
    const totalBytes = length > 0 && !response.headers.get("content-encoding") ? length : void 0;
    const hash2 = options.sha256 ? createHash("sha256") : void 0;
    options.onProgress?.(0, totalBytes);
    try {
      const meter = new Transform({
        transform(chunk, _encoding, callback) {
          bytes += chunk.length;
          hash2?.update(chunk);
          options.onProgress?.(bytes, totalBytes);
          callback(null, chunk);
        }
      });
      await pipeline(Readable.fromWeb(response.body), meter, fs46.createWriteStream(tmp));
      if (!bytes || totalBytes !== void 0 && bytes !== totalBytes) throw new Error("\u4E0B\u8F7D\u6587\u4EF6\u4E0D\u5B8C\u6574\uFF0C\u8BF7\u91CD\u8BD5");
      if (hash2 && hash2.digest("hex").toLowerCase() !== options.sha256.toLowerCase())
        throw new Error("LoRA \u7684 SHA256 \u6821\u9A8C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5");
      if (options.model) validateSafetensors(tmp);
      fs46.renameSync(tmp, dest);
      return { bytes, contentType };
    } finally {
      fs46.rmSync(tmp, { force: true });
    }
  };
  return await tryInOrder([
    ...PROXY_CANDIDATES.map((proxy) => viaProxy(proxy, (dispatcher) => attempt(dispatcher))),
    () => attempt()
  ]);
}
function validateSafetensors(file2) {
  const fd = fs46.openSync(file2, "r");
  try {
    const size = fs46.fstatSync(fd).size;
    const prefix = Buffer.alloc(8);
    if (fs46.readSync(fd, prefix, 0, 8, 0) !== 8) fail2("LoRA \u6587\u4EF6\u4E0D\u5B8C\u6574");
    const headerSize = Number(prefix.readBigUInt64LE());
    if (!Number.isSafeInteger(headerSize) || headerSize < 2 || headerSize > 100 * 1024 * 1024 || headerSize + 8 >= size)
      fail2("\u4E0B\u8F7D\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u7684 safetensors \u6743\u91CD");
    const header = Buffer.alloc(headerSize);
    fs46.readSync(fd, header, 0, headerSize, 8);
    const tensors = JSON.parse(header.toString("utf8"));
    if (!tensors || typeof tensors !== "object" || Array.isArray(tensors)) fail2("LoRA \u6743\u91CD\u5934\u683C\u5F0F\u4E0D\u6B63\u786E");
    const ranges = Object.entries(tensors).filter(([key]) => key !== "__metadata__").map(([, tensor]) => {
      const offsets = tensor?.data_offsets;
      if (!Array.isArray(offsets) || offsets.length !== 2 || !offsets.every(Number.isSafeInteger) || offsets[0] < 0 || offsets[1] < offsets[0])
        fail2("LoRA \u6743\u91CD\u6570\u636E\u8303\u56F4\u4E0D\u6B63\u786E");
      return offsets;
    }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let end = 0;
    for (const range of ranges) {
      if (range[0] !== end) fail2("LoRA \u6743\u91CD\u6570\u636E\u4E0D\u8FDE\u7EED");
      end = range[1];
    }
    if (!ranges.length || end !== size - headerSize - 8) fail2("LoRA \u6743\u91CD\u6570\u636E\u4E0D\u5B8C\u6574");
  } finally {
    fs46.closeSync(fd);
  }
}
function toMirror(rawUrl, site) {
  if (site !== "civitai.red") return rawUrl;
  try {
    const url2 = new URL(rawUrl);
    if (url2.hostname.toLowerCase() !== "civitai.com") return rawUrl;
    url2.hostname = "civitai.red";
    return url2.toString();
  } catch {
    return rawUrl;
  }
}
async function downloadFirst(urls, dest, options) {
  let lastError = null;
  for (const url2 of new Set(urls)) {
    try {
      return await downloadTo(url2, dest, options);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError ?? "\u4E0B\u8F7D\u5931\u8D25"));
}
function imageExtension(contentType, url2) {
  const type = contentType.toLowerCase();
  for (const [needle, ext] of [
    ["png", "png"],
    ["webp", "webp"],
    ["avif", "avif"],
    ["gif", "gif"],
    ["jpeg", "jpg"],
    ["jpg", "jpg"]
  ]) {
    if (type.includes(needle)) return ext;
  }
  const fromUrl = /\.(jpe?g|png|webp|avif|gif)(?:$|[?#])/i.exec(url2);
  return fromUrl ? fromUrl[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
}
var PREVIEW_EXTS = ["jpg", "jpeg", "png", "webp", "gif", "avif"];
function triggerFromTrainedWords(words) {
  const first = words.map((word) => word.replace(/\s+/g, " ").trim()).find(Boolean) ?? "";
  if (!first) return "";
  const LIMIT = 200;
  if (first.length <= LIMIT) return first;
  const head = first.slice(0, LIMIT);
  let depth = 0;
  let safe = 0;
  for (let index = 0; index < head.length; index += 1) {
    const char = head[index];
    if (char === "(") depth += 1;
    else if (char === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0 && (char === "," || char === "." || char === "\u3002")) safe = index;
  }
  return (safe > 60 ? head.slice(0, safe) : head).trim().replace(/[,.;、。\s]+$/, "");
}
function safeFileName(raw) {
  const base3 = path44.basename(raw).replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim();
  if (!base3) fail2("Civitai \u7ED9\u7684\u6587\u4EF6\u540D\u4E0D\u5408\u6CD5");
  const name2 = base3.replace(/\.(safetensors|ckpt|pt)$/i, "");
  return `${name2}.safetensors`;
}
function readLoraCatalog() {
  const file2 = path44.join(COMIC_PATHS.scripts, "loras.json");
  if (!fs46.existsSync(file2)) return { items: {} };
  try {
    const parsed = JSON.parse(fs46.readFileSync(file2, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || parsed.items !== void 0 && (!parsed.items || typeof parsed.items !== "object" || Array.isArray(parsed.items)))
      fail2("LoRA \u6E05\u5355\u683C\u5F0F\u4E0D\u6B63\u786E");
    return { ...parsed, items: parsed.items ?? {} };
  } catch {
    fail2("LoRA \u6E05\u5355\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u5148\u4FEE\u590D loras.json \u540E\u518D\u5BFC\u5165");
  }
}
function writeLoraCatalog(catalog) {
  const file2 = path44.join(COMIC_PATHS.scripts, "loras.json");
  fs46.mkdirSync(path44.dirname(file2), { recursive: true });
  const tmp = `${file2}.${randomUUID3()}.tmp`;
  try {
    fs46.writeFileSync(tmp, `${JSON.stringify(catalog, null, 2)}
`, "utf8");
    fs46.renameSync(tmp, file2);
  } finally {
    fs46.rmSync(tmp, { force: true });
  }
}
async function importLoraFromCivitai(input, onProgress) {
  onProgress?.({ phase: "validating", bytes: 0 });
  readLoraCatalog();
  const { modelId, versionId: directVersion, site } = parseCivitaiUrl(input);
  const base3 = `https://${site}`;
  let versionId = directVersion;
  if (!versionId && modelId) {
    const model = await getJson(`${base3}/api/v1/models/${modelId}`);
    const versions = model.modelVersions ?? [];
    versionId = Number(versions[0]?.id ?? 0);
    if (!versionId) fail2("\u8FD9\u4E2A\u6A21\u578B\u8FD8\u6CA1\u6709\u53EF\u7528\u7248\u672C");
  }
  if (!versionId) fail2("\u6CA1\u89E3\u6790\u51FA\u7248\u672C\u53F7");
  const version2 = await getJson(`${base3}/api/v1/model-versions/${versionId}`);
  if (!version2.model?.type || !["lora", "locon"].includes(version2.model.type.toLowerCase()))
    fail2("\u8FD9\u4E2A\u94FE\u63A5\u4E0D\u662F LoRA \u6A21\u578B\uFF0C\u8BF7\u9009\u62E9 LoRA / LoCon");
  const candidates = (version2.files ?? []).filter(
    (item) => item.type === "Model" && /\.safetensors$/i.test(item.name ?? "") && (!item.metadata?.format || item.metadata.format.toLowerCase() === "safetensor" || item.metadata.format.toLowerCase() === "safetensors")
  );
  const file2 = candidates.find((item) => item.primary) ?? candidates[0];
  if (!file2?.downloadUrl) fail2("\u8FD9\u4E2A\u7248\u672C\u6CA1\u6709\u53EF\u4E0B\u8F7D\u7684 safetensors \u6743\u91CD\uFF08\u53EF\u80FD\u8981\u767B\u5F55\u6216\u5DF2\u4E0B\u67B6\uFF09");
  const url2 = new URL(file2.downloadUrl);
  const token = getCivitaiToken();
  if (token) url2.searchParams.set("token", token);
  const direct = url2.toString();
  const name2 = safeFileName(file2.name ?? `${version2.model?.name ?? "lora"}-${versionId}.safetensors`);
  const dest = path44.join(lorasWeightDir(), name2);
  const grab = await downloadFirst([toMirror(direct, site), direct], dest, {
    model: true,
    sha256: file2.hashes?.SHA256,
    onProgress: (bytes2, totalBytes) => onProgress?.({ phase: "downloading", name: name2, bytes: bytes2, totalBytes })
  });
  const bytes = grab.bytes;
  onProgress?.({ phase: "preview", name: name2, bytes });
  let preview = false;
  const images = (version2.images ?? []).filter((item) => typeof item.url === "string" && item.url);
  const image = images.find((item) => item.type === "image" && !/\.(mp4|webm)$/i.test(item.url ?? "")) ?? images.find((item) => !/\.(mp4|webm)$/i.test(item.url ?? ""));
  if (image?.url) {
    const staging = path44.join(lorasWeightDir(), `${name2}.preview.download`);
    try {
      const shot = await downloadTo(image.url, staging);
      const ext = imageExtension(shot.contentType, image.url);
      fs46.renameSync(staging, path44.join(lorasWeightDir(), `${name2}.preview.${ext}`));
      for (const other of PREVIEW_EXTS) {
        if (other === ext) continue;
        const stale = path44.join(lorasWeightDir(), `${name2}.preview.${other}`);
        if (fs46.existsSync(stale)) fs46.rmSync(stale, { force: true });
      }
      preview = true;
    } catch {
      if (fs46.existsSync(staging)) fs46.rmSync(staging, { force: true });
      preview = false;
    }
  }
  const label = `${version2.model?.name ?? name2}${version2.name ? ` \xB7 ${version2.name}` : ""}`.slice(0, 80);
  const trained = (version2.trainedWords ?? []).filter(Boolean);
  const trigger = triggerFromTrainedWords(trained);
  const kind = trigger && (trained[0] ?? "").length <= 60 ? "character" : "style";
  const note = (version2.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 240);
  const catalog = readLoraCatalog();
  catalog.items[name2] = {
    label,
    kind,
    ...trigger ? { trigger } : {},
    baseModels: version2.baseModel ? [version2.baseModel] : [],
    ...note ? { note } : {},
    downloadUrl: input.trim()
  };
  changeLoraIndex((index) => {
    writeLoraCatalog(catalog);
    index.deleted = index.deleted.filter((deleted) => deleted !== name2);
  });
  return { name: name2, label, bytes, preview, versionId, source: input.trim() };
}

// packages/core/src/comic/models-http.ts
init_models();
init_paths();
init_spec();
import fs47 from "node:fs";
function modelsPayload() {
  return {
    current: currentDefaultModelVersion(),
    items: listModelManifests().map((item) => ({ ...item, files: modelFiles(item) })),
    issues: checkModels()
  };
}
function modelsGet() {
  return Response.json(modelsPayload());
}
async function modelsPost(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" }, { status: 400 });
  }
  const record = body && typeof body === "object" ? body : {};
  if (record.action !== "use" || typeof record.id !== "string" || !record.id) {
    return Response.json({ ok: false, error: "\u9700\u8981 { action: 'use', id }" }, { status: 400 });
  }
  try {
    readModelManifest(record.id);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ ok: false, error: message }, { status: 404 });
  }
  const raw = JSON.parse(fs47.readFileSync(COMIC_PATHS.promptLib, "utf8"));
  const note = typeof raw.model?._note === "string" ? raw.model._note : void 0;
  raw.model = note ? { version: record.id, _note: note } : { version: record.id };
  writePromptLib(raw);
  return Response.json(modelsPayload());
}

// packages/core/src/models/downloader.ts
import crypto from "node:crypto";
import fs48 from "node:fs";
import path45 from "node:path";
var jobs = /* @__PURE__ */ new Map();
function now() {
  return Date.now();
}
function snapshot(active) {
  return { ...active.job, updatedAt: now() };
}
function downloadJobs() {
  return [...jobs.values()].map(snapshot);
}
function downloadJob(id) {
  const active = jobs.get(id);
  return active ? snapshot(active) : null;
}
async function sha256(file2) {
  return new Promise((resolve3, reject2) => {
    const hash2 = crypto.createHash("sha256");
    const stream = fs48.createReadStream(file2);
    stream.on("data", (chunk) => hash2.update(chunk));
    stream.on("error", reject2);
    stream.on("end", () => resolve3(hash2.digest("hex")));
  });
}
async function downloadOne(item, job, signal) {
  const target = targetPath(item);
  const part = `${target}.part`;
  fs48.mkdirSync(path45.dirname(target), { recursive: true });
  const existing = fs48.existsSync(part) ? fs48.statSync(part).size : 0;
  const urls = item.urls.filter(Boolean);
  if (!urls.length) throw new Error("\u8FD9\u4E2A\u6761\u76EE\u6CA1\u6709\u76F4\u94FE\uFF1B\u8BF7\u6309 source \u624B\u52A8\u4E0B\u8F7D");
  let lastError = null;
  for (const url2 of urls) {
    try {
      job.state = "running";
      job.bytes = existing;
      job.error = void 0;
      const headers = {
        "user-agent": "Mozilla/5.0 LocalAI-ModelDownloader/1.0"
      };
      if (existing > 0) headers.range = `bytes=${existing}-`;
      const response = await fetch(url2, { headers, signal, redirect: "follow" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const ranged = response.status === 206 && existing > 0;
      const length = Number(response.headers.get("content-length") ?? 0);
      const totalHeader = Number((response.headers.get("content-range") ?? "").split("/").pop());
      job.total = Number.isFinite(totalHeader) && totalHeader > 0 ? totalHeader : existing + length;
      job.bytes = ranged ? existing : 0;
      const stream = fs48.createWriteStream(part, { flags: ranged ? "a" : "w" });
      if (!response.body) throw new Error("\u54CD\u5E94\u6CA1\u6709 body");
      const reader = response.body.getReader();
      try {
        for (; ; ) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            job.bytes += value.byteLength;
            job.updatedAt = now();
            if (!stream.write(Buffer.from(value))) {
              await new Promise((resolve3) => stream.once("drain", () => resolve3()));
            }
          }
        }
      } finally {
        await new Promise((resolve3, reject2) => {
          stream.end(() => resolve3());
          stream.on("error", reject2);
        });
      }
      if (item.sha256) {
        const got = await sha256(part);
        if (got.toLowerCase() !== item.sha256.toLowerCase()) {
          fs48.rmSync(part, { force: true });
          throw new Error(`SHA256 \u4E0D\u5339\u914D\uFF08\u671F\u671B ${item.sha256.slice(0, 12)}\u2026\uFF0C\u5B9E\u9645 ${got.slice(0, 12)}\u2026\uFF09`);
        }
      }
      fs48.renameSync(part, target);
      job.bytes = item.bytes || job.bytes;
      job.total = item.bytes || job.total;
      job.state = "done";
      return;
    } catch (error) {
      if (signal.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("\u4E0B\u8F7D\u5931\u8D25");
}
function startDownload(id) {
  const item = itemById(id);
  if (!item) throw new Error(`catalog \u91CC\u6CA1\u6709 ${id}`);
  const current3 = jobs.get(id);
  if (current3 && (current3.job.state === "running" || current3.job.state === "queued")) return snapshot(current3);
  const installed = catalogView().find((entry) => entry.id === id)?.status === "installed";
  if (installed) {
    throw new Error("\u5DF2\u5B89\u88C5\uFF08\u672C\u5730\u5B57\u8282\u6570\u4E0E\u76EE\u5F55\u4E00\u81F4\uFF09\uFF0C\u4E0D\u91CD\u590D\u4E0B\u8F7D\uFF1B\u8981\u91CD\u88C5\u8BF7\u5148\u624B\u52A8\u5220\u9664\u8BE5\u6587\u4EF6");
  }
  const controller = new AbortController();
  const job = {
    id,
    label: item.label,
    state: "queued",
    bytes: 0,
    total: item.bytes,
    startedAt: now(),
    updatedAt: now()
  };
  const active = { job, controller };
  jobs.set(id, active);
  void (async () => {
    try {
      await downloadOne(item, job, controller.signal);
    } catch (error) {
      if (controller.signal.aborted) {
        job.state = "cancelled";
        job.error = "\u5DF2\u53D6\u6D88";
      } else {
        job.state = "error";
        job.error = error instanceof Error ? error.message : String(error);
      }
    } finally {
      job.updatedAt = now();
    }
  })();
  return snapshot(active);
}
function cancelDownload(id) {
  const active = jobs.get(id);
  if (!active) return null;
  active.controller.abort();
  active.job.state = "cancelled";
  active.job.error = "\u5DF2\u53D6\u6D88";
  active.job.updatedAt = now();
  return snapshot(active);
}
async function verifyItem(id) {
  const item = itemById(id);
  if (!item) throw new Error(`catalog \u91CC\u6CA1\u6709 ${id}`);
  const target = targetPath(item);
  if (!fs48.existsSync(target)) throw new Error("\u6587\u4EF6\u4E0D\u5B58\u5728");
  const actual = await sha256(target);
  return { ok: actual.toLowerCase() === item.sha256.toLowerCase(), expected: item.sha256, actual };
}

// packages/core/src/models/http.ts
function catalogGet() {
  return Response.json({
    ok: true,
    items: catalogView().map((item) => ({
      ...item,
      download: downloadJob(item.id) ?? null
    })),
    downloads: downloadJobs()
  });
}
function catalogDownloadStart(id) {
  try {
    const job = startDownload(id);
    return Response.json({ ok: true, job });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 400 });
  }
}
function catalogDownloadCancel(id) {
  const job = cancelDownload(id);
  if (!job) return Response.json({ ok: false, error: "\u6CA1\u6709\u8FD9\u4E2A\u4E0B\u8F7D\u4EFB\u52A1" }, { status: 404 });
  return Response.json({ ok: true, job });
}
async function catalogVerify(id) {
  try {
    return Response.json(await verifyItem(id));
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 400 });
  }
}

// packages/plugin/src/host/cloud-route.ts
import fs50 from "node:fs";

// packages/core/src/cloud/client.ts
function base2(url2) {
  return url2.replace(/\/+$/, "");
}
async function cloudHealth(url2) {
  try {
    const response = await fetch(`${base2(url2)}/system_stats`, { signal: AbortSignal.timeout(8e3) });
    if (!response.ok) return { ok: false, detail: `HTTP ${response.status}` };
    const body = await response.json();
    const device = body.devices?.[0];
    const vram = device?.vram_total ? `${Math.round(device.vram_total / 1024 ** 3)} GB` : "?";
    return {
      ok: true,
      detail: `ComfyUI ${body.system?.comfyui_version ?? "?"} \xB7 ${device?.name ?? "?"} \xB7 ${vram}`
    };
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : String(error) };
  }
}
async function uploadImage(url2, data, filename) {
  const form = new FormData();
  form.append("image", new Blob([new Uint8Array(data)], { type: "image/png" }), filename);
  form.append("overwrite", "true");
  const response = await fetch(`${base2(url2)}/upload/image`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(12e4)
  });
  if (!response.ok) throw new Error(`\u4E0A\u4F20\u56FE\u7247\u5931\u8D25\uFF1AHTTP ${response.status}`);
  const body = await response.json();
  if (!body.name) throw new Error("\u4E0A\u4F20\u56FE\u7247\u5931\u8D25\uFF1A\u8FDC\u7AEF\u6CA1\u8FD4\u56DE\u6587\u4EF6\u540D");
  return body.subfolder ? `${body.subfolder}/${body.name}` : body.name;
}
async function submitPrompt(url2, graph) {
  const response = await fetch(`${base2(url2)}/prompt`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt: graph, client_id: "local-ai-workstation" }),
    signal: AbortSignal.timeout(6e4)
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`\u63D0\u4EA4\u5931\u8D25\uFF1AHTTP ${response.status} ${text.slice(0, 400)}`);
  const body = JSON.parse(text);
  if (!body.prompt_id) throw new Error(`\u63D0\u4EA4\u5931\u8D25\uFF1A${JSON.stringify(body).slice(0, 400)}`);
  return body.prompt_id;
}
async function pollPrompt(url2, promptId) {
  const response = await fetch(`${base2(url2)}/history/${encodeURIComponent(promptId)}`, {
    signal: AbortSignal.timeout(2e4)
  });
  if (response.ok) {
    const body = await response.json();
    const entry = body[promptId];
    if (entry) {
      const status = entry.status ?? {};
      if (status.status_str === "error") {
        return { status: "failed", error: JSON.stringify(status.messages ?? "").slice(0, 600) };
      }
      if (status.completed || status.status_str === "success") {
        const outputs = [];
        for (const node of Object.values(entry.outputs ?? {})) {
          const record = node;
          for (const value of Object.values(record)) {
            if (!Array.isArray(value)) continue;
            for (const item of value) {
              const file2 = item;
              if (file2?.filename && /\.(webp|mp4|webm|gif|png)$/i.test(file2.filename)) {
                outputs.push({
                  promptId,
                  filename: file2.filename,
                  subfolder: file2.subfolder ?? "",
                  type: file2.type ?? "output"
                });
              }
            }
          }
        }
        return { status: "succeeded", outputs };
      }
    }
  }
  try {
    const queue = await fetch(`${base2(url2)}/queue`, { signal: AbortSignal.timeout(1e4) });
    if (queue.ok) {
      const body = await queue.json();
      return {
        status: "running",
        running: body.queue_running?.length ?? 0,
        queued: body.queue_pending?.length ?? 0
      };
    }
  } catch {
  }
  return { status: "running" };
}
async function downloadFile(url2, file2) {
  const query = new URLSearchParams({ filename: file2.filename, subfolder: file2.subfolder, type: file2.type });
  const response = await fetch(`${base2(url2)}/view?${query.toString()}`, { signal: AbortSignal.timeout(18e4) });
  if (!response.ok) throw new Error(`\u4E0B\u8F7D\u4EA7\u7269\u5931\u8D25\uFF1AHTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

// packages/core/src/cloud/wan.ts
var UNET_HIGH = "wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors";
var UNET_LOW = "wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors";
var LORA_HIGH = "wan2.2_i2v_lightx2v_4steps_lora_v1_high_noise.safetensors";
var LORA_LOW = "wan2.2_i2v_lightx2v_4steps_lora_v1_low_noise.safetensors";
var TEXT_ENCODER = "umt5_xxl_fp8_e4m3fn_scaled.safetensors";
var VAE = "wan_2.1_vae.safetensors";
function buildWanGraph(params) {
  const steps = params.steps ?? 4;
  const half = Math.max(1, Math.round(steps / 2));
  const cfg = params.cfg ?? 1;
  const shift = params.shift ?? 5;
  const seed = params.seed ?? Math.floor(Math.random() * 1e15);
  const fps = params.fps ?? 16;
  const link = (id, index = 0) => [id, index];
  return {
    "1": { class_type: "UNETLoader", inputs: { unet_name: UNET_HIGH, weight_dtype: "default" } },
    "2": {
      class_type: "LoraLoaderModelOnly",
      inputs: { model: link("1"), lora_name: LORA_HIGH, strength_model: 1 }
    },
    "3": { class_type: "ModelSamplingSD3", inputs: { model: link("2"), shift } },
    "4": { class_type: "UNETLoader", inputs: { unet_name: UNET_LOW, weight_dtype: "default" } },
    "5": {
      class_type: "LoraLoaderModelOnly",
      inputs: { model: link("4"), lora_name: LORA_LOW, strength_model: 1 }
    },
    "6": { class_type: "ModelSamplingSD3", inputs: { model: link("5"), shift } },
    "7": {
      class_type: "CLIPLoader",
      inputs: { clip_name: TEXT_ENCODER, type: "wan", device: "default" }
    },
    "8": { class_type: "VAELoader", inputs: { vae_name: VAE } },
    "9": { class_type: "CLIPTextEncode", inputs: { clip: link("7"), text: params.positive } },
    "10": { class_type: "CLIPTextEncode", inputs: { clip: link("7"), text: params.negative } },
    "11": { class_type: "LoadImage", inputs: { image: params.imageName } },
    "12": {
      class_type: "WanImageToVideo",
      inputs: {
        positive: link("9"),
        negative: link("10"),
        vae: link("8"),
        width: params.width,
        height: params.height,
        length: params.length,
        batch_size: 1,
        start_image: link("11")
      }
    },
    "13": {
      class_type: "KSamplerAdvanced",
      inputs: {
        model: link("3"),
        positive: link("12", 0),
        negative: link("12", 1),
        latent_image: link("12", 2),
        add_noise: "enable",
        noise_seed: seed,
        steps,
        cfg,
        sampler_name: "euler",
        scheduler: "simple",
        start_at_step: 0,
        end_at_step: half,
        return_with_leftover_noise: "enable"
      }
    },
    "14": {
      class_type: "KSamplerAdvanced",
      inputs: {
        model: link("6"),
        positive: link("12", 0),
        negative: link("12", 1),
        latent_image: link("13", 0),
        add_noise: "disable",
        noise_seed: seed,
        steps,
        cfg,
        sampler_name: "euler",
        scheduler: "simple",
        start_at_step: half,
        end_at_step: 1e4,
        return_with_leftover_noise: "disable"
      }
    },
    "15": { class_type: "VAEDecode", inputs: { samples: link("14", 0), vae: link("8") } },
    "16": {
      class_type: "SaveAnimatedWEBP",
      inputs: {
        images: link("15", 0),
        filename_prefix: "wan22_i2v",
        fps,
        lossless: false,
        quality: 90,
        method: "default"
      }
    }
  };
}

// packages/core/src/cloud/jobs.ts
import fs49 from "fs";
import path46 from "path";
import { execFile as execFile3 } from "child_process";
init_env();
var jobs2 = /* @__PURE__ */ new Map();
function jobDir2(id, root) {
  return path46.join(root, "work", "cloud", id);
}
function getJob2(id) {
  return jobs2.get(id);
}
function listJobs3() {
  return [...jobs2.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
}
function asset(root, id, file2) {
  return path46.join(jobDir2(id, root), file2);
}
function runFfmpeg2(args) {
  return new Promise((resolve3, reject2) => {
    execFile3(ffmpegPath(process.env.WS_ROOT ?? "D:/Local_AI"), args, { windowsHide: true }, (error) => {
      if (error) reject2(error);
      else resolve3();
    });
  });
}
var DEFAULT_NEGATIVE = "blurry, low quality, distorted face, deformed hands, extra fingers, warped limbs, flicker, jitter, oversaturated, watermark, text, sudden camera cuts, morphing, melting features";
function startJob3(request, root) {
  const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const job = {
    id,
    status: "running",
    phase: "\u51C6\u5907",
    message: "\u4E0A\u4F20\u9996\u5E27\u2026",
    createdAt: Date.now(),
    remoteUrl: request.url
  };
  jobs2.set(id, job);
  fs49.mkdirSync(jobDir2(id, root), { recursive: true });
  void runJob(job, request, root);
  return job;
}
async function runJob(job, request, root) {
  const dir = jobDir2(job.id, root);
  try {
    const health = await cloudHealth(request.url);
    if (!health.ok) throw new Error(`\u8FDE\u4E0D\u4E0A\u8FDC\u7AEF ComfyUI\uFF1A${health.detail}`);
    const bytes = Buffer.from(request.imageBase64.replace(/^data:[^;]+;base64,/, ""), "base64");
    if (!bytes.length) throw new Error("\u9996\u5E27\u56FE\u7247\u662F\u7A7A\u7684");
    const name2 = request.filename?.replace(/[^\w.-]/g, "_") || `cloud_${job.id}.png`;
    fs49.writeFileSync(path46.join(dir, name2), bytes);
    job.phase = "\u4E0A\u4F20\u9996\u5E27";
    const remoteImage = await uploadImage(request.url, bytes, name2);
    job.phase = "\u63D0\u4EA4\u5DE5\u4F5C\u6D41";
    job.message = "\u8FDC\u7AEF\u6392\u961F\u4E2D\u2026";
    const graph = buildWanGraph({
      positive: request.positive,
      negative: request.negative?.trim() || DEFAULT_NEGATIVE,
      imageName: remoteImage,
      width: request.width ?? 832,
      height: request.height ?? 480,
      length: request.length ?? 33,
      steps: request.steps ?? 4,
      cfg: request.cfg ?? 1,
      shift: request.shift ?? 5,
      seed: request.seed,
      fps: request.fps ?? 16
    });
    const promptId = await submitPrompt(request.url, graph);
    job.phase = "\u8FDC\u7AEF\u751F\u6210";
    const started = Date.now();
    let outputs;
    for (; ; ) {
      await new Promise((resolve3) => setTimeout(resolve3, 4e3));
      const progress = await pollPrompt(request.url, promptId);
      job.message = progress.status === "failed" ? progress.error ?? "\u751F\u6210\u5931\u8D25" : `\u8FDC\u7AEF\u8FD0\u884C\u4E2D\uFF08\u961F\u5217 ${progress.queued ?? 0}\uFF0C\u8FD0\u884C ${progress.running ?? 0}\uFF09\uFF0C\u5DF2\u7B49 ${Math.round((Date.now() - started) / 1e3)}s`;
      if (progress.status === "failed") throw new Error(progress.error ?? "\u8FDC\u7AEF\u751F\u6210\u5931\u8D25");
      if (progress.status === "succeeded") {
        outputs = progress.outputs;
        break;
      }
      if (Date.now() - started > 30 * 60 * 1e3) throw new Error("\u7B49\u592A\u4E45\uFF0830 \u5206\u949F\uFF09\uFF0C\u653E\u5F03");
    }
    if (!outputs?.length) throw new Error("\u8FDC\u7AEF\u6CA1\u6709\u8FD4\u56DE\u89C6\u9891\u6587\u4EF6");
    job.phase = "\u4E0B\u8F7D\u4EA7\u7269";
    const raw = await downloadFile(request.url, outputs[0]);
    const ext = path46.extname(outputs[0].filename) || ".webp";
    const rawPath = asset(root, job.id, `raw${ext}`);
    fs49.writeFileSync(rawPath, raw);
    job.phase = "\u8F6C\u7801";
    const mp4 = asset(root, job.id, "clip.mp4");
    await runFfmpeg2(["-y", "-i", rawPath, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-an", mp4]);
    const poster = asset(root, job.id, "poster.jpg");
    await runFfmpeg2(["-y", "-i", mp4, "-frames:v", "1", poster]).catch(() => void 0);
    job.videoPath = mp4;
    if (fs49.existsSync(poster)) job.posterPath = poster;
    job.status = "succeeded";
    job.phase = "\u5B8C\u6210";
    job.message = "\u751F\u6210\u5B8C\u6210";
  } catch (error) {
    job.status = "failed";
    job.phase = "\u5931\u8D25";
    job.error = error instanceof Error ? error.message : String(error);
    job.message = job.error;
  }
}

// packages/plugin/src/host/cloud-route.ts
function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(text);
}
async function readJsonSafe(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf-8");
  if (!text.trim()) return {};
  return JSON.parse(text);
}
function cloudView(job) {
  if (!job) return null;
  return {
    id: job.id,
    status: job.status,
    phase: job.phase,
    message: job.message,
    error: job.error ?? null,
    createdAt: job.createdAt,
    hasVideo: Boolean(job.videoPath && fs50.existsSync(job.videoPath)),
    videoUrl: job.videoPath ? `/cloud/job/${job.id}/video` : null,
    posterUrl: job.posterPath ? `/cloud/job/${job.id}/poster` : null
  };
}
async function handleCloud(req, res, path53) {
  if (path53 === "/cloud/health" && req.method === "GET") {
    const url2 = new URL(req.url ?? "/", "http://127.0.0.1").searchParams.get("url") ?? "";
    if (!url2) {
      sendJson(res, 400, { ok: false, error: "\u7F3A url" });
      return true;
    }
    sendJson(res, 200, await cloudHealth(url2));
    return true;
  }
  if (path53 === "/cloud/wan" && req.method === "POST") {
    let body;
    try {
      body = await readJsonSafe(req);
    } catch {
      sendJson(res, 400, { ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" });
      return true;
    }
    if (!body?.url || !/^https?:\/\//.test(body.url)) {
      sendJson(res, 400, { ok: false, error: "\u7F3A\u8FDC\u7AEF\u5730\u5740\uFF08\u8981\u4EE5 http:// \u5F00\u5934\uFF09" });
      return true;
    }
    if (!body?.imageBase64) {
      sendJson(res, 400, { ok: false, error: "\u7F3A\u9996\u5E27\u56FE\u7247" });
      return true;
    }
    if (!body?.positive?.trim()) {
      sendJson(res, 400, { ok: false, error: "\u7F3A\u63D0\u793A\u8BCD" });
      return true;
    }
    const job = startJob3(body, localAiRoot());
    sendJson(res, 200, { ok: true, job: cloudView(job) });
    return true;
  }
  if (path53 === "/cloud/jobs" && req.method === "GET") {
    sendJson(res, 200, { ok: true, jobs: listJobs3().map((job) => cloudView(job)) });
    return true;
  }
  const one = /^\/cloud\/job\/([A-Za-z0-9]+)$/.exec(path53);
  if (one && req.method === "GET") {
    const job = getJob2(one[1]);
    if (!job) {
      sendJson(res, 404, { ok: false, error: "\u6CA1\u6709\u8FD9\u4E2A\u4EFB\u52A1" });
      return true;
    }
    sendJson(res, 200, { ok: true, job: cloudView(job) });
    return true;
  }
  const media = /^\/cloud\/job\/([A-Za-z0-9]+)\/(video|poster)$/.exec(path53);
  if (media && req.method === "GET") {
    const job = getJob2(media[1]);
    const file2 = media[2] === "video" ? job?.videoPath : job?.posterPath;
    if (!file2 || !fs50.existsSync(file2)) {
      sendJson(res, 404, { ok: false, error: "\u4EA7\u7269\u8FD8\u6CA1\u751F\u6210\u597D" });
      return true;
    }
    const type = media[2] === "video" ? "video/mp4" : "image/jpeg";
    res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
    fs50.createReadStream(file2).pipe(res);
    return true;
  }
  return false;
}

// packages/plugin/src/host/index.ts
init_bgm();

// packages/core/src/dub/http.ts
init_comic();
init_bgm();
import fs52 from "node:fs";
import path49 from "node:path";

// packages/core/src/dub/index.ts
init_script();
init_disk();

// packages/core/src/dub/jobs.ts
init_disk();
init_engine();
import path48 from "node:path";

// packages/core/src/dub/render.ts
init_paths();
init_paths();
init_python();
init_services();
init_disk();
init_bgm();
init_script();
import { spawn as spawn6 } from "node:child_process";
import fs51 from "node:fs";
import path47 from "node:path";
function run4(command, args, cwd) {
  return new Promise((resolve3, reject2) => {
    const child = spawn6(command, args, { cwd, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve3();
      else reject2(new Error(`${path47.basename(command)} \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}
${err.slice(-2e3)}`));
    });
  });
}
function ffprobe() {
  const probe = path47.join(path47.dirname(ffmpegExe()), "ffprobe.exe");
  return fs51.existsSync(probe) ? probe : "ffprobe";
}
async function durationOf(file2) {
  const out = await new Promise((resolve3, reject2) => {
    const child = spawn6(
      ffprobe(),
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file2],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );
    let text = "";
    let err = "";
    child.stdout?.on("data", (chunk) => {
      text += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      if (code === 0) resolve3(text.trim());
      else reject2(new Error(`ffprobe \u9000\u51FA\u7801 ${code ?? "\u672A\u77E5"}\uFF1A${err}`));
    });
  });
  const seconds = Number(out);
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`\u8BFB\u4E0D\u5230\u97F3\u9891\u65F6\u957F\uFF1A${file2}`);
  return seconds;
}
function replaceFile(tmp, dest) {
  const bak = `${dest}.bak`;
  if (fs51.existsSync(bak)) fs51.unlinkSync(bak);
  if (fs51.existsSync(dest)) fs51.renameSync(dest, bak);
  try {
    fs51.renameSync(tmp, dest);
    if (fs51.existsSync(bak)) fs51.unlinkSync(bak);
  } catch (err) {
    if (!fs51.existsSync(dest) && fs51.existsSync(bak)) fs51.renameSync(bak, dest);
    throw err;
  }
}
function quoteConcat2(file2) {
  return `file '${file2.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}
async function renderVideo(project, view2, mode) {
  const { layout, dir } = layoutOf(project);
  const work = path47.join(dir, "dub", "work", mode);
  const frameDir = path47.join(work, "frames");
  fs51.rmSync(work, { recursive: true, force: true });
  fs51.mkdirSync(frameDir, { recursive: true });
  const frames = [];
  const segments = [];
  const seen = /* @__PURE__ */ new Map();
  const japaneseBubbles = mode === "bubble" && loadDub(project).textLang === "ja";
  const pushFrame = (row, active, subtitle) => {
    const key = JSON.stringify({
      image: row.imageRel,
      caption: row.caption,
      active: mode === "bubble" ? active : -1,
      subtitle,
      texts: row.bubbles.map((bubble) => bubble.text)
    });
    const existing = seen.get(key);
    if (existing) return existing;
    const file2 = `f${String(frames.length).padStart(4, "0")}.png`;
    frames.push({
      file: file2,
      image: path47.join(dir, row.imageRel),
      caption: row.caption,
      subtitle,
      active: mode === "bubble" ? active : -1,
      bubbles: mode === "bubble" ? row.bubbles : []
    });
    seen.set(key, file2);
    return file2;
  };
  let cursor = 0;
  while (cursor < view2.rows.length) {
    const row = view2.rows[cursor];
    const slice = [];
    for (let i = cursor; i < view2.rows.length; i++) {
      const item = view2.rows[i];
      if (item.page !== row.page || item.panel !== row.panel) break;
      if (slice.length && item.silent !== slice[0].silent) break;
      slice.push(item);
    }
    if (slice[0].silent) {
      const file2 = pushFrame(slice[0], -1, "");
      segments.push({ frame: file2, duration: SILENT_SECONDS, audio: null });
    } else {
      for (let i = 0; i < slice.length; i++) {
        const line = slice[i];
        const subtitle = japaneseBubbles ? (line.zh ?? "").trim() : mode === "subtitle" ? `${line.speakerName}\uFF1A${line.text}` : "";
        const file2 = pushFrame(line, line.index, subtitle);
        const wav = path47.join(linesDir(project), wavFileName(line.panel, line.index));
        if (line.lead && line.lead > 0) segments.push({ frame: file2, duration: line.lead, audio: null });
        segments.push({ frame: file2, duration: await durationOf(wav), audio: wav });
        if (i < slice.length - 1) segments.push({ frame: file2, duration: GAP_SECONDS, audio: null });
      }
    }
    cursor += slice.length;
  }
  const plan = {
    outDir: frameDir,
    fonts: firstExistingFont(),
    background: layout.background ?? [252, 250, 246],
    panelSize: layout.panel_size,
    lineGap: layout.line_gap ?? 8,
    fontSizes: layout.font_sizes ?? {},
    captionSize: layout.caption_size ?? 30,
    mode,
    frames
  };
  const planFile = path47.join(work, "plan.json");
  fs51.writeFileSync(planFile, JSON.stringify(plan), "utf8");
  await run4(resolvePython(), [COMIC_PATHS.renderer, "frames", planFile]);
  const sample = segments.find((segment) => segment.audio);
  const rate = sample ? await sampleRate(sample.audio) : 32e3;
  const silence = async (seconds, name2) => {
    const file2 = path47.join(work, name2);
    await run4(ffmpegExe(), [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `anullsrc=r=${rate}:cl=mono`,
      "-t",
      String(seconds),
      "-c:a",
      "pcm_s16le",
      file2
    ]);
    return file2;
  };
  const audioList = [];
  const videoList = [];
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const clip = path47.join(work, `v${i}.mp4`);
    await run4(ffmpegExe(), [
      "-y",
      "-loop",
      "1",
      "-t",
      segment.duration.toFixed(3),
      "-i",
      path47.join(frameDir, segment.frame),
      "-r",
      "30",
      "-vf",
      "format=yuv420p",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      clip
    ]);
    videoList.push(quoteConcat2(clip));
    if (segment.audio) {
      const wav = path47.join(work, `a${i}.wav`);
      await run4(ffmpegExe(), ["-y", "-i", segment.audio, "-ar", String(rate), "-ac", "1", "-c:a", "pcm_s16le", wav]);
      audioList.push(quoteConcat2(wav));
    } else {
      const wav = await silence(segment.duration, `sil${i}.wav`);
      audioList.push(quoteConcat2(wav));
    }
  }
  const videoListFile = path47.join(work, "video.txt");
  const audioListFile = path47.join(work, "audio.txt");
  fs51.writeFileSync(videoListFile, `${videoList.join("\n")}
`, "utf8");
  fs51.writeFileSync(audioListFile, `${audioList.join("\n")}
`, "utf8");
  const silentVideo = path47.join(work, "picture.mp4");
  const mixedAudio = path47.join(work, "voice.wav");
  await run4(ffmpegExe(), ["-y", "-f", "concat", "-safe", "0", "-i", videoListFile, "-c", "copy", silentVideo]);
  await run4(ffmpegExe(), ["-y", "-f", "concat", "-safe", "0", "-i", audioListFile, "-c:a", "pcm_s16le", mixedAudio]);
  const tmp = path47.join(work, "out.mp4");
  await run4(ffmpegExe(), [
    "-y",
    "-i",
    silentVideo,
    "-i",
    mixedAudio,
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    tmp
  ]);
  const dest = videoPath(project, mode);
  fs51.mkdirSync(path47.dirname(dest), { recursive: true });
  let final = tmp;
  const bgm = normalizeBgm(loadDub(project).bgm);
  if (bgm.mode === "file") {
    const totalSeconds = segments.reduce((sum, segment) => sum + segment.duration, 0);
    const bgmOut = path47.join(work, "out-bgm.mp4");
    const res = await mixBgm({
      video: tmp,
      out: bgmOut,
      config: bgm,
      durationSeconds: totalSeconds,
      workDir: work,
      projectDir: dir,
      log: (msg) => console.log(`[dub] ${msg}`)
    });
    if (res.applied) final = bgmOut;
  }
  replaceFile(final, dest);
  return dest;
}
function sampleRate(file2) {
  return new Promise((resolve3, reject2) => {
    const child = spawn6(
      ffprobe(),
      ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "default=noprint_wrappers=1:nokey=1", file2],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );
    let text = "";
    child.stdout?.on("data", (chunk) => {
      text += chunk.toString("utf8");
    });
    child.on("error", reject2);
    child.on("close", (code) => {
      const rate = Number(text.trim());
      if (code === 0 && Number.isFinite(rate) && rate > 0) resolve3(rate);
      else reject2(new Error(`\u8BFB\u4E0D\u5230\u91C7\u6837\u7387\uFF1A${file2}`));
    });
  });
}

// packages/core/src/dub/jobs.ts
init_script();
init_services();
function registry2() {
  const g = globalThis;
  if (!g.__dubJobs) g.__dubJobs = { jobs: /* @__PURE__ */ new Map(), running: false };
  return g.__dubJobs;
}
function log(job, message) {
  job.logs.push(message);
  if (job.logs.length > 200) job.logs.splice(0, job.logs.length - 200);
  job.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
}
async function ensureLine(project, row, job) {
  const textLang = loadDub(project).textLang === "ja" ? "ja" : "zh";
  const cached5 = cachedWav(project, row, textLang);
  if (cached5) {
    log(job, `\u6CBF\u7528 ${row.panel} \u7B2C ${row.index + 1} \u53E5`);
    return cached5;
  }
  const dest = path48.join(linesDir(project), wavFileName(row.panel, row.index));
  const speaker = loadSpeakers()[row.speaker];
  const ref = speaker ? resolvedRef(speaker, row.tone) : null;
  if (row.tone && !ref) throw new Error(`${row.speakerName} \u7684\u8BED\u6C14\u300C${row.tone}\u300D\u6CA1\u6709\u53EF\u7528\u53C2\u8003\u97F3`);
  log(job, `\u5408\u6210 ${row.speakerName}${row.tone ? ` \xB7 ${row.tone}` : ""} \xB7 ${row.panel} \u7B2C ${row.index + 1} \u53E5`);
  await synthesizeLine(row.speaker, row.text, dest, textLang, ref);
  rememberWav(project, row, textLang);
  return dest;
}
async function finish(job, status, error) {
  job.status = status;
  job.error = error;
  job.finishedAt = (/* @__PURE__ */ new Date()).toISOString();
  job.updatedAt = job.finishedAt;
  try {
    await releaseDubApi();
  } catch (err) {
    log(job, err instanceof Error ? err.message : String(err));
  }
  resetLoadedWeights();
}
function blockerOf(err) {
  return blockerOfError(err);
}
function launch(job, task) {
  const reg = registry2();
  if (reg.running) throw new Error("\u5DF2\u6709\u8BD5\u542C\u6216\u5BFC\u51FA\u5728\u8DD1\u3002\u7B49\u5B83\u7ED3\u675F\u518D\u5F00\u59CB\u4E0B\u4E00\u4EF6\u3002");
  reg.running = true;
  reg.jobs.set(job.id, job);
  void withGpuLease({ owner: "dub", task: job.id, phase: job.kind }, async () => {
    try {
      await task();
      if (job.status === "running") await finish(job, "succeeded");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const blocker = blockerOf(err);
      if (blocker) {
        job.blocker = blocker;
        log(job, `\u663E\u5361\u88AB ${blocker.label} \u5360\u7740\uFF0C\u8BD5\u542C\u6CA1\u6CD5\u5F00\u58F0`);
      }
      await finish(job, "failed", message);
    }
  }).catch((err) => {
    job.status = "failed";
    job.error = err instanceof Error ? err.message : String(err);
    job.finishedAt = job.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  }).finally(() => {
    reg.running = false;
  });
  return job;
}
function getDubJob(id) {
  return registry2().jobs.get(id) ?? null;
}
function startPreview(project, panel, index) {
  const job = {
    id: `preview-${Date.now().toString(36)}`,
    project,
    kind: "preview",
    status: "running",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    logs: []
  };
  return launch(job, async () => {
    const view2 = projectView(project);
    if (view2.refMissing.length) throw new Error(view2.refMissing.join("\n"));
    const row = findReadyRow(view2, panel, index);
    const file2 = await ensureLine(project, row, job);
    job.audio = path48.posix.join("lines", path48.basename(file2));
    log(job, "\u53EF\u4EE5\u8BD5\u542C");
  });
}
function startExport(project, mode) {
  const job = {
    id: `export-${Date.now().toString(36)}`,
    project,
    kind: "export",
    mode,
    status: "running",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    logs: []
  };
  return launch(job, async () => {
    const view2 = projectView(project);
    if (view2.blockers.length) throw new Error(view2.blockers.join("\n"));
    const spoken = view2.rows.filter((row) => row.status === "ready");
    const bySpeaker = /* @__PURE__ */ new Map();
    for (const row of spoken) {
      const list = bySpeaker.get(row.speaker) ?? [];
      list.push(row);
      bySpeaker.set(row.speaker, list);
    }
    for (const rows of bySpeaker.values()) {
      for (const row of rows) await ensureLine(project, row, job);
    }
    log(job, mode === "bubble" ? "\u62FC\u6C14\u6CE1\u6210\u7247" : "\u62FC\u5B57\u5E55\u6210\u7247");
    const dest = await renderVideo(project, view2, mode);
    job.video = path48.basename(dest);
    log(job, `\u5DF2\u5199\u51FA ${path48.basename(dest)}`);
  });
}

// packages/core/src/dub/http.ts
var ALLOWED_MEDIA = /* @__PURE__ */ new Set(["video_bubble.mp4", "video_subtitle.mp4"]);
function json3(body, status = 200) {
  return Response.json(body, { status });
}
function messageOf2(error) {
  return error instanceof Error ? error.message : String(error);
}
async function bodyOf(request) {
  return await request.json();
}
function dubCollectionGet() {
  try {
    const projects = listProjects().map((project) => ({
      name: project.name,
      title: project.title,
      panelCount: project.panelCount,
      pageCount: project.pageCount,
      generated: project.generated
    }));
    return json3({
      summary: dubHomeSummary(),
      speakers: loadSpeakers(),
      weights: scanWeights(),
      projects
    });
  } catch (error) {
    return json3({ error: messageOf2(error) }, 500);
  }
}
async function dubCollectionPost(request) {
  try {
    const body = await bodyOf(request);
    const speakers = saveSpeaker({
      id: String(body.id ?? ""),
      name: String(body.name ?? ""),
      gpt: String(body.gpt ?? ""),
      sovits: String(body.sovits ?? "")
    });
    return json3({ speakers, weights: scanWeights(), summary: dubHomeSummary() });
  } catch (error) {
    return json3({ error: messageOf2(error) }, 400);
  }
}
async function dubCollectionDelete(request) {
  try {
    const body = await bodyOf(request);
    const speakers = deleteSpeaker(String(body.id ?? ""));
    return json3({ speakers, summary: dubHomeSummary() });
  } catch (error) {
    return json3({ error: messageOf2(error) }, 400);
  }
}
function dubProjectGet(name2) {
  try {
    return json3(projectView(name2));
  } catch (error) {
    return json3({ error: messageOf2(error) }, 400);
  }
}
async function dubProjectPost(request, name2) {
  try {
    const body = await bodyOf(request);
    const panel = String(body.panel ?? "");
    const index = Number(body.index);
    if (!panel || !Number.isInteger(index)) return json3({ error: "\u7F3A\u683C\u5B50\u6216\u5E8F\u53F7" }, 400);
    const tone = "tone" in body ? String(body.tone ?? "") : void 0;
    const view2 = body.speaker ? setBinding(name2, panel, index, String(body.speaker), tone) : clearBinding(name2, panel, index);
    return json3(view2);
  } catch (error) {
    return json3({ error: messageOf2(error) }, 400);
  }
}
async function dubPreviewPost(request, name2) {
  try {
    const body = await bodyOf(request);
    const panel = String(body.panel ?? "");
    const index = Number(body.index);
    if (!panel || !Number.isInteger(index) || index < 0) return json3({ error: "\u7F3A\u683C\u5B50\u6216\u5E8F\u53F7" }, 400);
    return json3({ job: startPreview(name2, panel, index) });
  } catch (error) {
    return json3({ error: messageOf2(error) }, 400);
  }
}
async function dubExportPost(request, name2) {
  try {
    const body = await bodyOf(request);
    const mode = String(body.mode ?? "");
    if (mode !== "bubble" && mode !== "subtitle") return json3({ error: "\u753B\u9762\u6837\u5F0F\u53EA\u80FD\u662F\u6C14\u6CE1\u6216\u5B57\u5E55" }, 400);
    return json3({ job: startExport(name2, mode) });
  } catch (error) {
    return json3({ error: messageOf2(error) }, 400);
  }
}
function dubBgmGet(name2) {
  try {
    const dub = loadDub(name2);
    return json3({ ok: true, bgm: dub.bgm ?? null });
  } catch (error) {
    return json3({ error: messageOf2(error) }, 400);
  }
}
async function dubBgmPost(request, name2) {
  try {
    const body = await bodyOf(request);
    const raw = body.bgm;
    const next = raw === null || raw === void 0 ? null : normalizeBgm(raw);
    const saved = saveDubBgm(name2, next);
    return json3({ ok: true, bgm: saved ?? null });
  } catch (error) {
    return json3({ error: messageOf2(error) }, 400);
  }
}
function dubMediaGet(request, name2) {
  try {
    const root = path49.resolve(dubDir(name2));
    const rel = new URL(request.url).searchParams.get("file") ?? "";
    const safe = ALLOWED_MEDIA.has(rel) || /^lines\/[A-Za-z0-9_\u4e00-\u9fa5-]+_\d+\.wav$/.test(rel);
    if (!safe) return new Response("\u4E0D\u80FD\u8BFB\u53D6\u8FD9\u4E2A\u6587\u4EF6", { status: 400 });
    const abs = path49.resolve(root, rel);
    if (abs !== root && !abs.startsWith(root + path49.sep)) return new Response("\u8DEF\u5F84\u8D8A\u754C", { status: 400 });
    if (!fs52.existsSync(abs) || !fs52.statSync(abs).isFile()) return new Response("\u627E\u4E0D\u5230\u6587\u4EF6", { status: 404 });
    const data = fs52.readFileSync(abs);
    const ext = path49.extname(abs).toLowerCase();
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": ext === ".mp4" ? "video/mp4" : "audio/wav",
        "Content-Length": String(data.length),
        "Cache-Control": "no-cache"
      }
    });
  } catch (error) {
    return new Response(messageOf2(error), { status: 400 });
  }
}
function dubJobGet(id) {
  const job = getDubJob(id);
  if (!job) return json3({ error: "\u627E\u4E0D\u5230\u8FD9\u4E2A\u4F5C\u4E1A" }, 404);
  return json3({ job });
}

// packages/plugin/src/host/dub-route.ts
async function send(res, response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === "transfer-encoding") return;
    res.setHeader(key, value);
  });
  res.end(await response.text());
  return true;
}
function notAllowed(res, method) {
  return send(res, Response.json({ error: "method not allowed", method }, { status: 405 }));
}
async function handleDub(req, res, path53) {
  if (path53 !== "/dub" && !path53.startsWith("/dub/")) return false;
  const method = String(req.method ?? "GET");
  if (path53 === "/dub") {
    if (method === "GET") return send(res, dubCollectionGet());
    if (method === "POST") return send(res, await dubCollectionPost(await nodeRequest(req)));
    if (method === "DELETE") return send(res, await dubCollectionDelete(await nodeRequest(req)));
    return notAllowed(res, method);
  }
  const job = /^\/dub\/jobs\/([\w-]+)$/.exec(path53);
  if (job) {
    return method === "GET" ? send(res, dubJobGet(job[1])) : notAllowed(res, method);
  }
  const media = /^\/dub\/([^/]+)\/media$/.exec(path53);
  if (media) {
    if (method !== "GET") return notAllowed(res, method);
    await writeWebResponse(req, res, dubMediaGet(await nodeRequest(req), decodeURIComponent(media[1])));
    return true;
  }
  const preview = /^\/dub\/([^/]+)\/preview$/.exec(path53);
  if (preview) {
    return method === "POST" ? send(res, await dubPreviewPost(await nodeRequest(req), decodeURIComponent(preview[1]))) : notAllowed(res, method);
  }
  const exp = /^\/dub\/([^/]+)\/export$/.exec(path53);
  if (exp) {
    return method === "POST" ? send(res, await dubExportPost(await nodeRequest(req), decodeURIComponent(exp[1]))) : notAllowed(res, method);
  }
  const bgm = /^\/dub\/([^/]+)\/bgm$/.exec(path53);
  if (bgm) {
    const name2 = decodeURIComponent(bgm[1]);
    if (method === "GET") return send(res, dubBgmGet(name2));
    if (method === "POST") return send(res, await dubBgmPost(await nodeRequest(req), name2));
    return notAllowed(res, method);
  }
  const project = /^\/dub\/([^/]+)$/.exec(path53);
  if (project) {
    const name2 = decodeURIComponent(project[1]);
    if (method === "GET") return send(res, dubProjectGet(name2));
    if (method === "POST") return send(res, await dubProjectPost(await nodeRequest(req), name2));
  }
  return send(res, Response.json({ error: "not found", path: path53 }, { status: 404 }));
}

// packages/core/src/script/logic.ts
var ScriptError = class extends Error {
  /** 稿已经写入 script.json，但这一步确认没有通过。 */
  saved = false;
};
var DEFAULT_SEED = 20260214;
var STEPS = ["theme", "outline", "plot", "prompts"];
var BANNED_SCENE_TERMS2 = [
  "panel 1",
  "panel 2",
  "2x2",
  "four panels",
  "comic page",
  "grid",
  "split screen"
];
var STEP_NAME = {
  theme: "\u4E3B\u9898",
  outline: "\u5927\u7EB2",
  plot: "\u6BCF\u9875\u5267\u60C5",
  prompts: "\u6BCF\u683C\u63D0\u793A\u8BCD"
};
function stepName(step) {
  return STEP_NAME[step];
}
function previousStep(step) {
  const index = STEPS.indexOf(step);
  return index <= 0 ? null : STEPS[index - 1];
}
function confirmLabel(confirmed) {
  if (confirmed.prompts) return "\u63D0\u793A\u8BCD\u5DF2\u786E\u8BA4";
  if (confirmed.plot) return "\u5267\u60C5\u5DF2\u786E\u8BA4";
  if (confirmed.outline) return "\u5927\u7EB2\u5DF2\u786E\u8BA4";
  if (confirmed.theme) return "\u4E3B\u9898\u5DF2\u786E\u8BA4";
  return "\u8FD8\u6CA1\u786E\u8BA4";
}
function formatPanelId(n) {
  return `p${String(n).padStart(2, "0")}`;
}
function panelNumber(id) {
  const matched = /^p(\d+)$/.exec(id);
  return matched ? Number(matched[1]) : 0;
}
function blankConfirmed() {
  return { theme: false, outline: false, plot: false, prompts: false };
}
function asRecord(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ScriptError("\u7A3F\u7684\u683C\u5F0F\u4E0D\u5BF9");
  }
  return raw;
}
function parseScript(raw) {
  const body = asRecord(raw);
  const script = parseDraft(body);
  const flags = asRecord(body.confirmed ?? {});
  script.confirmed = {
    theme: flags.theme === true,
    outline: flags.outline === true,
    plot: flags.plot === true,
    prompts: flags.prompts === true
  };
  if (!script.confirmed.theme) script.confirmed.outline = false;
  if (!script.confirmed.outline) script.confirmed.plot = false;
  if (!script.confirmed.plot) script.confirmed.prompts = false;
  return script;
}
function parseDraft(raw) {
  const body = asRecord(raw);
  if (!Array.isArray(body.pages)) throw new ScriptError("\u7A3F\u91CC\u6CA1\u6709 pages");
  const seenTags = /* @__PURE__ */ new Set();
  const characterTags = [];
  for (const tag of Array.isArray(body.characterTags) ? body.characterTags : []) {
    const name2 = String(tag).trim();
    if (!name2 || seenTags.has(name2)) continue;
    seenTags.add(name2);
    characterTags.push(name2);
  }
  return {
    theme: String(body.theme ?? ""),
    characterTags,
    styleTag: String(body.styleTag ?? "").trim(),
    negativeTag: String(body.negativeTag ?? "").trim(),
    title: String(body.title ?? ""),
    confirmed: blankConfirmed(),
    pages: body.pages.map(parsePage)
  };
}
function parsePage(raw) {
  const body = asRecord(raw);
  if (!Array.isArray(body.panels)) throw new ScriptError("\u6709\u4E00\u9875\u6CA1\u6709 panels");
  return {
    beat: String(body.beat ?? ""),
    plot: String(body.plot ?? ""),
    panels: body.panels.map(parsePanel)
  };
}
function parsePanel(raw) {
  const body = asRecord(raw);
  return { id: String(body.id ?? "").trim(), scene: String(body.scene ?? "") };
}
function pageIds(pages) {
  return pages.map((page) => page.panels.map((panel) => panel.id));
}
function panelCount(pages) {
  return pages.reduce((sum, page) => sum + page.panels.length, 0);
}
function pageShapeProblem(pages) {
  if (pages.length < 1) return "\u81F3\u5C11\u7559\u4E00\u9875";
  const total = panelCount(pages);
  if (total > 64) return "\u6392\u8FDB\u9875\u7684\u683C\u6700\u591A 64";
  for (const page of pages) {
    if (page.panels.length < 1 || page.panels.length > 2) return "\u6BCF\u9875\u53EA\u80FD\u6709 1 \u683C\u6216 2 \u683C";
  }
  return null;
}
function sameIds(left, right) {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}
function lastPageEdit(oldIds, newIds, oldIdsSet) {
  if (sameIds(oldIds, newIds)) return true;
  if (oldIds.length === 2 && newIds.length === 1 && newIds[0] === oldIds[0]) return true;
  if (oldIds.length === 1 && newIds.length === 2 && newIds[0] === oldIds[0] && (!newIds[1] || !oldIdsSet.has(newIds[1]))) {
    return true;
  }
  return false;
}
function structureProblem(oldPages, newPages) {
  const oldIds = new Set(oldPages.flat());
  const freshPage = (ids) => ids.every((id) => !id || !oldIds.has(id));
  if (newPages.length <= oldPages.length && newPages.every((page, index) => sameIds(page, oldPages[index]))) {
    return null;
  }
  if (newPages.length > oldPages.length && oldPages.every((page, index) => sameIds(page, newPages[index])) && newPages.slice(oldPages.length).every(freshPage)) {
    return null;
  }
  if (newPages.length === oldPages.length && newPages.length > 0) {
    const last = newPages.length - 1;
    const frontSame = newPages.slice(0, last).every((page, index) => sameIds(page, oldPages[index]));
    if (frontSame && lastPageEdit(oldPages[last], newPages[last], oldIds)) return null;
  }
  return "\u5DF2\u7ECF\u4EA4\u63A5\u4E4B\u540E\uFF0C\u53EA\u80FD\u5728\u672B\u5C3E\u52A0\u51CF\u9875\uFF0C\u6216\u53EA\u6539\u6700\u540E\u4E00\u9875\u7684\u683C\u6570";
}
function renumber(pages) {
  let n = 0;
  return pages.map((page) => ({
    ...page,
    panels: page.panels.map((panel) => {
      n += 1;
      return { id: formatPanelId(n), scene: panel.scene };
    })
  }));
}
function allocateIds(pages, previousIds, reserved) {
  const reservedSet = new Set(reserved);
  let max = 0;
  for (const id of reserved) max = Math.max(max, panelNumber(id));
  const used = new Set(reserved);
  return pages.map((page) => ({
    ...page,
    panels: page.panels.map((panel) => {
      if (panel.id && previousIds.has(panel.id)) {
        used.add(panel.id);
        return { id: panel.id, scene: panel.scene };
      }
      if (panel.id && reservedSet.has(panel.id)) {
        throw new ScriptError(`\u683C ${panel.id} \u5DF2\u7ECF\u7528\u8FC7\uFF0C\u4E0D\u80FD\u518D\u653E\u56DE\u9875\u91CC`);
      }
      do {
        max += 1;
      } while (used.has(formatPanelId(max)));
      const id = formatPanelId(max);
      used.add(id);
      return { id, scene: panel.scene };
    })
  }));
}
function changed(left, right) {
  return left.trim() !== right.trim();
}
function nextConfirmed(prev, next) {
  const themeChanged = changed(prev.theme, next.theme) || prev.styleTag !== next.styleTag || prev.negativeTag !== next.negativeTag || prev.characterTags.join("\0") !== next.characterTags.join("\0");
  if (themeChanged) return blankConfirmed();
  const outlineChanged = changed(prev.title, next.title) || prev.pages.length !== next.pages.length || prev.pages.some((page, index) => {
    const other = next.pages[index];
    return changed(page.beat, other.beat) || page.panels.length !== other.panels.length || page.panels.some((panel, panelIndex) => panel.id !== other.panels[panelIndex].id);
  });
  if (outlineChanged) return { ...prev.confirmed, outline: false, plot: false, prompts: false };
  const plotChanged = prev.pages.some((page, index) => changed(page.plot, next.pages[index].plot));
  if (plotChanged) return { ...prev.confirmed, plot: false, prompts: false };
  const sceneChanged = prev.pages.some(
    (page, index) => page.panels.some((panel, panelIndex) => changed(panel.scene, next.pages[index].panels[panelIndex].scene))
  );
  if (sceneChanged) return { ...prev.confirmed, prompts: false };
  return { ...prev.confirmed };
}
function reconcile(prev, draft, options) {
  const shape = pageShapeProblem(draft.pages);
  if (shape) throw new ScriptError(shape);
  let pages = draft.pages;
  if (!options.handedOff) {
    pages = renumber(pages);
  } else {
    const problem = structureProblem(pageIds(prev.pages), pageIds(pages));
    if (problem) throw new ScriptError(problem);
    const previousIds = new Set(prev.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
    pages = allocateIds(pages, previousIds, options.reservedIds);
  }
  const next = {
    theme: draft.theme,
    characterTags: draft.characterTags,
    styleTag: draft.styleTag,
    negativeTag: draft.negativeTag,
    title: draft.title,
    confirmed: prev.confirmed,
    pages
  };
  next.confirmed = nextConfirmed(prev, next);
  return next;
}
function themeProblems(script, lib) {
  const errors = [];
  if (!script.theme.trim()) errors.push("\u4E3B\u9898\u4E0D\u80FD\u4E3A\u7A7A");
  if (!script.characterTags.length) errors.push("\u81F3\u5C11\u9009\u4E00\u540D\u89D2\u8272");
  for (const tag of script.characterTags) {
    if (!lib.character[tag]) errors.push(`\u89D2\u8272\u300C${tag}\u300D\u4E0D\u5728\u8BCD\u5E93\u91CC`);
  }
  if (!script.styleTag || !lib.style[script.styleTag]) errors.push("\u753B\u98CE\u8981\u9009\u8BCD\u5E93\u91CC\u7684\u4E00\u9879");
  if (!script.negativeTag || !lib.negative[script.negativeTag]) errors.push("\u8D1F\u5411\u8981\u9009\u8BCD\u5E93\u91CC\u7684\u4E00\u9879");
  return errors;
}
function outlineProblems(script) {
  const errors = [];
  if (!script.title.trim()) errors.push("\u6807\u9898\u4E0D\u80FD\u4E3A\u7A7A");
  if (!script.pages.length) errors.push("\u81F3\u5C11\u4E00\u9875");
  const total = panelCount(script.pages);
  if (total < 1 || total > 64) errors.push("\u6392\u8FDB\u9875\u7684\u683C\u8981\u5728 1 \u5230 64 \u4E4B\u95F4");
  script.pages.forEach((page, index) => {
    if (!page.beat.trim()) errors.push(`\u7B2C ${index + 1} \u9875\u7684\u63D0\u8981\u4E0D\u80FD\u4E3A\u7A7A`);
    if (page.panels.length < 1 || page.panels.length > 2) errors.push(`\u7B2C ${index + 1} \u9875\u53EA\u80FD\u6709 1 \u683C\u6216 2 \u683C`);
  });
  return errors;
}
function plotProblems(script) {
  const errors = [];
  script.pages.forEach((page, index) => {
    if (!page.plot.trim()) errors.push(`\u7B2C ${index + 1} \u9875\u7684\u5267\u60C5\u4E0D\u80FD\u4E3A\u7A7A`);
  });
  return errors;
}
function sceneProblems(script) {
  const errors = [];
  const seen = /* @__PURE__ */ new Map();
  for (const page of script.pages) {
    for (const panel of page.panels) {
      const scene = panel.scene.trim();
      if (!scene) {
        errors.push(`[${panel.id}] \u753B\u9762\u63CF\u8FF0\u4E0D\u80FD\u4E3A\u7A7A`);
        continue;
      }
      const previous = seen.get(scene);
      if (previous) errors.push(`[${panel.id}] \u753B\u9762\u63CF\u8FF0\u4E0E ${previous} \u76F8\u540C`);
      else seen.set(scene, panel.id);
      const hit = BANNED_SCENE_TERMS2.filter((term) => scene.toLowerCase().includes(term));
      if (hit.length) errors.push(`[${panel.id}] \u5267\u60C5\u6BB5\u542B\u5206\u683C\u8BCD [${hit.join(", ")}]`);
    }
  }
  return errors;
}
function personaOf(tags, character) {
  return tags.map((tag) => (character[tag] ?? "").trim()).filter(Boolean).join(", ");
}
function blankScript(negativeTag = "panel") {
  return {
    theme: "",
    characterTags: [],
    styleTag: "",
    negativeTag,
    title: "",
    confirmed: blankConfirmed(),
    pages: [{ beat: "", plot: "", panels: [{ id: "p01", scene: "" }, { id: "p02", scene: "" }] }]
  };
}
function dialogueByPanel(spec) {
  const found = /* @__PURE__ */ new Map();
  for (const page of spec?.pages ?? []) {
    for (const [id, lines] of Object.entries(page.dialogue ?? {})) found.set(id, lines);
  }
  return found;
}
function buildHandoffSpec(script, existing, persona) {
  const flat = script.pages.flatMap((page) => page.panels);
  const previous = new Map((existing?.panels ?? []).map((panel) => [panel.id, panel]));
  const scriptIds = new Set(flat.map((panel) => panel.id));
  const panels = flat.map((panel, index) => {
    const prior = previous.get(panel.id);
    if (!prior) return { id: panel.id, title: `\u7B2C${index + 1}\u683C`, scene: panel.scene.trim() };
    const next = { ...prior, scene: panel.scene.trim() };
    delete next.unfilled;
    return next;
  });
  for (const panel of existing?.panels ?? []) {
    if (!scriptIds.has(panel.id)) panels.push(panel);
  }
  const carried = dialogueByPanel(existing);
  const pages = script.pages.map((page, index) => {
    const ids = page.panels.map((panel) => panel.id);
    const dialogue = {};
    for (const id of ids) {
      const lines = carried.get(id);
      if (lines) dialogue[id] = lines;
    }
    const built = { page: index + 1, caption: `\u7B2C${index + 1}\u9875`, panels: ids };
    if (Object.keys(dialogue).length) built.dialogue = dialogue;
    const old = existing?.pages?.[index];
    if (old?.reference && old.panels.length <= ids.length && old.panels.every((id, panelIndex) => id === ids[panelIndex])) {
      built.reference = old.reference;
    }
    return built;
  });
  const spec = {
    ...existing ?? {},
    title: script.title.trim(),
    character_tag: script.characterTags[0] ?? "",
    style_tag: script.styleTag,
    negative_tag: script.negativeTag,
    persona,
    panels,
    pages
  };
  if (!existing) spec.seed = DEFAULT_SEED;
  return spec;
}
function pageDialogueProblems(spec) {
  const errors = [];
  for (const page of spec.pages) {
    for (const [id, lines] of Object.entries(page.dialogue ?? {})) {
      lines.forEach((line, index) => {
        if (!(line.text ?? "").trim()) {
          errors.push(`[${id}] \u7B2C ${page.page} \u9875\u4E0A\u7B2C ${index + 1} \u6761\u5BF9\u767D\u662F\u7A7A\u7684\uFF08\u5230\u6F2B\u753B\u6784\u5EFA\u91CC\u586B\u4E0A\u6216\u5220\u6389\uFF09`);
        }
      });
    }
  }
  return errors;
}
function stripFixScenes(fixes, ids) {
  const drop = new Set(ids);
  const next = {};
  let changed2 = false;
  for (const [id, fix] of Object.entries(fixes)) {
    if (!drop.has(id) || fix.scene === void 0) {
      next[id] = fix;
      continue;
    }
    changed2 = true;
    if (fix.seed !== void 0) next[id] = { seed: fix.seed };
  }
  return { fixes: next, changed: changed2 };
}

// packages/core/src/script/disk.ts
init_comic();
init_paths();
import fs53 from "node:fs";
import os3 from "node:os";
import path50 from "node:path";
function scriptFile(name2) {
  return path50.join(comicProjectDir(assertSafeName(name2, "\u9879\u76EE\u540D")), "script.json");
}
function comicFile(name2) {
  return path50.join(comicProjectDir(assertSafeName(name2, "\u9879\u76EE\u540D")), "comic.json");
}
function scriptOptions() {
  const lib = loadPromptLib();
  const usable = (key) => !key.startsWith("_");
  return {
    characters: Object.entries(lib.character).filter(([key]) => usable(key)).map(([tag, text]) => ({ tag, text })),
    styles: Object.keys(lib.style).filter(usable),
    negatives: Object.keys(lib.negative).filter(usable)
  };
}
function handedOff(name2) {
  return fs53.existsSync(comicFile(name2));
}
function reservedIds(name2, script) {
  const ids = new Set(script.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
  if (handedOff(name2)) {
    for (const panel of loadSpec(name2).spec.panels) ids.add(panel.id);
  }
  return [...ids];
}
function readScript(name2) {
  const file2 = scriptFile(name2);
  if (!fs53.existsSync(file2)) throw new ScriptError(`\u627E\u4E0D\u5230\u6F2B\u753B\u811A\u672C: ${name2}`);
  try {
    return parseScript(JSON.parse(fs53.readFileSync(file2, "utf8")));
  } catch (err) {
    if (err instanceof ScriptError) throw err;
    throw new ScriptError(`script.json \u4E0D\u662F\u5408\u6CD5 JSON: ${err instanceof Error ? err.message : err}`);
  }
}
function writeScript(name2, script) {
  const file2 = scriptFile(name2);
  fs53.mkdirSync(path50.dirname(file2), { recursive: true });
  fs53.writeFileSync(file2, `${JSON.stringify(script, null, 1)}
`, "utf8");
}
function listScripts() {
  const root = COMIC_PATHS.projects;
  if (!fs53.existsSync(root)) return [];
  const out = [];
  for (const entry of fs53.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file2 = path50.join(root, entry.name, "script.json");
    if (!fs53.existsSync(file2)) continue;
    try {
      const script = parseScript(JSON.parse(fs53.readFileSync(file2, "utf8")));
      out.push({
        name: entry.name,
        title: script.title.trim() || entry.name,
        theme: script.theme.trim(),
        pageCount: script.pages.length,
        panelCount: panelCount(script.pages),
        confirmed: script.confirmed,
        label: confirmLabel(script.confirmed),
        handedOff: fs53.existsSync(path50.join(root, entry.name, "comic.json")),
        updatedAt: fs53.statSync(file2).mtime.toISOString()
      });
    } catch {
    }
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
function loadScript(name2) {
  return { script: readScript(name2), handedOff: handedOff(name2) };
}
function createScript(name2) {
  const safe = assertSafeName(name2, "\u9879\u76EE\u540D");
  const file2 = scriptFile(safe);
  if (fs53.existsSync(file2)) return { name: safe, existed: true };
  if (fs53.existsSync(comicFile(safe))) {
    throw new ScriptError(`\u5DF2\u6709\u6F2B\u753B\u9879\u76EE\u300C${safe}\u300D\uFF0C\u8FD9\u4E2A\u5DE5\u5177\u4E0D\u63A5\u624B\u624B\u5EFA\u7684\u7A3F`);
  }
  const options = scriptOptions();
  const negative = options.negatives.includes("panel") ? "panel" : options.negatives[0] ?? "panel";
  writeScript(safe, blankScript(negative));
  return { name: safe, existed: false };
}
function saveDraft(name2, draft) {
  const prev = readScript(name2);
  const next = reconcile(prev, parseDraft(draft), {
    handedOff: handedOff(name2),
    reservedIds: reservedIds(name2, prev)
  });
  writeScript(name2, next);
  return next;
}
function confirmStep(name2, step, draft) {
  const saved = saveDraft(name2, draft);
  try {
    const prior = previousStep(step);
    if (prior && !saved.confirmed[prior]) {
      throw new ScriptError(`\u5148\u786E\u8BA4${stepName(prior)}`);
    }
    const lib = loadPromptLib();
    const problems = step === "theme" ? themeProblems(saved, lib) : step === "outline" ? outlineProblems(saved) : step === "plot" ? plotProblems(saved) : sceneProblems(saved);
    if (problems.length) throw new ScriptError(problems.join("\n"));
    if (step === "prompts") handoff(name2, saved);
    const next = { ...saved, confirmed: { ...saved.confirmed, [step]: true } };
    writeScript(name2, next);
    return next;
  } catch (err) {
    if (err instanceof ScriptError) err.saved = true;
    else {
      const wrapped = new ScriptError(err instanceof Error ? err.message : String(err));
      wrapped.saved = true;
      throw wrapped;
    }
    throw err;
  }
}
function validateInTemp(spec, fixes) {
  const dir = fs53.mkdtempSync(path50.join(os3.tmpdir(), "comic-script-"));
  try {
    const specPath = path50.join(dir, "comic.json");
    fs53.writeFileSync(specPath, `${JSON.stringify(spec, null, 1)}
`, "utf8");
    fs53.writeFileSync(path50.join(dir, "fixes.json"), `${JSON.stringify(fixes, null, 1)}
`, "utf8");
    return validate2({ specPath }).errors;
  } finally {
    fs53.rmSync(dir, { recursive: true, force: true });
  }
}
function handoff(name2, script) {
  const existing = handedOff(name2) ? loadSpec(name2).spec : null;
  const lib = loadPromptLib();
  const persona = personaOf(script.characterTags, lib.character);
  const spec = buildHandoffSpec(script, existing, persona);
  const specPath = comicFile(name2);
  const fixes = existing ? loadFixes(specPath) : {};
  const stripped = stripFixScenes(fixes, script.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
  const errors = [...pageDialogueProblems(spec), ...validateInTemp(spec, stripped.fixes)];
  if (errors.length) throw new ScriptError(errors.join("\n"));
  const dir = path50.dirname(specPath);
  fs53.mkdirSync(panelsDir(specPath), { recursive: true });
  fs53.mkdirSync(pagesDir(specPath), { recursive: true });
  writeSpecFile(specPath, spec);
  const layout = path50.join(dir, "layout.json");
  if (!fs53.existsSync(layout)) writeLayoutFile(layout, DEFAULT_LAYOUT);
  if (existing && stripped.changed) saveFixes(specPath, stripped.fixes);
}

// packages/core/src/script/http.ts
var STEPS2 = /* @__PURE__ */ new Set(["theme", "outline", "plot", "prompts"]);
function json4(body, status = 200) {
  return Response.json(body, { status });
}
function messageOf3(error) {
  return error instanceof Error ? error.message : String(error);
}
function statusOf(error, fallback) {
  return error instanceof ScriptError ? fallback : 500;
}
function scriptCollectionGet() {
  try {
    return json4({ scripts: listScripts(), options: scriptOptions() });
  } catch (error) {
    return json4({ error: messageOf3(error) }, 500);
  }
}
async function scriptCollectionPost(request) {
  try {
    const body = await request.json();
    if (body.action !== "create") return json4({ error: "\u672A\u77E5\u64CD\u4F5C" }, 400);
    const created = createScript(String(body.name ?? ""));
    return json4({ ...created, scripts: listScripts() });
  } catch (error) {
    return json4({ error: messageOf3(error) }, statusOf(error, 400));
  }
}
function scriptDetailGet(name2) {
  try {
    return json4(loadScript(name2));
  } catch (error) {
    return json4({ error: messageOf3(error) }, statusOf(error, 404));
  }
}
async function scriptDetailPost(request, name2) {
  try {
    const body = await request.json();
    const action = String(body.action ?? "");
    if (action === "save") {
      const script = saveDraft(name2, body.draft);
      return json4({ script, handedOff: loadScript(name2).handedOff });
    }
    if (action === "confirm") {
      const step = String(body.step ?? "");
      if (!STEPS2.has(step)) throw new ScriptError("\u672A\u77E5\u7684\u786E\u8BA4\u6B65\u9AA4");
      const script = confirmStep(name2, step, body.draft);
      return json4({ script, handedOff: loadScript(name2).handedOff });
    }
    throw new ScriptError("\u672A\u77E5\u64CD\u4F5C");
  } catch (error) {
    const saved = error instanceof ScriptError && error.saved;
    let script = null;
    let handedOff2 = false;
    if (saved) {
      try {
        const loaded2 = loadScript(name2);
        script = loaded2.script;
        handedOff2 = loaded2.handedOff;
      } catch {
        script = null;
      }
    }
    return json4({ error: messageOf3(error), script, handedOff: handedOff2 }, statusOf(error, 400));
  }
}

// packages/plugin/src/host/script-route.ts
async function send2(res, response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === "transfer-encoding") return;
    res.setHeader(key, value);
  });
  res.end(await response.text());
}
async function handleScript(req, res, path53) {
  if (path53 !== "/script" && !path53.startsWith("/script/")) return false;
  const method = String(req.method ?? "GET");
  if (path53 === "/script" && method === "GET") {
    await send2(res, scriptCollectionGet());
    return true;
  }
  if (path53 === "/script" && method === "POST") {
    await send2(res, await scriptCollectionPost(await nodeRequest(req)));
    return true;
  }
  const detail = /^\/script\/([^/]+)$/.exec(path53);
  if (!detail) {
    await send2(res, Response.json({ error: "not found", path: path53 }, { status: 404 }));
    return true;
  }
  const name2 = decodeURIComponent(detail[1]);
  if (method === "GET") {
    await send2(res, scriptDetailGet(name2));
    return true;
  }
  if (method === "POST") {
    await send2(res, await scriptDetailPost(await nodeRequest(req), name2));
    return true;
  }
  await send2(res, Response.json({ error: "method not allowed", method }, { status: 405 }));
  return true;
}

// packages/core/src/prompts/store.ts
init_config();
import fs54 from "node:fs";
import path51 from "node:path";
import { createHash as createHash2, randomUUID as randomUUID4 } from "node:crypto";
var PromptError = class extends Error {
  status;
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
};
var fail3 = (message) => {
  throw new PromptError(message);
};
var object = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var strings = (v) => Array.isArray(v) && v.every((s) => typeof s === "string" && !!s.trim());
var integer = (v) => Number.isSafeInteger(v) && Number(v) >= 0;
var date = (v) => typeof v === "string" && Number.isFinite(Date.parse(v));
var hash = (s) => createHash2("sha256").update(s).digest("hex");
var empty = () => ({ schemaVersion: 1, revision: 0, entries: [], copies: [] });
function validateContent(v) {
  if (!object(v)) fail3("\u8BCD\u6761\u5FC5\u987B\u662F JSON \u5BF9\u8C61");
  const c = v;
  for (const k of ["name", "text", "note", "source"]) if (typeof c[k] !== "string") fail3(`${k} \u5FC5\u987B\u662F\u6587\u672C`);
  if (!c.name.trim()) fail3("\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A");
  if (!c.text.trim()) fail3("\u6B63\u6587\u4E0D\u80FD\u4E3A\u7A7A");
  if (!["positive", "negative"].includes(String(c.polarity))) fail3("\u7528\u9014\u5FC5\u987B\u4E3A positive \u6216 negative");
  if (!object(c.categories) || !["work", "character", "plot"].every((k) => strings(c.categories[k]))) fail3("\u5206\u7C7B work / character / plot \u5FC5\u987B\u662F\u6587\u672C\u6570\u7EC4");
  if (!strings(c.tags)) fail3("\u6807\u7B7E\u5FC5\u987B\u662F\u6587\u672C\u6570\u7EC4");
  if (!object(c.constraints)) fail3("\u9002\u7528\u7EA6\u675F\u5FC5\u987B\u662F\u5BF9\u8C61");
  for (const [k, value] of Object.entries(c.constraints)) {
    if (!["baseModel", "lora", "trigger", "triggerSource", "fingerprint"].includes(k) || typeof value !== "string") fail3(`\u7EA6\u675F ${k} \u5FC5\u987B\u662F\u5DF2\u77E5\u6587\u672C\u5B57\u6BB5`);
  }
}
function validateVersion(v) {
  validateContent(v);
  const row = v;
  if (!integer(row.revision) || row.revision < 1 || !date(row.updatedAt)) fail3("\u8BCD\u6761\u4FEE\u8BA2\u53F7\u6216\u4FEE\u6539\u65F6\u95F4\u65E0\u6548");
}
function validateLibrary(v) {
  if (!object(v) || v.schemaVersion !== 1 || !integer(v.revision) || !Array.isArray(v.entries) || !Array.isArray(v.copies)) fail3("\u5E93\u7ED3\u6784\u65E0\u6548\uFF1A\u9700\u8981 schemaVersion=1\u3001revision\u3001entries\u3001copies");
  const lib = v;
  const ids = /* @__PURE__ */ new Set();
  for (const e of lib.entries) {
    validateVersion(e);
    if (typeof e.id !== "string" || !e.id || ids.has(e.id)) fail3("\u8BCD\u6761 ID \u7F3A\u5931\u6216\u91CD\u590D");
    ids.add(e.id);
    if (!date(e.createdAt) || !["draft", "published"].includes(e.state) || typeof e.locked !== "boolean" || typeof e.archived !== "boolean") fail3("\u8BCD\u6761\u72B6\u6001\u3001\u9501\u5B9A\u3001\u5F52\u6863\u6216\u521B\u5EFA\u65F6\u95F4\u65E0\u6548");
    if (e.importKey !== void 0 && typeof e.importKey !== "string") fail3("\u5BFC\u5165\u6765\u6E90\u952E\u65E0\u6548");
    if (e.published) {
      validateVersion(e.published);
      if (e.published.revision > e.revision) fail3("\u53D1\u5E03\u7248\u4FEE\u8BA2\u4E0D\u80FD\u665A\u4E8E\u5F53\u524D\u7248\u672C");
    }
    if (e.state === "published" && (!e.published || JSON.stringify(version(e)) !== JSON.stringify(e.published))) fail3("\u53D1\u5E03\u72B6\u6001\u5FC5\u987B\u5BF9\u5E94\u5F53\u524D\u53D1\u5E03\u5FEB\u7167");
  }
  const copyIds = /* @__PURE__ */ new Set();
  for (const c of lib.copies) {
    if (!object(c) || typeof c.id !== "string" || !c.id || copyIds.has(c.id) || !ids.has(c.entryId) || !integer(c.revision) || !date(c.at) || typeof c.destination !== "string" || !["text", "snapshot"].includes(c.format) || !["published", "draft"].includes(c.version) || typeof c.warningAcknowledged !== "boolean") fail3("\u590D\u5236\u8BB0\u5F55\u7ED3\u6784\u65E0\u6548");
    copyIds.add(c.id);
    validateVersion(c.snapshot);
    if (c.snapshot.revision !== c.revision) fail3("\u590D\u5236\u8BB0\u5F55\u4FEE\u8BA2\u53F7\u4E0D\u5339\u914D");
  }
}
function content(c) {
  validateContent(c);
  return structuredClone({ name: c.name, text: c.text, polarity: c.polarity, categories: c.categories, tags: c.tags, note: c.note, source: c.source, constraints: c.constraints });
}
function version(e) {
  return { ...content(e), revision: e.revision, updatedAt: e.updatedAt };
}
function promptWarnings(c) {
  if (!c.constraints.lora) return ["\u672A\u9A8C\u8BC1\uFF1A\u6CA1\u6709\u7ED1\u5B9A\u53EF\u6838\u5BF9\u7684 LoRA \u4FE1\u606F\uFF1B\u6587\u672C\u4E0D\u4FDD\u8BC1\u51FA\u56FE\u6548\u679C"];
  const out = [];
  if (!c.constraints.triggerSource || !c.constraints.trigger) out.push("\u672A\u9A8C\u8BC1\uFF1A\u8BF7\u586B\u5199\u89E6\u53D1\u8BCD\u53CA\u5176\u5143\u6570\u636E\u6216\u4EBA\u5DE5\u786E\u8BA4\u6765\u6E90");
  if (c.constraints.trigger && !c.text.includes(c.constraints.trigger)) out.push("\u5DF2\u77E5\u51B2\u7A81\uFF1A\u6B63\u6587\u672A\u5305\u542B\u767B\u8BB0\u7684 LoRA \u89E6\u53D1\u8BCD\uFF08\u4EC5\u8B66\u544A\uFF0C\u4E0D\u81EA\u52A8\u6539\u5199\uFF09");
  return out;
}
function searchPrompts(entries, f = {}) {
  return entries.filter((e) => e.archived === !!f.archived && (!f.q || `${e.name}
${e.text}`.toLowerCase().includes(f.q.toLowerCase())) && ["work", "character", "plot"].every((k) => !f[k]?.length || f[k].some((s) => e.categories[k].includes(s))) && (!f.tags?.length || f.tags.every((s) => e.tags.includes(s))));
}
function duplicates(entries, c, exclude) {
  return entries.filter((e) => !e.archived && e.id !== exclude && e.text === c.text && e.polarity === c.polarity && ["baseModel", "lora", "trigger", "fingerprint"].every((k) => e.constraints[k] === c.constraints[k])).map((e) => e.id);
}
var PromptStore = class {
  file;
  legacy;
  constructor(file2 = path51.join(workstationRoot(), "data/prompts/prompts.json"), legacy = path51.join(localAiRoot(), "scripts/comic/promptlib.json")) {
    this.file = file2;
    this.legacy = legacy;
  }
  read() {
    if (!fs54.existsSync(this.file)) return { library: empty(), etag: "absent" };
    const raw = fs54.readFileSync(this.file, "utf8");
    let library;
    try {
      library = JSON.parse(raw);
    } catch {
      throw new PromptError("\u5E93\u6587\u4EF6\u4E0D\u662F\u6709\u6548 JSON\uFF1B\u8BF7\u4ECE\u5907\u4EFD\u6062\u590D\uFF0C\u539F\u6587\u4EF6\u672A\u6539\u52A8", 422);
    }
    validateLibrary(library);
    return { library, etag: hash(raw) };
  }
  backups() {
    const dir = path51.join(path51.dirname(this.file), "backups");
    if (!fs54.existsSync(dir)) return [];
    return fs54.readdirSync(dir).filter((n) => /^\d{13}-[a-f0-9-]+\.json$/.test(n)).sort().reverse().flatMap((name2) => {
      try {
        const lib = this.backup(name2);
        return [{ name: name2, revision: lib.revision, at: new Date(Number(name2.slice(0, 13))).toISOString() }];
      } catch {
        return [];
      }
    });
  }
  backup(name2) {
    if (!/^\d{13}-[a-f0-9-]+\.json$/.test(name2)) fail3("\u5907\u4EFD\u540D\u79F0\u65E0\u6548");
    const lib = JSON.parse(fs54.readFileSync(path51.join(path51.dirname(this.file), "backups", name2), "utf8"));
    validateLibrary(lib);
    return lib;
  }
  previewRollback(name2) {
    const target = this.backup(name2);
    const current3 = this.read().library;
    return { target, added: target.entries.filter((e) => !current3.entries.some((c) => c.id === e.id)).map((e) => e.name), removed: current3.entries.filter((e) => !target.entries.some((c) => c.id === e.id)).map((e) => e.name), changed: target.entries.filter((e) => {
      const c = current3.entries.find((c2) => c2.id === e.id);
      return c && JSON.stringify(c) !== JSON.stringify(e);
    }).map((e) => e.name), copiesBefore: current3.copies.length, copiesAfter: target.copies.length };
  }
  previewImport(includePersona = false) {
    const raw = fs54.readFileSync(this.legacy, "utf8");
    const old = JSON.parse(raw);
    if (!object(old)) fail3("\u65E7\u5E93\u5FC5\u987B\u4E3A JSON \u5BF9\u8C61");
    const rows = [];
    for (const group of ["character", "style", "negative", "scene", ...includePersona ? ["_persona"] : []]) {
      const groupData = old[group];
      if (!object(groupData)) continue;
      for (const [key, text] of Object.entries(groupData)) {
        if (key.startsWith("_") || typeof text !== "string" || !text.trim()) continue;
        rows.push({ key: `${group}/${key}`, content: { name: key, text, polarity: group === "negative" || group === "_persona" && key === "negative" ? "negative" : "positive", categories: { work: [], character: [], plot: [] }, tags: [`legacy:${group}`], note: "\u65E7\u5206\u7EC4\u4FDD\u7559\u4E3A\u6807\u7B7E\uFF1B\u5206\u7C7B\u5F85\u4EBA\u5DE5\u786E\u8BA4", source: `scripts/comic/promptlib.json#${group}/${key}`, constraints: {} } });
      }
    }
    const current3 = this.read().library;
    const candidates = rows.map((row) => ({ ...row, conflict: current3.entries.find((e) => e.importKey === row.key)?.id, duplicates: duplicates(current3.entries, row.content) }));
    return { sourceEtag: hash(raw), total: candidates.length, conflicts: candidates.filter((c) => c.conflict).length, candidates, ignored: ["sampling", "canvas", "model", "generation", "page_template"], personaNeedsConfirmation: !includePersona };
  }
  mutate(expected, command) {
    fs54.mkdirSync(path51.dirname(this.file), { recursive: true });
    const lock = `${this.file}.lock`;
    let fd;
    try {
      fd = fs54.openSync(lock, "wx");
    } catch {
      throw new PromptError("\u8BCD\u5E93\u6B63\u5728\u4FDD\u5B58\uFF1B\u8BF7\u91CD\u65B0\u8F7D\u5165\u540E\u518D\u8BD5\uFF08\u9057\u7559\u9501\u8BF7\u786E\u8BA4\u6CA1\u6709\u4FDD\u5B58\u8FDB\u7A0B\u540E\u79FB\u9664\uFF09", 409);
    }
    try {
      const before = this.read();
      if (!expected || expected.revision !== before.library.revision || expected.etag !== before.etag) throw new PromptError("\u8BCD\u5E93\u5DF2\u88AB\u5176\u4ED6\u7A97\u53E3\u6216\u5916\u90E8\u7F16\u8F91\u4FEE\u6539\uFF0C\u8BF7\u4FDD\u7559\u5F53\u524D\u8F93\u5165\u5E76\u91CD\u65B0\u8F7D\u5165\u540E\u518D\u4FDD\u5B58", 409);
      let lib = structuredClone(before.library);
      const now2 = (/* @__PURE__ */ new Date()).toISOString();
      const make = (c, importKey) => ({ ...content(c), id: randomUUID4(), revision: 1, createdAt: now2, updatedAt: now2, state: "draft", locked: false, archived: false, ...importKey ? { importKey } : {} });
      if (command.action === "create") lib.entries.push(make(command.content));
      else if (command.action === "rollback") lib = structuredClone(this.backup(command.backup));
      else if (command.action === "import") {
        const preview = this.previewImport(command.includePersona);
        if (preview.sourceEtag !== command.sourceEtag) throw new PromptError("\u65E7\u5E93\u5DF2\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u9884\u89C8\u5BFC\u5165", 409);
        for (const c of preview.candidates) if (!c.conflict) lib.entries.push(make(c.content, c.key));
      } else {
        const entry = lib.entries.find((e) => e.id === command.id);
        if (!entry) throw new PromptError("\u8BCD\u6761\u4E0D\u5B58\u5728", 404);
        if (command.action === "copy") {
          if (entry.archived) fail3("\u5F52\u6863\u8BCD\u6761\u4E0D\u80FD\u590D\u5236");
          const snap = command.version === "published" ? entry.published : command.version === "draft" ? version(entry) : void 0;
          if (!snap) fail3("\u6CA1\u6709\u53D1\u5E03\u7248\uFF1B\u590D\u5236\u8349\u7A3F\u9700\u8981\u663E\u5F0F\u9009\u62E9");
          const selected = snap;
          if (selected.revision !== command.revision) throw new PromptError("\u590D\u5236\u7248\u672C\u5DF2\u7ECF\u6539\u53D8\uFF0C\u8BF7\u91CD\u65B0\u590D\u5236", 409);
          if (!["text", "snapshot"].includes(command.format) || typeof command.destination !== "string" || typeof command.warningAcknowledged !== "boolean") fail3("\u590D\u5236\u767B\u8BB0\u683C\u5F0F\u65E0\u6548");
          if (promptWarnings(selected).length && !command.warningAcknowledged) fail3("\u8BF7\u5148\u786E\u8BA4\u89E6\u53D1\u8BCD\u8B66\u544A\u6216\u672A\u9A8C\u8BC1\u63D0\u793A");
          lib.copies.push({ id: randomUUID4(), entryId: entry.id, revision: selected.revision, at: now2, destination: command.destination, format: command.format, version: command.version, snapshot: structuredClone(selected), warningAcknowledged: command.warningAcknowledged });
        } else if (command.action === "lock") {
          if (typeof command.locked !== "boolean") fail3("\u9501\u5B9A\u503C\u5FC5\u987B\u662F\u5E03\u5C14\u503C");
          entry.locked = command.locked;
        } else {
          if (entry.locked) fail3("\u8BCD\u6761\u5DF2\u9501\u5B9A\uFF0C\u8BF7\u5148\u89E3\u9501");
          if (entry.archived && command.action !== "restore") fail3("\u8BCD\u6761\u5DF2\u5F52\u6863\uFF0C\u8BF7\u5148\u6062\u590D");
          if (command.action === "save") {
            Object.assign(entry, content(command.content));
            entry.state = "draft";
          } else if (command.action === "draft") entry.state = "draft";
          else if (command.action === "archive") entry.archived = true;
          else if (command.action === "restore") entry.archived = false;
          else if (command.action !== "publish") fail3("\u672A\u77E5\u64CD\u4F5C");
          entry.revision++;
          entry.updatedAt = now2;
          if (command.action === "publish") {
            entry.state = "published";
            entry.published = version(entry);
          } else if (entry.state === "published") entry.state = "draft";
        }
      }
      lib.revision = before.library.revision + 1;
      validateLibrary(lib);
      const dir = path51.join(path51.dirname(this.file), "backups");
      fs54.mkdirSync(dir, { recursive: true });
      fs54.writeFileSync(path51.join(dir, `${Date.now()}-${randomUUID4()}.json`), JSON.stringify(before.library, null, 2), { flag: "wx" });
      const temp = `${this.file}.${randomUUID4()}.tmp`;
      try {
        fs54.writeFileSync(temp, JSON.stringify(lib, null, 2), { flag: "wx" });
        fs54.renameSync(temp, this.file);
      } finally {
        if (fs54.existsSync(temp)) fs54.unlinkSync(temp);
      }
      this.prune();
      return this.read();
    } finally {
      fs54.closeSync(fd);
      fs54.unlinkSync(lock);
    }
  }
  prune() {
    const backups = this.backups();
    const keep = new Set(backups.slice(0, 30).map((b) => b.name));
    const days = /* @__PURE__ */ new Set();
    for (const b of backups) if (Date.now() - Date.parse(b.at) <= 30 * 864e5 && !days.has(b.at.slice(0, 10))) {
      keep.add(b.name);
      days.add(b.at.slice(0, 10));
    }
    for (const b of backups) if (!keep.has(b.name)) fs54.unlinkSync(path51.join(path51.dirname(this.file), "backups", b.name));
  }
};

// packages/plugin/src/host/prompts-route.ts
async function handlePrompts(req, res, pathname, store = new PromptStore()) {
  if (pathname !== "/prompts" && !pathname.startsWith("/prompts/")) return false;
  let status = 200;
  let result;
  try {
    const url2 = new URL(req.url ?? "/", "http://localhost");
    const query = url2.searchParams;
    if (req.method === "GET") {
      if (pathname === "/prompts") {
        const view2 = store.read();
        result = { ...view2, entries: searchPrompts(view2.library.entries, { q: query.get("q") ?? "", work: query.getAll("work"), character: query.getAll("character"), plot: query.getAll("plot"), tags: query.getAll("tag"), archived: query.get("archived") === "true" }) };
      } else if (pathname === "/prompts/backups") result = { backups: store.backups() };
      else if (pathname === "/prompts/backup-preview") result = store.previewRollback(query.get("name") ?? "");
      else if (pathname === "/prompts/import-preview") result = store.previewImport(query.get("persona") === "true");
      else if (pathname.startsWith("/prompts/entry/")) {
        const entry = store.read().library.entries.find((e) => e.id === decodeURIComponent(pathname.slice("/prompts/entry/".length)));
        if (!entry) throw new PromptError("\u8BCD\u6761\u4E0D\u5B58\u5728", 404);
        result = { entry, warnings: promptWarnings(entry) };
      } else throw new PromptError("\u672A\u627E\u5230\u63D0\u793A\u8BCD\u63A5\u53E3", 404);
    } else if (req.method === "POST") {
      const body = await (await nodeRequest(req)).json();
      if (pathname === "/prompts/check") {
        validateContent(body.content);
        result = { duplicates: duplicates(store.read().library.entries, body.content, body.id), warnings: promptWarnings(body.content) };
      } else if (pathname === "/prompts") {
        if (!body.command || !["create", "save", "publish", "draft", "archive", "restore", "lock", "import", "rollback", "copy"].includes(body.command.action)) throw new PromptError("\u672A\u77E5\u63D0\u793A\u8BCD\u64CD\u4F5C");
        const view2 = store.mutate(body.expected, body.command);
        result = { ...view2, warnings: view2.library.entries.flatMap((e) => promptWarnings(e).map((message) => ({ id: e.id, message }))) };
      } else throw new PromptError("\u672A\u627E\u5230\u63D0\u793A\u8BCD\u63A5\u53E3", 404);
    } else throw new PromptError("\u4E0D\u652F\u6301\u6B64 HTTP \u65B9\u6CD5", 405);
  } catch (e) {
    status = e instanceof PromptError ? e.status : e instanceof SyntaxError ? 400 : 500;
    result = { error: e instanceof Error ? e.message : String(e), code: status === 409 ? "PROMPTLIB_CONFLICT" : "PROMPTLIB_ERROR" };
  }
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(result));
  return true;
}

// packages/plugin/src/host/tools.ts
init_services();
var SERVICE_ACTIONS = /* @__PURE__ */ new Set(["list", "start", "stop", "open"]);
var JOB_ACTIONS = /* @__PURE__ */ new Set(["start", "status", "cancel", "log", "continue"]);
var COMIC_ACTIONS = /* @__PURE__ */ new Set(["list", "detail", "gen", "compose", "validate", "export", "models", "models-use", "loras", "animate"]);
var SCRIPT_ACTIONS = /* @__PURE__ */ new Set(["list", "detail", "create", "save", "confirm"]);
var DUB_ACTIONS = /* @__PURE__ */ new Set(["list", "detail", "bind", "unbind", "preview", "export", "job"]);
var ASSET_BASE2 = "/dsh-local/ws/comic";
function textResult(value) {
  return [{ type: "text", text: JSON.stringify(value, null, 2) }];
}
function reject(error) {
  return { ok: false, error };
}
function wsServiceTool() {
  return {
    name: "ws_service",
    description: "\u7BA1\u7406\u672C\u673A GPU \u670D\u52A1\uFF08ComfyUI\u3001IndexTTS\u3001RVC\u3001UVR5\u3001GPT-SoVITS\uFF09\u3002action=list \u5217\u51FA\u7AEF\u53E3\u4E0E\u662F\u5426\u5728\u542C\uFF1Bstart \u542F\u52A8\uFF1Bstop \u505C\u6B62\uFF08\u542B\u4E0D\u662F\u672C\u63D2\u4EF6\u542F\u52A8\u7684\u8FDB\u7A0B\uFF09\uFF1Bopen \u542F\u52A8\u5E76\u9489\u4F4F GPU\uFF0C\u8FD4\u56DE\u9875\u9762\u5730\u5740\u3002\u663E\u5361\u88AB\u5360\u65F6\u8FD4\u56DE code=gpu_busy \u4E0E blocker\uFF0C\u5148 stop \u90A3\u4E2A\u670D\u52A1\u518D\u91CD\u8BD5\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["list", "start", "stop", "open"],
          description: "list \u4E0D\u9700\u8981 id\uFF1B\u5176\u4F59\u52A8\u4F5C\u9700\u8981 id"
        },
        id: {
          type: "string",
          description: "comfyui | indextts | indextts-worker | rvc | uvr | gptsovits"
        }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = args?.action ?? "";
      if (!SERVICE_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F list\u3001start\u3001stop \u6216 open");
      if (action === "list") return { ok: true, services: await serviceViews() };
      if (!args.id) return reject("start / stop / open \u9700\u8981 id");
      const result = await runServiceAction(args.id, action);
      return result.body;
    }
  };
}
function wsJobTool() {
  return {
    name: "ws_job",
    description: "\u63D0\u4EA4\u6216\u67E5\u770B\u901A\u7528\u4F5C\u4E1A\uFF08\u6587\u751F\u56FE image\u3001\u5FF5\u7A3F tts\u3001\u89D2\u8272\u6784\u5EFA character\uFF09\u3002action=start \u63D0\u4EA4\u5E76\u8FDB\u5165\u961F\u5217\uFF1Bstatus \u770B\u72B6\u6001\uFF1Blog \u770B\u65E5\u5FD7\u5C3E\u90E8\uFF1Bcancel \u53D6\u6D88\u6392\u961F\u6216\u6B63\u5728\u8DD1\u7684\u4F5C\u4E1A\uFF1Bcontinue \u5728\u89D2\u8272\u8BD5\u542C\u540E\u7EE7\u7EED\u8BAD\u7EC3\u3002\u5EFA\u6A21\uFF08model\uFF09\u9700\u8981\u4E0A\u4F20\u56FE\u7247\uFF0C\u8FD9\u4E00\u7248\u5DE5\u5177\u4E0D\u63A5\u53D7\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["start", "status", "cancel", "log", "continue"]
        },
        id: { type: "string", description: "status / log / cancel / continue \u5FC5\u586B" },
        type: { type: "string", enum: ["image", "tts", "character", "model"], description: "start \u5FC5\u586B" },
        image: { type: "string", description: "\u5EFA\u6A21\u7528\u7684\u672C\u5730\u56FE\u7247\u7EDD\u5BF9\u8DEF\u5F84" },
        faces: { type: "number", description: "\u5EFA\u6A21\u9762\u6570\uFF0C\u9ED8\u8BA4 16000\uFF0C\u8303\u56F4 500\u201320000" },
        positive: { type: "string", description: "\u6587\u751F\u56FE\u6B63\u5411\u63D0\u793A\u8BCD" },
        negative: { type: "string" },
        seed: { description: "\u6570\u5B57\uFF0C\u6216\u7A7A\u5B57\u7B26\u4E32\u8868\u793A\u968F\u673A" },
        width: { type: "number" },
        height: { type: "number" },
        character: { type: "string", description: "\u5FF5\u7A3F\u6216\u89D2\u8272\u6784\u5EFA\u7684\u89D2\u8272\u540D" },
        text: { type: "string", description: "\u5FF5\u7A3F\u6587\u7A3F" },
        lang: { type: "string", enum: ["ZH", "JA"] },
        sources: {
          type: "array",
          items: { type: "string" },
          description: "\u89D2\u8272\u6784\u5EFA\u7684\u672C\u5730\u97F3\u89C6\u9891\u7EDD\u5BF9\u8DEF\u5F84"
        },
        uvr: { type: "string" },
        f0Lo: { type: "number" },
        f0Hi: { type: "number" },
        keep: { type: "array", items: { type: "string" }, description: "continue\uFF1A\u7559\u4E0B\u7684\u7247\u6BB5\u540D" },
        restore: { type: "array", items: { type: "string" }, description: "continue\uFF1A\u4ECE\u97F3\u9AD8\u4E0D\u7B26\u91CC\u635E\u56DE\u7684\u7247\u6BB5\u540D" },
        ref: { type: "string", description: "continue\uFF1A\u53C2\u8003\u97F3\u7247\u6BB5\u540D\uFF0C\u53EF\u7701\u7565" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!JOB_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F start\u3001status\u3001cancel\u3001log \u6216 continue");
      const id = typeof args.id === "string" ? args.id : "";
      if (action === "status" || action === "log") {
        if (!id) return reject(`${action} \u9700\u8981 id`);
        return jobStatus(id).body;
      }
      if (action === "cancel") {
        if (!id) return reject("cancel \u9700\u8981 id");
        return (await cancelJobAction(id)).body;
      }
      if (action === "continue") {
        if (!id) return reject("continue \u9700\u8981 id");
        const result = await continueJobAction(id, {
          keep: Array.isArray(args.keep) ? args.keep.map(String) : [],
          restore: Array.isArray(args.restore) ? args.restore.map(String) : [],
          ref: typeof args.ref === "string" ? args.ref : null
        });
        return result.body;
      }
      const type = String(args.type ?? "");
      if (!type) return reject("start \u9700\u8981 type");
      const body = { type };
      for (const key of ["positive", "negative", "seed", "width", "height", "character", "text", "lang", "sources", "uvr", "f0Lo", "f0Hi", "image", "faces"]) {
        if (args[key] !== void 0) body[key] = args[key];
      }
      return (await submitJob(body)).body;
    }
  };
}
function wsComicTool() {
  return {
    name: "ws_comic",
    description: "\u64CD\u4F5C\u6F2B\u753B\u9879\u76EE\u3002action=list \u5217\u9879\u76EE\uFF1Bdetail \u8BFB\u4E00\u90E8\u7684\u5206\u683C\u4E0E\u6210\u54C1\uFF1Bvalidate \u505A\u5951\u7EA6\u6821\u9A8C\uFF1Bgen \u9010\u683C\u51FA\u56FE\uFF1Bcompose \u62FC\u9875\uFF1Bexport \u5BFC\u51FA\u6210\u54C1 zip \u5E76\u8FD4\u56DE\u843D\u76D8\u8DEF\u5F84\uFF1Banimate \u7528 2.5D \u8FD0\u955C\u628A\u5206\u683C\u56FE\u505A\u6210\u52A8\u6001 mp4\uFF08\u7EAF CPU\uFF0C\u4E0D\u5360 ComfyUI\uFF09\u3002models \u5217\u51FA\u5E95\u6A21\uFF1Bmodels-use \u628A\u8BCD\u5E93\u9ED8\u8BA4\u7248\u672C\u6539\u6210 id\uFF1Bloras \u5217\u51FA LoRA \u4E0E\u95EE\u9898\u3002gen / compose \u4F1A\u5360 GPU\uFF0C\u8C03\u7528\u524D\u5148 validate\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["list", "detail", "gen", "compose", "validate", "export", "models", "models-use", "loras", "animate"]
        },
        project: { type: "string", description: "\u9879\u76EE\u76EE\u5F55\u540D\u3002\u9664 list\u3001models\u3001models-use\u3001loras \u5916\u5FC5\u586B" },
        id: { type: "string", description: "models-use \u8981\u8BBE\u6210\u9ED8\u8BA4\u7684\u5E95\u6A21\u7248\u672C id" },
        run: { type: "string", description: "\u53D8\u4F53\u7EC4\u540D\u3002\u7701\u7565\u8868\u793A\u57FA\u51C6\u9879\u76EE" },
        only: { type: "array", items: { type: "string" }, description: "gen \u65F6\u53EA\u51FA\u8FD9\u4E9B\u683C" },
        force: { type: "boolean" },
        panels: {
          description: "export \u65F6\u4E3A boolean\uFF08\u8FDE\u5206\u683C\u539F\u56FE\uFF09\uFF1Banimate \u65F6\u4E3A string[]\uFF08\u53EA\u5904\u7406\u8FD9\u4E9B\u683C\uFF09"
        },
        spec: { type: "boolean", description: "export \u65F6\u8FDE comic.json \u7B49\u89C4\u683C\u6587\u4EF6" },
        seconds: { type: "number", description: "animate\uFF1A\u6BCF\u683C\u65F6\u957F\uFF0C\u9ED8\u8BA4 2.6" },
        fps: { type: "number", description: "animate\uFF1A\u5E27\u7387\uFF0C\u9ED8\u8BA4 24" },
        strength: { type: "number", description: "animate\uFF1A\u89C6\u5DEE\u5E45\u5EA6\uFF0C\u9ED8\u8BA4 30" },
        zoom: { type: "number", description: "animate\uFF1A\u63A8\u955C\uFF0C\u9ED8\u8BA4 1.055" },
        transition: { type: "number", description: "animate\uFF1A\u4EA4\u53C9\u6EB6\u89E3\u79D2\u6570\uFF0C\u9ED8\u8BA4 0.5\uFF1B0=\u786C\u5207" },
        audio: {
          type: "string",
          enum: ["reuse", "tts", "none"],
          description: "animate\uFF1Areuse=\u7528 dub/lines \u5DF2\u6709\u914D\u97F3\uFF1Btts=\u7F3A\u5219\u8D70\u6709\u58F0\u6F2B\u753B\u5408\u6210\uFF1Bnone=\u65E0\u58F0"
        },
        gap: { type: "number", description: "animate\uFF1A\u540C\u4E00\u683C\u591A\u53E5\u95F4\u9694\u79D2\u6570\uFF0C\u9ED8\u8BA4 0.15" },
        overflow: {
          type: "string",
          enum: ["trim", "extend", "speed"],
          description: "animate\uFF1A\u97F3\u9891\u6BD4\u89C6\u9891\u957F\u65F6 trim \u622A\u65AD / extend \u62C9\u957F\u753B\u9762 / speed \u52A0\u901F\uFF08\u22641.15\xD7\uFF09"
        },
        subtitle: {
          type: "string",
          enum: ["dub", "none"],
          description: "animate\uFF1Adub=\u70E7\u6709\u58F0\u6F2B\u753B\u540C\u6B3E\u5B57\u5E55\uFF1Bnone=\u4E0D\u70E7"
        },
        showSpeaker: { type: "boolean", description: "animate\uFF1A\u5B57\u5E55\u662F\u5426\u5E26\u300C\u8BF4\u8BDD\u4EBA\uFF1A\u300D\u524D\u7F00\uFF0C\u9ED8\u8BA4 true" },
        interp: {
          type: "string",
          enum: ["none", "blend", "mci"],
          description: "animate\uFF1A\u8865\u5E27\u6A21\u5F0F\uFF0Cnone=\u4E0D\u8865\uFF1Bblend=\u4E24\u5E27\u6DF7\u5408\uFF08\u5FEB\uFF0C\u6709\u91CD\u5F71\uFF09\uFF1Bmci=\u8FD0\u52A8\u8865\u507F\uFF08\u6162\uFF0C\u66F4\u987A\uFF09"
        },
        interpFps: { type: "number", description: "animate\uFF1A\u8865\u5E27\u76EE\u6807\u5E27\u7387\uFF0C\u9ED8\u8BA4 60\uFF08fps \u4ECD\u662F\u8FD0\u955C\u6E90\u5E27\u7387\uFF09" },
        motion: {
          type: "string",
          enum: ["push", "left", "right", "tilt-up", "tilt-down", "breathe", "still"],
          description: "animate\uFF1A\u8FD0\u955C\u9884\u8BBE\uFF0C\u9ED8\u8BA4 push"
        },
        ease: {
          type: "string",
          enum: ["smooth", "linear", "out", "in"],
          description: "animate\uFF1A\u7F13\u52A8\uFF0C\u9ED8\u8BA4 smooth"
        },
        dof: { type: "number", description: "animate\uFF1A\u666F\u6DF1\u865A\u5316 0\u20131\uFF0C\u9ED8\u8BA4 0.5" },
        handheld: { type: "number", description: "animate\uFF1A\u624B\u6301\u5FAE\u6296 0\u20131\uFF0C\u9ED8\u8BA4 0" },
        bgm: {
          type: "object",
          additionalProperties: true,
          description: 'animate\uFF1A\u80CC\u666F\u97F3\u4E50 { mode:"file", file:"\u66F2\u540D.mp3", volume:0.25, loop:true, fadeIn:1, fadeOut:2, duck:true }\uFF1B\u66F2\u76EE\u653E\u5728 D:\\Local_AI\\media\\bgm'
        },
        panelOverrides: {
          type: "object",
          additionalProperties: true,
          description: "animate\uFF1A\u6309\u683C\u8986\u76D6 seconds/strength/zoom/motion/ease/dof/handheld"
        }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!COMIC_ACTIONS.has(action)) {
        return reject("action \u5FC5\u987B\u662F list\u3001detail\u3001gen\u3001compose\u3001validate\u3001export\u3001models\u3001models-use\u3001loras \u6216 animate");
      }
      if (action === "list") return (await comicCollectionGet()).json();
      if (action === "models") return modelsGet().json();
      if (action === "loras") return lorasGet().json();
      if (action === "models-use") {
        const id = String(args.id ?? "");
        if (!id) return reject("models-use \u9700\u8981 id");
        const response2 = await modelsPost(new Request("http://127.0.0.1/models", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "use", id })
        }));
        const body = await response2.json();
        return response2.ok ? body : { ok: false, ...body };
      }
      const project = String(args.project ?? "");
      if (!project) return reject(`${action} \u9700\u8981 project`);
      const run5 = args.run == null || args.run === "" ? null : String(args.run);
      const query = run5 ? `?run=${encodeURIComponent(run5)}` : "";
      if (action === "detail") {
        const response2 = await comicDetailGet(new Request(`http://127.0.0.1/comic/${encodeURIComponent(project)}/detail${query}`), project, ASSET_BASE2);
        return response2.json();
      }
      if (action === "animate") {
        const panels = Array.isArray(args.panels) ? args.panels.map(String) : Array.isArray(args.only) ? args.only.map(String) : [];
        const body = { type: "animate", project, run: run5, panels };
        for (const key of [
          "seconds",
          "fps",
          "strength",
          "zoom",
          "transition",
          "panelOverrides",
          "audio",
          "gap",
          "overflow",
          "subtitle",
          "showSpeaker",
          "interp",
          "interpFps",
          "motion",
          "ease",
          "dof",
          "handheld",
          "bgm"
        ]) {
          if (args[key] !== void 0) body[key] = args[key];
        }
        return (await submitJob(body)).body;
      }
      if (action === "validate" || action === "gen" || action === "compose") {
        const response2 = await comicJobsPost(
          new Request("http://127.0.0.1/comic/jobs", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              project,
              run: run5,
              action: action === "gen" ? "generate" : action === "compose" ? "compose" : "validate",
              only: Array.isArray(args.only) ? args.only : [],
              force: Boolean(args.force)
            })
          })
        );
        const body = await response2.json();
        return response2.ok ? body : { ok: false, ...body };
      }
      const exportQuery = `${query}${query ? "&" : "?"}${args.panels ? "panels=1&" : ""}${args.spec ? "spec=1" : ""}`;
      const response = await comicExportGet(
        new Request(`http://127.0.0.1/comic/${encodeURIComponent(project)}/export${exportQuery}`),
        project
      );
      if (!response.ok) return { ok: false, ...await response.json() };
      return {
        ok: true,
        pages: Number(response.headers.get("x-export-pages") ?? 0),
        bytes: Number(response.headers.get("x-export-bytes") ?? 0),
        recomposed: response.headers.get("x-export-recomposed") === "1"
      };
    }
  };
}
function wsScriptTool() {
  return {
    name: "ws_script",
    description: "\u64CD\u4F5C\u6F2B\u753B\u811A\u672C\uFF08\u5199\u7A3F\u9636\u6BB5\u7684 script.json\uFF09\u3002action=list \u5217\u811A\u672C\uFF1Bdetail \u8BFB\u4E00\u4EFD\uFF1Bcreate \u65B0\u5EFA\uFF1Bsave \u5B58\u8349\u7A3F\uFF1Bconfirm \u786E\u8BA4\u67D0\u4E00\u6B65\uFF08theme / outline / plot / prompts\uFF09\u3002\u4E0D\u51FA\u56FE\uFF0C\u4E5F\u4E0D\u5199\u6F2B\u753B\u5BF9\u767D\u2014\u2014\u90A3\u662F ws_comic \u7684\u4E8B\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["list", "detail", "create", "save", "confirm"] },
        name: { type: "string", description: "\u811A\u672C\u76EE\u5F55\u540D\uFF1B\u9664 list \u5916\u5FC5\u586B" },
        step: { type: "string", enum: ["theme", "outline", "plot", "prompts"], description: "confirm \u5FC5\u586B" },
        draft: { type: "object", additionalProperties: true, description: "save / confirm \u7684\u8349\u7A3F\u5BF9\u8C61" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!SCRIPT_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F list\u3001detail\u3001create\u3001save \u6216 confirm");
      if (action === "list") return (await scriptCollectionGet()).json();
      const name2 = String(args.name ?? "");
      if (!name2) return reject(`${action} \u9700\u8981 name`);
      if (action === "detail") return (await scriptDetailGet(name2)).json();
      const headers = { "content-type": "application/json" };
      if (action === "create") {
        const response2 = await scriptCollectionPost(
          new Request("http://127.0.0.1/script", {
            method: "POST",
            headers,
            body: JSON.stringify({ action: "create", name: name2 })
          })
        );
        const payload2 = await response2.json();
        return response2.ok ? payload2 : { ok: false, ...payload2 };
      }
      const step = String(args.step ?? "");
      if (action === "confirm" && !step) return reject("confirm \u9700\u8981 step");
      const body = action === "save" ? { action: "save", draft: args.draft ?? {} } : { action: "confirm", step, draft: args.draft ?? {} };
      const response = await scriptDetailPost(
        new Request(`http://127.0.0.1/script/${encodeURIComponent(name2)}`, {
          method: "POST",
          headers,
          body: JSON.stringify(body)
        }),
        name2
      );
      const payload = await response.json();
      return response.ok ? payload : { ok: false, ...payload };
    }
  };
}
function wsDubTool() {
  return {
    name: "ws_dub",
    description: "\u64CD\u4F5C\u6709\u58F0\u6F2B\u753B\u3002action=list \u770B\u8BF4\u8BDD\u4EBA/\u6743\u91CD/\u53EF\u914D\u97F3\u9879\u76EE\uFF1Bdetail \u770B\u4E00\u90E8\u9879\u76EE\u7684\u7ED1\u5B9A\uFF1Bbind/unbind \u7ED9\u67D0\u683C\u67D0\u6761\u6C14\u6CE1\u6307\u5B9A\u6216\u6E05\u9664\u8BF4\u8BDD\u4EBA\uFF1Bpreview \u8BD5\u542C\u4E00\u6761\uFF1Bexport \u51FA\u6574\u7247\uFF08mode=bubble|subtitle\uFF09\uFF1Bjob \u67E5\u4F5C\u4E1A\u3002preview/export \u4F1A\u5360 GPU\u3002",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["list", "detail", "bind", "unbind", "preview", "export", "job"] },
        name: { type: "string", description: "\u6F2B\u753B\u9879\u76EE\u540D\uFF1Blist \u4E0E job \u5916\u5FC5\u586B" },
        panel: { type: "string", description: "\u683C\u5B50 id\uFF0C\u4F8B\u5982 p01" },
        index: { type: "number", description: "\u8BE5\u683C\u7B2C\u51E0\u6761\u6C14\u6CE1\uFF0C\u4ECE 0 \u8D77" },
        speaker: { type: "string", description: "bind \u7684\u8BF4\u8BDD\u4EBA id" },
        tone: { type: "string", description: "bind \u53EF\u9009\u7684\u8BED\u6C14\u6807\u8BB0" },
        mode: { type: "string", enum: ["bubble", "subtitle"], description: "export \u7684\u753B\u9762\u6837\u5F0F" },
        job: { type: "string", description: "job \u7684\u4F5C\u4E1A id" }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => textResult(value)
    },
    async execute(args) {
      const action = String(args?.action ?? "");
      if (!DUB_ACTIONS.has(action)) return reject("action \u5FC5\u987B\u662F list\u3001detail\u3001bind\u3001unbind\u3001preview\u3001export \u6216 job");
      if (action === "list") return (await dubCollectionGet()).json();
      if (action === "job") {
        const id = String(args.job ?? "");
        if (!id) return reject("job \u9700\u8981 job id");
        return (await dubJobGet(id)).json();
      }
      const name2 = String(args.name ?? "");
      if (!name2) return reject(`${action} \u9700\u8981 name`);
      const headers = { "content-type": "application/json" };
      const post = (path53, payload) => new Request(`http://127.0.0.1/dub${path53}`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload)
      });
      const encoded = encodeURIComponent(name2);
      if (action === "detail") return (await dubProjectGet(name2)).json();
      if (action === "bind" || action === "unbind") {
        const panel = String(args.panel ?? "");
        const index = Number(args.index);
        if (!panel || !Number.isInteger(index)) return reject("bind/unbind \u9700\u8981 panel \u4E0E index");
        const payload = { panel, index };
        if (action === "bind") {
          const speaker = String(args.speaker ?? "");
          if (!speaker) return reject("bind \u9700\u8981 speaker");
          payload.speaker = speaker;
          if (args.tone !== void 0) payload.tone = String(args.tone);
        }
        const response2 = await dubProjectPost(await post(`/${encoded}`, payload), name2);
        const body2 = await response2.json();
        return response2.ok ? body2 : { ok: false, ...body2 };
      }
      if (action === "preview") {
        const panel = String(args.panel ?? "");
        const index = Number(args.index);
        if (!panel || !Number.isInteger(index)) return reject("preview \u9700\u8981 panel \u4E0E index");
        const response2 = await dubPreviewPost(await post(`/${encoded}/preview`, { panel, index }), name2);
        const body2 = await response2.json();
        return response2.ok ? body2 : { ok: false, ...body2 };
      }
      const mode = String(args.mode ?? "");
      if (mode !== "bubble" && mode !== "subtitle") return reject("export \u7684 mode \u53EA\u80FD\u662F bubble \u6216 subtitle");
      const response = await dubExportPost(await post(`/${encoded}/export`, { mode }), name2);
      const body = await response.json();
      return response.ok ? body : { ok: false, ...body };
    }
  };
}

// packages/plugin/src/host/index.ts
var name = "@local/local-ai-workstation";
var PWSH_FALLBACK = joinPath(
  process.env.USERPROFILE ?? os4.homedir(),
  ".dsh",
  "profiles",
  "desktop",
  "node_modules",
  "@dsh-ops",
  "pwsh-win32-x64",
  "bin",
  "pwsh.exe"
);
var inject = ["webServer", "tools"];
var VERSION = "0.1.0";
var PREFIX = "/dsh-local/ws";
var PLUGIN_ROOT = resolve2(path52.dirname(fileURLToPath2(import.meta.url)), "../../../..");
var DIST_DIR = path52.dirname(fileURLToPath2(import.meta.url));
var WINDOW_JS = path52.join(DIST_DIR, "window.js");
var WINDOW_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Local_AI \u5DE5\u4F5C\u7AD9</title>
<style>html,body,#ws-window-root{height:100%;margin:0;background:#111}</style>
</head>
<body><div id="ws-window-root"></div><script src="/dsh-local/ws/window.js"></script></body>
</html>`;
var windowAliveUntil = 0;
var windowTheme = {};
var REQUIRED_THEME = [
  "--dsw-alias-bg-base",
  "--dsw-alias-bg-layer-1",
  "--dsw-alias-border-l1",
  "--dsw-alias-label-primary",
  "--dsw-alias-brand-primary"
];
function sanitizeTheme(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!/^--dsw-alias-[a-z0-9-]+$/.test(key)) continue;
    if (typeof value !== "string") continue;
    if (value.length > 120 || /[;{}<>]/.test(value)) continue;
    if (!/^(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color|color-mix)\(/i.test(value) && !/^#[0-9a-f]{3,8}$/i.test(value)) continue;
    out[key] = value;
  }
  return REQUIRED_THEME.every((key) => key in out) ? out : {};
}
function windowHtml() {
  const style = Object.entries(windowTheme).map(([key, value]) => `${key}:${value};`).join("");
  return WINDOW_HTML.replace("</head>", `${style ? `<style>:root{${style}}</style>` : ""}</head>`).replace(
    "<body>",
    `<body${style ? ' data-dsh-theme="1"' : ""}>`
  );
}
function browserCandidates() {
  const local = process.env.LOCALAPPDATA ?? path52.join(os4.homedir(), "AppData", "Local");
  const pf = process.env.ProgramFiles ?? "C:\\Program Files";
  const pf86 = process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)";
  return [
    path52.join(local, "Google", "Chrome", "Application", "chrome.exe"),
    path52.join(pf, "Google", "Chrome", "Application", "chrome.exe"),
    path52.join(pf86, "Google", "Chrome", "Application", "chrome.exe"),
    path52.join(local, "Microsoft", "Edge", "Application", "msedge.exe"),
    path52.join(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
    path52.join(pf86, "Microsoft", "Edge", "Application", "msedge.exe")
  ];
}
function findBrowser() {
  return browserCandidates().find((file2) => fs55.existsSync(file2)) ?? null;
}
function spawnDetached(command, args, options) {
  try {
    const child = spawn7(command, args, options);
    child.on("error", () => {
    });
    child.unref();
  } catch {
  }
}
function focusWindow() {
  const script = "$w=New-Object -ComObject WScript.Shell; $null=$w.AppActivate('Local_AI \u5DE5\u4F5C\u7AD9')";
  spawnDetached("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], {
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });
}
function openWindow(req) {
  if (Date.now() < windowAliveUntil) {
    focusWindow();
    return { ok: true, already: true };
  }
  const hostPort = Number(String(req?.headers?.host ?? "").split(":").pop());
  const port = req?.socket?.localPort || (Number.isInteger(hostPort) ? hostPort : 0);
  if (!port) return { ok: false, error: "\u8BFB\u4E0D\u5230\u5BBF\u4E3B\u7AEF\u53E3" };
  const url2 = `http://127.0.0.1:${port}/dsh-local/ws/window`;
  try {
    const browser = findBrowser();
    if (browser) {
      const profile = path52.join(localAiRoot(), "cache", "window-profile");
      fs55.mkdirSync(profile, { recursive: true });
      spawnDetached(
        browser,
        [
          `--app=${url2}`,
          `--user-data-dir=${profile}`,
          "--window-size=1280,900",
          "--no-first-run",
          "--no-default-browser-check"
        ],
        { detached: true, stdio: "ignore" }
      );
      windowAliveUntil = Date.now() + 3e3;
      return { ok: true, mode: "app" };
    }
    spawnDetached("cmd.exe", ["/d", "/c", "start", "", url2], {
      detached: true,
      stdio: "ignore",
      windowsHide: true
    });
    windowAliveUntil = Date.now() + 3e3;
    return { ok: true, mode: "default-browser" };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
var Config = import_schemastery.default.object({
  root: import_schemastery.default.string().default(PLUGIN_ROOT).description("Local_AI \u6839\u76EE\u5F55\uFF08\u542B models/\u3001tools/\u3001projects/\u3001config.json\uFF09"),
  workstation: import_schemastery.default.string().default("").description("workstation \u76EE\u5F55\uFF0C\u7559\u7A7A\u8868\u793A root/workstation"),
  manageProcesses: import_schemastery.default.boolean().default(true).description("\u662F\u5426\u5728\u542F\u52A8/\u5378\u8F7D\u65F6\u5BF9\u8D26\u5E76\u56DE\u6536\u672C\u63D2\u4EF6\u62C9\u8D77\u8FC7\u7684\u8FDB\u7A0B")
});
var LOOPBACK = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
var SERVICE_ACTIONS2 = /* @__PURE__ */ new Set(["start", "stop", "open"]);
function isLoopback(req) {
  const address = req?.socket?.remoteAddress;
  return typeof address === "string" && LOOPBACK.has(address);
}
function sendJson2(res, status, body) {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("content-length", Buffer.byteLength(text));
  res.end(text);
}
function sendHtml(res, html) {
  res.statusCode = 200;
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.setHeader("content-length", Buffer.byteLength(html));
  res.end(html);
}
function sendWindowJs(res) {
  try {
    const body = fs55.readFileSync(WINDOW_JS);
    res.statusCode = 200;
    res.setHeader("content-type", "text/javascript; charset=utf-8");
    res.setHeader("cache-control", "no-store");
    res.setHeader("content-length", body.length);
    res.end(body);
  } catch {
    sendJson2(res, 404, { ok: false, error: "window.js \u8FD8\u6CA1\u6784\u5EFA" });
  }
}
async function readJson4(req) {
  if (req.body != null && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  let text = "";
  if (typeof req.body === "string") text = req.body;
  else if (typeof req[Symbol.asyncIterator] === "function") {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    text = Buffer.concat(chunks).toString("utf8");
  }
  const trimmed = text.trim();
  if (!trimmed) return {};
  return JSON.parse(trimmed);
}
async function route(req, res) {
  const url2 = new URL(req.url ?? "/", "http://localhost");
  const path53 = url2.pathname.slice(PREFIX.length).replace(/\/+$/, "") || "/";
  if (path53 === "/catalog" && req.method === "GET") {
    await writeWebResponse(req, res, catalogGet());
    return;
  }
  const catalogDownload = /^\/catalog\/([\w.-]+)\/download$/.exec(path53);
  if (catalogDownload && req.method === "POST") {
    await writeWebResponse(req, res, catalogDownloadStart(catalogDownload[1]));
    return;
  }
  if (catalogDownload && req.method === "DELETE") {
    await writeWebResponse(req, res, catalogDownloadCancel(catalogDownload[1]));
    return;
  }
  const catalogCheck = /^\/catalog\/([\w.-]+)\/verify$/.exec(path53);
  if (catalogCheck && req.method === "POST") {
    await writeWebResponse(req, res, await catalogVerify(catalogCheck[1]));
    return;
  }
  if (path53 === "/lora-presets" && req.method === "GET") {
    sendJson2(res, 200, { items: listLoraPresets().map((p) => ({ ...p, issues: presetIssues(p), usedBy: loraPresetUsage(p.id) })) });
    return;
  }
  if (path53 === "/lora-presets" && req.method === "POST") {
    try {
      sendJson2(res, 200, { item: saveLoraPreset(await readJson4(req)) });
    } catch (error) {
      sendJson2(res, 400, { error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }
  if (path53 === "/models" && req.method === "GET") {
    await writeWebResponse(req, res, modelsGet());
    return;
  }
  if (path53 === "/models" && req.method === "POST") {
    let body = {};
    try {
      body = await readJson4(req);
    } catch {
      sendJson2(res, 400, { ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" });
      return;
    }
    const request = new Request("http://127.0.0.1/models", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    await writeWebResponse(req, res, await modelsPost(request));
    return;
  }
  const loraPreview = /^\/loras\/preview\/(.+)$/.exec(path53);
  if (loraPreview && req.method === "GET") {
    let name2 = loraPreview[1];
    try {
      name2 = decodeURIComponent(name2);
    } catch {
      name2 = "";
    }
    await writeWebResponse(req, res, loraPreviewGet(name2));
    return;
  }
  const loraImport = /^\/loras\/import\/([a-zA-Z0-9-]+)$/.exec(path53);
  if (loraImport && req.method === "GET") {
    const job = getLoraImport(loraImport[1]);
    res.setHeader("cache-control", "no-store");
    sendJson2(res, job ? 200 : 404, job ? { ok: true, job } : { ok: false, error: "\u5BFC\u5165\u4EFB\u52A1\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u5BFC\u5165\u94FE\u63A5" });
    return;
  }
  if (path53 === "/loras/import" && req.method === "POST") {
    try {
      const body = await readJson4(req);
      const url3 = typeof body?.url === "string" ? body.url.trim() : "";
      if (!url3) {
        sendJson2(res, 400, { ok: false, error: "\u7F3A url" });
        return;
      }
      const job = startLoraImport(url3);
      sendJson2(res, 202, { ok: true, job });
    } catch (error) {
      sendJson2(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }
  if (path53 === "/loras" && req.method === "GET") {
    await writeWebResponse(req, res, lorasGet());
    return;
  }
  if (path53 === "/loras" || path53.startsWith("/loras/")) {
    const response = await loraManage(await nodeToRequest(req), path53);
    if (response) {
      await writeWebResponse(req, res, response);
      return;
    }
  }
  if (await handleCloud(req, res, path53)) return;
  if (await handleComic(req, res, path53)) return;
  if (await handleScript(req, res, path53)) return;
  if (await handlePrompts(req, res, path53)) return;
  if (await handleDub(req, res, path53)) return;
  if (req.method === "POST" && path53 === "/window/open") {
    try {
      const body = await readJson4(req);
      windowTheme = sanitizeTheme(body.theme);
    } catch {
    }
    const result = openWindow(req);
    sendJson2(res, result.ok ? 200 : 500, result);
    return;
  }
  if (req.method === "GET" && path53 === "/window-heartbeat") {
    windowAliveUntil = Date.now() + 6e3;
    sendJson2(res, 200, { ok: true });
    return;
  }
  if (req.method === "GET" && path53 === "/window") {
    sendHtml(res, windowHtml());
    return;
  }
  if (req.method === "GET" && path53 === "/window.js") {
    sendWindowJs(res);
    return;
  }
  if (req.method === "GET" && path53 === "/window-version") {
    try {
      const stat = fs55.statSync(WINDOW_JS);
      sendJson2(res, 200, { version: String(stat.mtimeMs) });
    } catch {
      sendJson2(res, 404, { error: "window.js \u8FD8\u6CA1\u6784\u5EFA" });
    }
    return;
  }
  if (req.method === "GET" && path53 === "/doctor") {
    await writeWebResponse(req, res, Response.json(await runDoctor()));
    return;
  }
  if (path53 === "/config/civitai-token" && req.method === "GET") {
    sendJson2(res, 200, { configured: Boolean(getCivitaiToken()) });
    return;
  }
  if (path53 === "/config/civitai-token" && req.method === "PUT") {
    try {
      const body = await readJson4(req);
      saveCivitaiToken(body && typeof body === "object" && "token" in body ? body.token : void 0);
      sendJson2(res, 200, { ok: true, configured: Boolean(getCivitaiToken()) });
    } catch {
      sendJson2(res, 400, { ok: false, error: "Token \u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u683C\u5F0F\u6216\u672C\u5730\u6587\u4EF6\u5199\u5165\u6743\u9650" });
    }
    return;
  }
  if (req.method === "GET" && path53 === "/config") {
    const loaded2 = currentSettings();
    sendJson2(res, 200, {
      ok: true,
      file: loaded2.file,
      exists: loaded2.exists,
      settings: loaded2.settings,
      issues: loaded2.issues
    });
    return;
  }
  if (req.method === "PUT" && path53 === "/config") {
    try {
      const current3 = currentSettings();
      const { next, issues } = mergeSettings(current3.settings, await readJson4(req));
      if (issues.length) {
        sendJson2(res, 400, { ok: false, error: issues[0], issues });
        return;
      }
      const file2 = saveSettings(next, current3.file);
      reloadSettings();
      sendJson2(res, 200, { ok: true, file: file2, settings: getSettings(), issues: [] });
    } catch (error) {
      sendJson2(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }
  if (req.method === "GET" && (path53 === "/" || path53 === "/ping")) {
    sendJson2(res, 200, {
      ok: true,
      plugin: name,
      version: VERSION,
      node: process.version,
      pid: process.pid,
      root: localAiRoot(),
      now: (/* @__PURE__ */ new Date()).toISOString()
    });
    return;
  }
  if (req.method === "GET" && path53 === "/services") {
    sendJson2(res, 200, { ok: true, root: localAiRoot(), services: await serviceViews() });
    return;
  }
  const serviceWrite = /^\/services\/([^/]+)\/(start|stop|open)$/.exec(path53);
  if (req.method === "POST" && serviceWrite && SERVICE_ACTIONS2.has(serviceWrite[2])) {
    const result = await runServiceAction(serviceWrite[1], serviceWrite[2]);
    sendJson2(res, result.status, result.body);
    return;
  }
  if (req.method === "GET" && path53 === "/media") {
    const href = new URL(req.url ?? "/", "http://127.0.0.1").href;
    await writeWebResponse(req, res, jobMediaGet(new Request(href)));
    return;
  }
  if (req.method === "GET" && path53 === "/media/external") {
    const href = new URL(req.url ?? "/", "http://127.0.0.1").href;
    await writeWebResponse(req, res, externalMediaListGet(new Request(href)));
    return;
  }
  if (req.method === "GET" && path53 === "/media/external/file") {
    const href = new URL(req.url ?? "/", "http://127.0.0.1").href;
    await writeWebResponse(req, res, externalMediaFileGet(new Request(href)));
    return;
  }
  if (req.method === "GET" && path53 === "/voices") {
    await writeWebResponse(req, res, voicesGet());
    return;
  }
  const deleteJob = /^\/jobs\/([\w-]+)$/.exec(path53);
  if (req.method === "DELETE" && deleteJob) {
    try {
      sendJson2(res, deleteJobRecord(deleteJob[1]) ? 200 : 404, { ok: true });
    } catch (error) {
      sendJson2(res, 409, { ok: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }
  if (req.method === "GET" && path53 === "/jobs") {
    const limit = Math.min(Number.parseInt(url2.searchParams.get("limit") ?? "20", 10) || 20, 100);
    const alive = listJobs().filter((job) => fs55.existsSync(jobDir(job)));
    const jobs3 = alive.slice(0, limit);
    sendJson2(res, 200, { ok: true, total: alive.length, jobs: jobs3 });
    return;
  }
  if (req.method === "POST" && path53 === "/jobs") {
    const job = await createJob(await rawRequest(req));
    sendJson2(res, 200, { ok: true, job });
    return;
  }
  const jobCancel = /^\/jobs\/([\w-]+)\/cancel$/.exec(path53);
  if (req.method === "POST" && jobCancel) {
    const result = await cancelJobAction(jobCancel[1]);
    sendJson2(res, result.status, result.body);
    return;
  }
  const jobContinue = /^\/jobs\/([\w-]+)\/continue$/.exec(path53);
  if (req.method === "POST" && jobContinue) {
    let body = {};
    try {
      body = await readJson4(req);
    } catch {
      sendJson2(res, 400, { ok: false, error: "\u8BF7\u6C42\u4F53\u4E0D\u662F JSON" });
      return;
    }
    const record = body && typeof body === "object" && !Array.isArray(body) ? body : {};
    const result = await continueJobAction(jobContinue[1], {
      keep: Array.isArray(record.keep) ? record.keep.map(String) : [],
      restore: Array.isArray(record.restore) ? record.restore.map(String) : [],
      ref: typeof record.ref === "string" ? record.ref : null
    });
    sendJson2(res, result.status, result.body);
    return;
  }
  if (req.method === "GET" && path53 === "/bgm") {
    let project = "";
    try {
      project = new URL(String(req.url ?? "/bgm"), "http://127.0.0.1").searchParams.get("project") ?? "";
    } catch {
      project = "";
    }
    const projectDir = project ? joinPath(localAiRoot(), "projects", "comic", project) : null;
    sendJson2(res, 200, {
      ok: true,
      dirs: bgmDirs(projectDir),
      files: listBgmFiles(projectDir)
    });
    return;
  }
  if (req.method === "POST" && path53 === "/bgm/upload") {
    const project = url2.searchParams.get("project") ?? "";
    const rawName = url2.searchParams.get("name") ?? "";
    if (!project) {
      sendJson2(res, 400, { ok: false, error: "\u7F3A\u9879\u76EE\u540D" });
      return;
    }
    const name2 = joinPath(rawName).replace(/[\\/]/g, "");
    if (!name2 || name2.startsWith(".")) {
      sendJson2(res, 400, { ok: false, error: "\u6587\u4EF6\u540D\u4E0D\u5408\u6CD5" });
      return;
    }
    const ext = name2.slice(name2.lastIndexOf(".")).toLowerCase();
    if (![".mp3", ".wav", ".m4a", ".flac", ".ogg", ".aac"].includes(ext)) {
      sendJson2(res, 400, { ok: false, error: `\u4E0D\u652F\u6301\u7684\u683C\u5F0F ${ext || "(\u65E0\u6269\u5C55\u540D)"}` });
      return;
    }
    const projectDir = joinPath(localAiRoot(), "projects", "comic", project);
    if (!fs55.existsSync(projectDir)) {
      sendJson2(res, 404, { ok: false, error: "\u9879\u76EE\u4E0D\u5B58\u5728" });
      return;
    }
    const dir = joinPath(projectDir, "media", "bgm");
    fs55.mkdirSync(dir, { recursive: true });
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      total += chunk.length;
      if (total > 80 * 1024 * 1024) {
        sendJson2(res, 413, { ok: false, error: "\u6587\u4EF6\u8D85\u8FC7 80 MB" });
        return;
      }
      chunks.push(chunk);
    }
    if (!total) {
      sendJson2(res, 400, { ok: false, error: "\u6587\u4EF6\u662F\u7A7A\u7684" });
      return;
    }
    fs55.writeFileSync(joinPath(dir, name2), Buffer.concat(chunks));
    sendJson2(res, 200, { ok: true, name: name2, dir, files: listBgmFiles(projectDir) });
    return;
  }
  if (req.method === "POST" && path53 === "/bgm/reveal") {
    const project = url2.searchParams.get("project") ?? "";
    if (!project) {
      sendJson2(res, 400, { ok: false, error: "\u7F3A\u9879\u76EE\u540D" });
      return;
    }
    const dir = joinPath(localAiRoot(), "projects", "comic", project, "media", "bgm");
    fs55.mkdirSync(dir, { recursive: true });
    spawn7("explorer.exe", [dir], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    sendJson2(res, 200, { ok: true, dir });
    return;
  }
  const jobDetail = /^\/jobs\/([\w-]+)$/.exec(path53);
  if (req.method === "GET" && jobDetail) {
    const result = jobStatus(jobDetail[1]);
    sendJson2(res, result.status, result.body);
    return;
  }
  const jobOpen = /^\/jobs\/([\w-]+)\/open$/.exec(path53);
  if (req.method === "POST" && jobOpen) {
    const job = readJob(jobOpen[1]);
    if (!job) {
      sendJson2(res, 404, { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728" });
      return;
    }
    let body = {};
    try {
      body = await rawRequest(req);
    } catch {
      body = {};
    }
    const outDir = typeof job.output?.dir === "string" ? String(job.output.dir) : joinPath(jobDir(job), "output");
    const wanted = typeof body.name === "string" && body.name.trim() ? basename(String(body.name)) : "";
    const listed = Array.isArray(job.output?.files) ? job.output.files.filter((n) => typeof n === "string" && Boolean(n)) : [];
    const single = typeof job.output?.file === "string" ? String(job.output.file) : "";
    const name2 = wanted || single || listed[0] || "";
    if (!name2) {
      sendJson2(res, 400, { ok: false, error: "\u8FD9\u4E2A\u4F5C\u4E1A\u6CA1\u6709\u53EF\u6253\u5F00\u7684\u4EA7\u7269" });
      return;
    }
    const file2 = resolve2(outDir, name2);
    const root = resolve2(localAiRoot());
    if (file2 !== root && !file2.startsWith(root + sep2)) {
      sendJson2(res, 400, { ok: false, error: "\u8DEF\u5F84\u8D8A\u754C" });
      return;
    }
    if (!fs55.existsSync(file2) || !fs55.statSync(file2).isFile()) {
      sendJson2(res, 404, { ok: false, error: "\u6587\u4EF6\u4E0D\u5B58\u5728" });
      return;
    }
    spawn7("explorer.exe", [file2], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    sendJson2(res, 200, { ok: true, file: file2 });
    return;
  }
  const jobReveal = /^\/jobs\/([\w-]+)\/reveal$/.exec(path53);
  if (req.method === "POST" && jobReveal) {
    const job = readJob(jobReveal[1]);
    if (!job) {
      sendJson2(res, 404, { ok: false, error: "\u4F5C\u4E1A\u4E0D\u5B58\u5728" });
      return;
    }
    const candidates = [
      typeof job.output?.dir === "string" ? String(job.output.dir) : "",
      joinPath(jobDir(job), "output"),
      joinPath(jobWorkDir(job.id), "output")
    ].filter(Boolean);
    const target = findOutputDirectory(candidates, localAiRoot());
    if (!target) {
      sendJson2(res, 404, { ok: false, error: "\u627E\u4E0D\u5230\u4F5C\u4E1A\u76EE\u5F55\u53CA\u6839\u76EE\u5F55\u5185\u7684\u4E0A\u7EA7\u76EE\u5F55\u3002\u8BF7\u68C0\u67E5\u8BBE\u7F6E\u4E2D\u7684 Local_AI \u6839\u76EE\u5F55\u3001\u6062\u590D\u76EE\u5F55\u6216\u91CD\u65B0\u751F\u6210\u4EA7\u7269\u3002" });
      return;
    }
    spawn7("cmd.exe", ["/c", "start", "", target], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    sendJson2(res, 200, { ok: true, dir: target });
    return;
  }
  if (req.method === "POST" && path53 === "/restart") {
    const launcher = joinPath(localAiRoot(), "scripts", "launch-restart.ps1");
    if (!fs55.existsSync(launcher)) {
      sendJson2(res, 404, { ok: false, error: `\u627E\u4E0D\u5230 ${launcher}` });
      return;
    }
    const shell = fs55.existsSync(PWSH_FALLBACK) ? PWSH_FALLBACK : "pwsh";
    spawn7(shell, ["-NoProfile", "-File", launcher], {
      detached: true,
      stdio: "ignore",
      windowsHide: true
    }).unref();
    sendJson2(res, 200, { ok: true, message: "\u91CD\u542F\u4EFB\u52A1\u5DF2\u6295\u9012\uFF0C\u5927\u7EA6 10 \u79D2\u540E\u7A97\u53E3\u4F1A\u5173\u6389\u518D\u6253\u5F00" });
    return;
  }
  sendJson2(res, 404, { ok: false, error: "not found", path: path53 });
}
async function handler(req, res) {
  res.on("error", () => {
  });
  if (!isLoopback(req)) {
    sendJson2(res, 403, { ok: false, error: "loopback only" });
    return;
  }
  try {
    await route(req, res);
  } catch (error) {
    const failure = failureOf(error);
    sendJson2(res, failure.status, failure.body);
  }
}
async function startupReconcile() {
  try {
    recoverInterruptedJobs();
    await reapOwned();
  } catch (error) {
    console.error("[local-ai-workstation] \u542F\u52A8\u5BF9\u8D26\u5931\u8D25", error);
  }
}
async function releaseManaged() {
  try {
    await dispose();
    await reapOwned();
  } catch (error) {
    console.error("[local-ai-workstation] \u91CA\u653E\u6258\u7BA1\u8FDB\u7A0B\u5931\u8D25", error);
  }
}
function apply(ctx, config) {
  configureCore({
    root: config.root || void 0,
    workstation: config.workstation || void 0
  });
  if (config.manageProcesses !== false) void startupReconcile();
  ctx.effect(
    () => ctx.webServer.register({ kind: "prefix", path: PREFIX, handler }),
    "local-ai-workstation: /dsh-local/ws"
  );
  ctx.effect(() => () => releaseManaged(), "local-ai-workstation: release owned");
  ctx.tools.register(wsServiceTool());
  ctx.tools.register(wsJobTool());
  ctx.tools.register(wsComicTool());
  ctx.tools.register(wsScriptTool());
  ctx.tools.register(wsDubTool());
}
export {
  Config,
  apply,
  inject,
  name
};
