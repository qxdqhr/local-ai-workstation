/**
 * 补帧：把成片从源帧率插值到目标帧率。
 *
 * 用 ffmpeg 的 minterpolate，不依赖神经网络模型：
 *  - blend：两帧混合，快，运动处有重影
 *  - mci：运动补偿插值，慢，明显更顺
 *
 * 音频轨原样复制，不重编。
 */

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

import { ffmpegExe } from "../services.ts";

export type AnimateInterpMode = "none" | "blend" | "mci";

export interface AnimateInterpConfig {
  mode: AnimateInterpMode;
  /** 目标帧率 */
  fps: number;
}

export const DEFAULT_INTERP: AnimateInterpConfig = { mode: "none", fps: 60 };

function run(command: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(err);
      else reject(new Error(`${path.basename(command)} 退出码 ${code ?? "未知"}\n${err.slice(-2000)}`));
    });
  });
}

function filterOf(mode: AnimateInterpMode, fps: number): string {
  if (mode === "blend") return `minterpolate=fps=${fps}:mi_mode=blend`;
  return `minterpolate=fps=${fps}:mi_mode=mci:mc_mode=aobmc:vsbmc=1`;
}

export interface InterpResult {
  ok: boolean;
  path: string;
  message: string;
}

/**
 * 把 `src` 插值到目标帧率写进 `dest`。
 * 失败时不抛错，返回 ok:false，由调用方决定继续用原片。
 */
export async function interpVideo(
  src: string,
  dest: string,
  mode: AnimateInterpMode,
  fps: number,
  log: (msg: string) => void,
): Promise<InterpResult> {
  if (mode === "none") {
    if (path.resolve(src) !== path.resolve(dest)) fs.copyFileSync(src, dest);
    return { ok: true, path: dest, message: "未启用补帧" };
  }
  const target = Math.max(24, Math.round(fps));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = path.join(path.dirname(dest), `interp-${Date.now()}.mp4`);
  log(`补帧 ${mode} → 目标 ${target}fps，这一步比较慢，先等着`);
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
      tmp,
    ]);
    if (!fs.existsSync(tmp) || fs.statSync(tmp).size === 0) throw new Error("补帧产物是空的");
    fs.renameSync(tmp, dest);
    return { ok: true, path: dest, message: `已补到 ${target}fps` };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    log(`补帧失败，保留未补帧的版本：${message}`);
    try {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    } catch {
      /* 忽略清理失败 */
    }
    if (path.resolve(src) !== path.resolve(dest)) fs.copyFileSync(src, dest);
    return { ok: false, path: dest, message };
  }
}
