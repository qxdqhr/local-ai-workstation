/**
 * 从全局 media/bgm 选曲：按文件名情绪标签 + 剧本主题词，避开最近 5 部。
 */

import fs from "node:fs";
import path from "node:path";
import { localAiRoot } from "../config.ts";
import { workstationRoot } from "../config.ts";

const AUDIO_EXT = [".mp3", ".wav", ".m4a", ".flac", ".ogg", ".aac"];

/** 文件名关键词 → 情绪标签 */
export const BGM_MOOD_TAGS: Record<string, readonly string[]> = {
  comical: ["comical", "happy"],
  happy: ["comical", "happy"],
  emotional: ["emotional", "pretty"],
  pretty: ["emotional", "pretty"],
  daily: ["daily", "evening"],
  evening: ["daily", "evening"],
  end: ["end"],
  panic: ["panic"],
};

/** 剧本主题词 → 优先情绪标签 */
export const THEME_MOOD_HINTS: Record<string, string> = {
  搞笑: "comical",
  笑: "comical",
  荒诞: "comical",
  日常: "daily",
  生活: "daily",
  情感: "emotional",
  感动: "emotional",
  悲: "emotional",
  难过: "emotional",
  紧张: "panic",
  慌: "panic",
  收尾: "end",
  终: "end",
};

export function globalBgmDir(): string {
  return path.join(localAiRoot(), "media", "bgm");
}

export function bgmRecentFile(): string {
  return path.join(workstationRoot(), "data", "schedule", "bgm-recent.json");
}

interface BgmRecentFile {
  recent: string[];
}

function loadRecent(): string[] {
  const file = bgmRecentFile();
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as BgmRecentFile;
    return Array.isArray(parsed.recent) ? parsed.recent.filter((n) => typeof n === "string") : [];
  } catch {
    return [];
  }
}

function saveRecent(names: string[]): void {
  const file = bgmRecentFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify({ recent: names.slice(0, 5) }, null, 2)}\n`, "utf8");
}

export function listGlobalBgmFiles(): string[] {
  const dir = globalBgmDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => AUDIO_EXT.includes(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, "zh"));
}

/** 从文件名提取情绪标签（小写关键词命中）。 */
export function bgmMoodFromFileName(fileName: string): string[] {
  const lower = fileName.toLowerCase();
  const moods = new Set<string>();
  for (const [keyword, tags] of Object.entries(BGM_MOOD_TAGS)) {
    if (lower.includes(keyword)) tags.forEach((t) => moods.add(t));
  }
  return moods.size ? [...moods] : ["daily"];
}

/** 从剧本文本猜优先情绪。 */
export function moodFromTheme(theme: string, title?: string): string {
  const text = `${theme} ${title ?? ""}`;
  for (const [hint, mood] of Object.entries(THEME_MOOD_HINTS)) {
    if (text.includes(hint)) return mood;
  }
  return "daily";
}

/**
 * 按情绪选曲（basename）；无可用曲目时返回 null。
 * @param themeHint 剧本 theme/title 拼接，用于情绪匹配
 */
export function pickGlobalBgm(themeHint?: string): string | null {
  const all = listGlobalBgmFiles();
  if (!all.length) return null;
  const recent = new Set(loadRecent());
  const pool = all.filter((name) => !recent.has(name));
  const pickFrom = pool.length ? pool : all;

  const targetMood = themeHint ? moodFromTheme(themeHint) : "daily";
  const scored = pickFrom.map((name) => {
    const moods = bgmMoodFromFileName(name);
    const hit = moods.includes(targetMood) ? 2 : moods.some((m) => BGM_MOOD_TAGS[targetMood]?.includes(m)) ? 1 : 0;
    return { name, hit };
  });
  scored.sort((a, b) => b.hit - a.hit || a.name.localeCompare(b.name, "zh"));
  const topHit = scored[0]?.hit ?? 0;
  const candidates = topHit > 0 ? scored.filter((s) => s.hit === topHit) : scored;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)]!.name;

  const nextRecent = [chosen, ...loadRecent().filter((n) => n !== chosen)].slice(0, 5);
  saveRecent(nextRecent);
  return chosen;
}

/** 把选中的曲目拷进项目 media/bgm，供 animate 的 resolveBgmFile 解析。 */
export function stageBgmForProject(projectDir: string, fileName: string): boolean {
  const src = path.join(globalBgmDir(), fileName);
  if (!fs.existsSync(src)) return false;
  const destDir = path.join(projectDir, "media", "bgm");
  fs.mkdirSync(destDir, { recursive: true });
  const dest = path.join(destDir, fileName);
  if (!fs.existsSync(dest)) fs.copyFileSync(src, dest);
  return true;
}