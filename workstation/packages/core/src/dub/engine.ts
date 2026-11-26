/**
 * GPT-SoVITS api_v2 的进程。
 *
 * 只听 127.0.0.1:9880。开声前先让出工作站自己拉起的其他 GPU 服务。
 * 9874 的 Gradio 页面不在这里开。队列里没有试听/导出时，退出这个 API。
 */

import fs from "node:fs";
import path from "node:path";
import { PATHS } from "../paths.ts";
import { baseEnv, killPid, listeningPid, portOpen, spawnService, waitForPort } from "../proc.ts";
import { ensureExclusive, ffmpegExe, ownsGpuLease, withGpuLease } from "../services.ts";
import { loadInferRef, loadSpeakers } from "./disk.ts";
import type { Speaker } from "./types.ts";
import { configuredDubPort } from '../settings.ts';

/**
 * 有声漫画用的 GPT-SoVITS api_v2 端口（2026-11-20 迁移解耦）。
 *
 * 默认 9880；可用 `config.json` 的 `dub.apiPort` 或环境变量 `DUB_API_PORT` 覆盖
 * （端口被别的进程占了、或者同一台机器要跑两份时用得上）。
 * 保留同名常量是为了不影响老调用点：`DUB_API_PORT` 仍表示默认值。
 */
export const DUB_API_PORT = 9880;

/** 当前生效的端口（配置/环境变量优先）。 */
export function dubApiPort(): number {
  return configuredDubPort();
}

interface ApiProc {
  pid: number;
}

function apiSlot(): { current: ApiProc | null } {
  const g = globalThis as unknown as { __dubApi?: { current: ApiProc | null } };
  if (!g.__dubApi) g.__dubApi = { current: null };
  return g.__dubApi;
}

function apiEnv(): NodeJS.ProcessEnv {
  const env = baseEnv();
  const conda = PATHS.gptsovitsPython ? path.dirname(PATHS.gptsovitsPython) : "";
  const head = PATHS.gptsovits;
  const parts = [head, path.dirname(ffmpegExe()), conda];
  if (conda) parts.push(path.join(conda, "Library", "bin"), path.join(conda, "Scripts"));
  env.PATH = [...parts, env.PATH].filter(Boolean).join(path.delimiter);
  env.is_half = "True";
  /*
   * 2026-11-26：api_v2 启动时 torchmetrics 会往 TEMP 里建目录，系统 TEMP 不可写就
   * `FileNotFoundError: No usable temporary directory found`，配音一句都合成不出来。
   * 这里固定用一个我们自己的目录（work/tts-tmp），不依赖继承环境。
   */
  const ttsTemp = path.join(PATHS.logsDir, "..", "tts-tmp");
  try {
    fs.mkdirSync(ttsTemp, { recursive: true });
    fs.accessSync(ttsTemp, fs.constants.W_OK);
    env.TMP = env.TEMP = env.TMPDIR = ttsTemp;
  } catch {
    // 建不出来就保持原样，让被测服务自己报错（至少有日志）
  }
  return env;
}

export async function ensureDubApi(): Promise<void> {
  if (!ownsGpuLease()) throw new Error('启动配音 API 需要先取得 GPU lease');
  await ensureExclusive();
  const slot = apiSlot();
  if (await portOpen(dubApiPort())) {
    const pid = await listeningPid(dubApiPort());
    if (slot.current && pid === slot.current.pid) return;
    throw new Error(`${dubApiPort()} 已有别的进程在听。请先停掉它，有声漫画要用这个端口跑 api_v2。`);
  }
  if (!fs.existsSync(PATHS.gptsovitsPython)) {
    throw new Error(`找不到 GPTSoVits 环境: ${PATHS.gptsovitsPython}`);
  }
  const logFile = path.join(PATHS.logsDir, "dub-api.log");
  const child = spawnService(
    PATHS.gptsovitsPython,
    ["api_v2.py", "-a", "127.0.0.1", "-p", String(dubApiPort()), "-c", "GPT_SoVITS/configs/tts_infer.yaml"],
    { cwd: PATHS.gptsovits, env: apiEnv(), logFile },
  );
  const pid = child.pid ?? 0;
  slot.current = { pid };
  try {
    await waitForPort(dubApiPort(), "GPT-SoVITS API", 180000);
  } catch (err) {
    if (pid) await killPid(pid);
    slot.current = null;
    throw err;
  }
}

export async function releaseDubApi(): Promise<void> {
  const slot = apiSlot();
  const pid = slot.current?.pid || (await listeningPid(dubApiPort())) || 0;
  if (slot.current && pid) await killPid(pid);
  slot.current = null;
  loaded = null;
  const start = Date.now();
  while (Date.now() - start < 15000) {
    if (!(await portOpen(dubApiPort()))) return;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
}

let loaded: { gpt: string; sovits: string } | null = null;

async function switchWeights(speaker: Speaker) {
  if (loaded && loaded.gpt === speaker.gpt && loaded.sovits === speaker.sovits) return;
  const gpt = await fetch(`http://127.0.0.1:${dubApiPort()}/set_gpt_weights?weights_path=${encodeURIComponent(speaker.gpt)}`);
  if (!gpt.ok) throw new Error(`切换 GPT 权重失败：${await gpt.text()}`);
  const sovits = await fetch(
    `http://127.0.0.1:${dubApiPort()}/set_sovits_weights?weights_path=${encodeURIComponent(speaker.sovits)}`,
  );
  if (!sovits.ok) throw new Error(`切换 SoVITS 权重失败：${await sovits.text()}`);
  loaded = { gpt: speaker.gpt, sovits: speaker.sovits };
}

export async function synthesizeLine(
  speakerId: string,
  text: string,
  dest: string,
  textLang: "zh" | "ja" = "zh",
  refOverride?: { refAudioPath: string; promptText: string; promptLang: string } | null,
): Promise<void> {
  if (!ownsGpuLease()) {
    // Direct callers also hold the lease until the API has released its GPU memory.
    return withGpuLease({ owner: 'dub', task: dest, phase: 'synthesize' }, async () => {
      try { await synthesizeLine(speakerId, text, dest, textLang, refOverride); }
      finally { await releaseDubApi(); }
    });
  }
  const speaker = loadSpeakers()[speakerId];
  if (!speaker) throw new Error(`角色库里没有 ${speakerId}`);
  const own =
    speaker.refAudioPath && speaker.promptText && speaker.promptLang
      ? { refAudioPath: speaker.refAudioPath, promptText: speaker.promptText, promptLang: speaker.promptLang }
      : null;
  const fallback = own || refOverride ? null : loadInferRef();
  const ref = refOverride ?? own ?? fallback?.ref ?? null;
  if (!ref) throw new Error((fallback?.missing ?? ["没有参考音"]).join("\n"));
  if (!fs.existsSync(ref.refAudioPath)) throw new Error(`参考音文件不存在：${ref.refAudioPath}`);
  await ensureDubApi();
  await switchWeights(speaker);
  const response = await fetch(`http://127.0.0.1:${dubApiPort()}/tts`, {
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
      seed: -1,
    }),
  });
  const buf = Buffer.from(await response.arrayBuffer());
  if (!response.ok || response.headers.get("content-type")?.includes("json")) {
    throw new Error(`合成失败：${buf.toString("utf8").slice(0, 500)}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.part`;
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, dest);
}

export function resetLoadedWeights() {
  loaded = null;
}
