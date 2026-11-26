/**
 * 环境自检。给设置页 / CLI 共用；不修改任何文件。
 */

import fs from "node:fs";
import path from "node:path";
import { configuredServices, currentSettings } from "./config.ts";
import { PATHS } from "./paths.ts";
import { catalogView } from "./models/catalog.ts";
import { portOpen, resolveUserPython } from "./proc.ts";
import { ffmpegPath } from "./env.ts";

export interface DoctorCheck {
  id: string;
  label: string;
  level: "ok" | "warn" | "error";
  detail: string;
  fix?: string;
}

export interface DoctorReport {
  generatedAt: string;
  summary: { ok: number; warn: number; error: number };
  checks: DoctorCheck[];
}

function checkFile(id: string, label: string, file: string, fix: string): DoctorCheck {
  if (!file) return { id, label, level: "warn", detail: "未配置", fix };
  if (!fs.existsSync(file)) return { id, label, level: "error", detail: `不存在：${file}`, fix };
  return { id, label, level: "ok", detail: file };
}

export async function runDoctor(): Promise<DoctorReport> {
  const loaded = currentSettings();
  const settings = loaded.settings;
  const checks: DoctorCheck[] = [];

  checks.push({
    id: "node",
    label: "Node",
    level: Number(process.versions.node.split(".")[0]) >= 22 ? "ok" : "warn",
    detail: `${process.version} · ${process.platform} · ${process.arch}`,
    fix: "预览版要求 Node ^22.19 或 >=24",
  });

  checks.push({
    id: "config",
    label: "配置文件",
    level: loaded.exists ? "ok" : "warn",
    detail: loaded.exists ? loaded.file : `不存在，使用默认值：${loaded.file}`,
    fix: "复制 config.example.json 为 config.json",
  });

  checks.push({
    id: "root",
    label: "根目录",
    level: fs.existsSync(settings.root) ? "ok" : "error",
    detail: settings.root,
    fix: "在设置页改正 root，或创建该目录",
  });

  for (const [key, dir] of [
    ["models", path.join(settings.root, "models")],
    ["tools", path.join(settings.root, "tools")],
    ["projects", path.join(settings.root, "projects")],
  ] as const) {
    checks.push({
      id: `dir-${key}`,
      label: `${key} 目录`,
      level: fs.existsSync(dir) ? "ok" : "warn",
      detail: dir,
      fix: key === "projects" ? "首次生成时会自动创建" : "检查 root 是否指向 Local_AI",
    });
  }

  const ffmpeg = ffmpegPath(settings.root);
  const ffmpegBundled = path.join(settings.root, "tools", "ffmpeg", "bin", "ffmpeg.exe");
  checks.push({
    id: "ffmpeg",
    label: "ffmpeg",
    level: fs.existsSync(ffmpegBundled) ? "ok" : "warn",
    detail: fs.existsSync(ffmpegBundled) ? ffmpegBundled : `${ffmpeg}（走 PATH）`,
    fix: "把 ffmpeg.exe / ffprobe.exe 放到 tools/ffmpeg/bin 即可内聚，否则依赖 PATH",
  });

  const pythons: Array<[string, string]> = [
    ["ComfyUI", PATHS.comfyPython || await resolveUserPython()],
    ["IndexTTS", PATHS.indexPython],
    ["RVC", PATHS.rvcPython],
    ["GPT-SoVITS", PATHS.gptsovitsPython],
  ];
  for (const [label, file] of pythons) {
    checks.push({
      id: `python-${label}`,
      label: `${label} Python`,
      level: !file ? "warn" : fs.existsSync(file) ? "ok" : "error",
      detail: file || "自动探测未找到",
      fix: "装好对应环境（或设 COMFY_PYTHON / RVC_PYTHON / GPTSOVITS_PYTHON 环境变量）",
    });
  }

  const catalog = catalogView();
  const installed = catalog.filter((item) => item.status === "installed").length;
  const missingRequired = catalog.filter((item) => item.required && item.status !== "installed");
  checks.push({
    id: "catalog",
    label: "权重目录",
    level: !catalog.length ? "warn" : missingRequired.length ? "error" : "ok",
    detail: catalog.length
      ? `${installed}/${catalog.length} 已安装${missingRequired.length ? `；缺 ${missingRequired.map((item) => item.label).join("、")}` : ""}`
      : "没有 scripts/comic/catalog.json",
    fix: "打开「模型」页下载，或按 catalog 的 source 手动放置",
  });

  if (loaded.issues.length) {
    for (const issue of loaded.issues) {
      checks.push({
        id: `config-${issue.field}`,
        label: `配置：${issue.field}`,
        level: issue.level,
        detail: issue.message,
        fix: "在设置页修正后保存",
      });
    }
  }

  const services = configuredServices();
  for (const [id, item] of Object.entries(services)) {
    const listening = item.enabled ? await portOpen(item.port) : false;
    checks.push({
      id: `port-${id}`,
      label: `端口 ${id}`,
      level: item.enabled ? "ok" : "warn",
      detail: `${item.port} · ${item.enabled ? (listening ? "正在监听" : "空闲") : "已禁用"}`,
      fix: item.enabled ? undefined : "需要时在设置页启用",
    });
  }

  const summary = checks.reduce(
    (acc, item) => {
      acc[item.level]++;
      return acc;
    },
    { ok: 0, warn: 0, error: 0 },
  );
  return { generatedAt: new Date().toISOString(), summary, checks };
}
