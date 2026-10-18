/**
 * 调用 tools/psd2live 里的便携版。
 *
 * 发布包自带 Java，不把 GPL 源码编进工作站。命令行以 v3.4.5 的
 * `--input / --output` 为准；能否另导出待机视频，要看 `--help` 里有没有目标格式。
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { LIVE2D_PATHS } from "./paths.ts";

export interface Psd2LiveBin {
  command: string;
  prefixArgs: string[];
  cwd: string;
}

const EXE_NAMES = new Set(["psd2live.exe", "psd2live.bat", "psd2live.cmd"]);

export function findPsd2Live(root = LIVE2D_PATHS.tool): Psd2LiveBin | null {
  if (!fs.existsSync(root)) return null;
  const found: string[] = [];
  walk(root, 0, found);
  found.sort((a, b) => score(b) - score(a) || a.length - b.length);
  const hit = found[0];
  if (!hit) return null;
  const lower = path.basename(hit).toLowerCase();
  if (lower.endsWith(".bat") || lower.endsWith(".cmd")) {
    return { command: hit, prefixArgs: [], cwd: path.dirname(hit) };
  }
  return { command: hit, prefixArgs: [], cwd: path.dirname(hit) };
}

function score(file: string): number {
  const base = path.basename(file).toLowerCase();
  if (base === "psd2live.exe") return 3;
  if (base === "psd2live.bat" || base === "psd2live.cmd") return 2;
  return 1;
}

function walk(dir: string, depth: number, found: string[]): void {
  if (depth > 4) return;
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, depth + 1, found);
    else if (EXE_NAMES.has(entry.name.toLowerCase())) found.push(full);
  }
}

export function modelExportArgs(psd: string, outDir: string): string[] {
  return ["--input", psd, "--output", outDir, "--lang", "zh"];
}

/**
 * v3.4.5 的帮助文本里如果出现独立的 export 子命令和 --target，
 * 就用它把待机动作收成 mp4。没有这段，就不额外猜参数。
 */
export function previewArgs(help: string, outDir: string): string[] | null {
  if (!/\bexport\b/.test(help) || !help.includes("--target")) return null;
  const model = fs.readdirSync(outDir).find((name) => name.endsWith(".model3.json"));
  if (!model) return null;
  const dest = path.join(outDir, "idle.mp4");
  return ["export", path.join(outDir, model), "--target", "mp4", "--output", dest];
}

export function runPsd2Live(
  bin: Psd2LiveBin,
  args: string[],
  signal?: AbortSignal,
  onLine?: (line: string) => void,
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin.command, [...bin.prefixArgs, ...args], {
      cwd: bin.cwd,
      windowsHide: true,
      env: { ...process.env, PYTHONUTF8: "1" },
    });
    let stdout = "";
    let stderr = "";
    let buffer = "";
    const onAbort = () => {
      child.kill();
      reject(new Error("已取消"));
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
    const take = (chunk: string, into: "out" | "err") => {
      if (into === "out") stdout += chunk;
      else stderr += chunk;
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const text = line.trim();
        if (text) onLine?.(text.slice(0, 400));
      }
    };
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => take(String(chunk), "out"));
    child.stderr.on("data", (chunk) => take(String(chunk), "err"));
    child.on("error", (err) => {
      signal?.removeEventListener("abort", onAbort);
      reject(err);
    });
    child.on("close", (code) => {
      signal?.removeEventListener("abort", onAbort);
      if (signal?.aborted) return;
      if (code === 0) resolve({ stdout, stderr });
      else {
        const tail = (stderr || stdout).trim().slice(-1500);
        reject(new Error(tail || `PSD2Live 退出 ${code}`));
      }
    });
  });
}

export async function psd2LiveHelp(bin: Psd2LiveBin): Promise<string> {
  try {
    const result = await runPsd2Live(bin, ["--help"]);
    return `${result.stdout}\n${result.stderr}`;
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

const PREVIEW_EXT = [".mp4", ".webm", ".gif"];

function listFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile()) files.push(entry.name);
    else if (entry.isDirectory()) {
      const nested = path.join(dir, entry.name);
      for (const child of fs.readdirSync(nested)) {
        if (fs.statSync(path.join(nested, child)).isFile()) files.push(`${entry.name}/${child}`);
      }
    }
  }
  return files.sort();
}

export function describeOutput(dir: string): { files: string[]; preview: string | null; note: string } {
  if (!fs.existsSync(dir)) return { files: [], preview: null, note: "没有输出目录" };
  const files = listFiles(dir);
  const previewName = files.find((name) => PREVIEW_EXT.some((ext) => name.toLowerCase().endsWith(ext))) ?? null;
  const hasModel = files.some((name) => name.endsWith(".moc3"));
  const hasRuntime = files.some((name) => name.endsWith(".model3.json"));
  const hasProject = files.some((name) => name.endsWith(".cmo3"));
  if (!hasModel || !hasRuntime || !hasProject) {
    throw new Error(
      `PSD2Live 没有交出完整模型包。目录里有：${files.join(", ") || "（空）"}`,
    );
  }
  const note = previewName
    ? "待机循环已导出，可以直接播放。"
    : "模型包已导出。这一版命令行没有交出待机视频，播放要打开 PSD2Live。";
  return {
    files: files.map((name) => `output/${name}`),
    preview: previewName ? `output/${previewName}` : null,
    note,
  };
}
