import fs from "node:fs";
import path from "node:path";
import type { Live2dPreset } from "./types.ts";
import { LIVE2D_PATHS } from "./paths.ts";

let cache: Live2dPreset[] | null = null;

export function loadPresets(): Live2dPreset[] {
  if (cache) return cache;
  const files = fs.readdirSync(LIVE2D_PATHS.presets).filter((name) => name.endsWith(".json")).sort();
  cache = files.map((name) => {
    const raw = JSON.parse(fs.readFileSync(path.join(LIVE2D_PATHS.presets, name), "utf8")) as Live2dPreset;
    if (!raw.id || !Array.isArray(raw.layers)) throw new Error(`预设不完整: ${name}`);
    return raw;
  });
  return cache;
}

export function getPreset(id: string): Live2dPreset {
  const found = loadPresets().find((preset) => preset.id === id);
  if (!found) throw new Error(`没有预设 ${id}`);
  return found;
}

export function requireAvailablePreset(id: string): Live2dPreset {
  const preset = getPreset(id);
  if (!preset.available) throw new Error(`${preset.label}是下一期的预设，这一期还不能用`);
  return preset;
}
