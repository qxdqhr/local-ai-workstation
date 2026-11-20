import fs from "fs";
import path from "path";
import { PATHS } from "./paths.ts";
import type { Lang } from "./types.ts";

export interface BuildConfig {
  f0Lo: number | null;
  f0Hi: number | null;
  lang: Lang;
}

const NAME_RE = /^[\p{L}\p{N}_-]+$/u;

export function assertCharacterName(name: string) {
  if (!NAME_RE.test(name) || name.startsWith("_") || name.includes("..")) {
    throw new Error("角色名只能包含字母、数字、下划线和短横线");
  }
}

export function voiceDir(name: string) {
  assertCharacterName(name);
  return path.join(PATHS.voices, name);
}

export function parseBuild(text: string): BuildConfig {
  const map: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (match) map[match[1]] = match[2].trim();
  }
  const num = (key: string) => {
    if (map[key] == null || map[key] === "") return null;
    const value = Number(map[key]);
    return Number.isFinite(value) ? value : null;
  };
  return {
    f0Lo: num("f0_lo"),
    f0Hi: num("f0_hi"),
    lang: map.lang === "JA" ? "JA" : "ZH",
  };
}

export function formatBuild(config: BuildConfig) {
  return `f0_lo=${config.f0Lo ?? ""}\nf0_hi=${config.f0Hi ?? ""}\nlang=${config.lang}\n`;
}

export function readBuild(name: string): BuildConfig {
  const file = path.join(voiceDir(name), "build.txt");
  if (!fs.existsSync(file)) return { f0Lo: null, f0Hi: null, lang: "ZH" };
  return parseBuild(fs.readFileSync(file, "utf8"));
}

export function writeBuild(name: string, config: BuildConfig) {
  const dir = voiceDir(name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "build.txt"), formatBuild(config), "utf8");
}

export function readPersona(name: string) {
  const file = path.join(voiceDir(name), "persona.txt");
  if (!fs.existsSync(file)) return "";
  return fs.readFileSync(file, "utf8");
}

export function writePersona(name: string, text: string) {
  const dir = voiceDir(name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "persona.txt"), text, "utf8");
}

export function listVoices() {
  if (!fs.existsSync(PATHS.voices)) return [];
  return fs
    .readdirSync(PATHS.voices, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_") && !entry.name.startsWith("."))
    .map((entry) => {
      const dir = path.join(PATHS.voices, entry.name);
      const build = readBuild(entry.name);
      const ref = path.join(dir, "ref.wav");
      const raw = path.join(dir, "train_raw");
      const rawCount = fs.existsSync(raw)
        ? fs.readdirSync(raw).filter((name) => name.toLowerCase().endsWith(".wav")).length
        : 0;
      const weight = path.join(PATHS.rvcWeights, `${entry.name}.pth`);
      return {
        name: entry.name,
        lang: build.lang,
        f0Lo: build.f0Lo,
        f0Hi: build.f0Hi,
        hasRef: fs.existsSync(ref),
        rawCount,
        hasModel: fs.existsSync(weight),
        persona: readPersona(entry.name),
      };
    });
}

export function ensureCharacterDefaults() {
  const saki = path.join(PATHS.voices, "saki");
  if (!fs.existsSync(saki)) return;
  const build = path.join(saki, "build.txt");
  if (!fs.existsSync(build)) {
    writeBuild("saki", { f0Lo: 165, f0Hi: 420, lang: "ZH" });
  }
  const persona = path.join(saki, "persona.txt");
  if (!fs.existsSync(persona)) fs.writeFileSync(persona, "", "utf8");
}

export function ensureCharacterDir(name: string, build: BuildConfig) {
  const dir = voiceDir(name);
  fs.mkdirSync(path.join(dir, "train_raw"), { recursive: true });
  const persona = path.join(dir, "persona.txt");
  if (!fs.existsSync(persona)) fs.writeFileSync(persona, "", "utf8");
  const existing = fs.existsSync(path.join(dir, "build.txt")) ? readBuild(name) : { f0Lo: null, f0Hi: null, lang: "ZH" as Lang };
  writeBuild(name, {
    f0Lo: build.f0Lo,
    f0Hi: build.f0Hi,
    lang: existing.lang,
  });
  return dir;
}

export function trainRawSeconds(name: string) {
  const dir = path.join(voiceDir(name), "train_raw");
  if (!fs.existsSync(dir)) return { count: 0, bytes: 0 };
  const files = fs.readdirSync(dir).filter((file) => file.toLowerCase().endsWith(".wav"));
  const bytes = files.reduce((sum, file) => sum + fs.statSync(path.join(dir, file)).size, 0);
  return { count: files.length, bytes };
}
