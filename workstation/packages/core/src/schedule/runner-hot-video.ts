import fs from 'node:fs';
import path from 'node:path';
import { createHotComic } from '../comic/hot-auto.ts';
import { bindHotComicSpeakers } from '../comic/hot-dub.ts';
import { getJob, runningJob, startJob, type ComicJob } from '../comic/jobs.ts';
import { loadSpec } from '../comic/spec.ts';
import { resolveView } from '../comic/views.ts';
import { spawnLoraPullSegment } from './runner-lora.ts';
import { resolveComicResearchPython } from './runner-research.ts';
import { localAiRoot, workstationRoot } from '../config.ts';
import { startAnimateJob } from '../create-job.ts';
import { getDubJob, startExport } from '../dub/jobs.ts';
import { tryAcquireHotPipeline, releaseHotPipeline } from './hot-pipeline.ts';
import { pickGlobalBgm, stageBgmForProject } from './hot-bgm.ts';
import { planShots } from '../comic/director.ts';
import type { HotTopic } from '../comic/hot-auto.ts';
import { shotsToOverrides, type ShotPlan } from '../comic/shot-plan.ts';
import { findExpression, pickExpressionPanels } from '../comic/expression.ts';
import { lipsyncStatus } from '../comic/lipsync.ts';
import { composeHotVideo, HOT_CANVAS } from './hot-compose.ts';
import { loadScript } from '../script/disk.ts';
import type { ComicScript } from '../script/logic.ts';
import { formatHotComicLogName, waitForComicJob } from './runner-hot-comic.ts';
import type { HotProductionPlan, HotVideoPlan } from './types.ts';
import { readJob } from '../store.ts';
import type { Job } from '../types.ts';

const GENERATE_TIMEOUT_MS = 45 * 60 * 1000;
const COMPOSE_TIMEOUT_MS = 15 * 60 * 1000;
const DUB_TIMEOUT_MS = 20 * 60 * 1000;
const ANIMATE_TIMEOUT_MS = 25 * 60 * 1000;
const POLL_MS = 2_000;

export interface HotVideoSummary {
  name?: string;
  title?: string;
  pages?: number;
  panels?: number;
  bound?: number;
  dubSkipped?: number;
  jobId?: string;
  composeJobId?: string;
  dubJobId?: string;
  animateJobId?: string;
  videoPath?: string;
  videoSize?: string;
  dubFailed?: boolean;
  videoFailed?: boolean;
  bgm?: string;
  durationSec?: number;
  skipped?: string;
  logFile?: string;
}

export interface HotVideoRunResult {
  ok: boolean;
  summary: HotVideoSummary;
  error?: string;
  logFile: string;
}

export function formatHotVideoLogName(when = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${when.getFullYear()}${pad(when.getMonth() + 1)}${pad(when.getDate())}-${pad(when.getHours())}${pad(when.getMinutes())}`;
  return `hot-video-${stamp}.log`;
}

function isTerminalJob(status: string): boolean {
  return status === 'succeeded' || status === 'failed' || status === 'cancelled' || status === 'cancelling';
}

export async function waitForStoreJob(
  jobId: string,
  opts: {
    timeoutMs: number;
    pollMs?: number;
    readImpl?: (id: string) => Job | null;
    sleep?: (ms: number) => Promise<void>;
  },
): Promise<Job> {
  const poll = opts.pollMs ?? POLL_MS;
  const read = opts.readImpl ?? readJob;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const deadline = Date.now() + opts.timeoutMs;
  while (Date.now() < deadline) {
    const job = read(jobId);
    if (!job) throw new Error(`作业丢失：${jobId}`);
    if (isTerminalJob(job.status)) return job;
    await sleep(poll);
  }
  throw new Error(`作业超时（${Math.round(opts.timeoutMs / 60_000)} 分钟）`);
}

export async function waitForDubJob(
  jobId: string,
  opts: {
    timeoutMs: number;
    pollMs?: number;
    getImpl?: (id: string) => ReturnType<typeof getDubJob>;
    sleep?: (ms: number) => Promise<void>;
  },
): Promise<NonNullable<ReturnType<typeof getDubJob>>> {
  const poll = opts.pollMs ?? POLL_MS;
  const read = opts.getImpl ?? getDubJob;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const deadline = Date.now() + opts.timeoutMs;
  while (Date.now() < deadline) {
    const job = read(jobId);
    if (!job) throw new Error(`配音作业丢失：${jobId}`);
    if (job.status === 'succeeded' || job.status === 'failed') return job;
    await sleep(poll);
  }
  throw new Error(`配音作业超时（${Math.round(opts.timeoutMs / 60_000)} 分钟）`);
}

function videoDimensions(videoSize: HotVideoPlan['videoSize']): { width: number; height: number; band: number } {
  if (videoSize === 'horizontal') return { width: 1920, height: 1080, band: 0 };
  return { width: HOT_CANVAS.width, height: HOT_CANVAS.height, band: HOT_CANVAS.band };
}

/**
 * 把运镜出来的 mp4 拉到目标尺寸（等比放大后居中裁切，音轨直接复制）。
 *
 * 2026-11-19：运镜脚本按分格图原始尺寸出片（896×1152），`videoSize` 传下去没生效；
 * 这里补一刀 ffmpeg 收口，输出到 `<name>.1080x1440.mp4` 之类，不动深度运镜实现。
 */
async function fitVideoSize(
  input: string,
  width: number,
  height: number,
  log: (line: string) => void,
): Promise<string | null> {
  try {
    const { execFile } = await import('node:child_process');
    const { promisify } = await import('node:util');
    const run = promisify(execFile);
    const out = input.replace(/\.mp4$/i, `.${width}x${height}.mp4`);
    if (out === input) return null;
    const filter = `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`;
    await run(
      'ffmpeg',
      ['-y', '-v', 'error', '-i', input, '-vf', filter, '-c:v', 'libx264', '-preset', 'medium',
        '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', out],
      { timeout: 15 * 60 * 1000, windowsHide: true },
    );
    log(`[hot-video] 尺寸收口 → ${width}x${height}`);
    return out;
  } catch (err) {
    log(`WARN: 尺寸收口失败（保留原尺寸）：${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

function resolveAnimateOutput(job: Job): string | null {
  const output = job.output;
  if (!output || typeof output !== 'object') return null;
  const projectDir = typeof output.projectDir === 'string' ? output.projectDir : null;
  if (projectDir) {
    const mp4 = path.join(projectDir, 'animate.mp4');
    if (fs.existsSync(mp4)) return mp4;
  }
  const dir = typeof output.dir === 'string' ? output.dir : null;
  if (dir) {
    const mp4 = path.join(dir, 'animate.mp4');
    if (fs.existsSync(mp4)) return mp4;
  }
  return null;
}

/**
 * 从计划的 `custom` 造一条「选题」（2026-11-23）。
 * 没填标题就返回 null —— 调用方照旧走热点池。
 * 设定补充按 CLI 的做法拼在标题后面，模型读到的就是这一段摘要。
 */
export function customTopicOf(plan: Pick<HotProductionPlan, 'custom'>, now: Date = new Date()): HotTopic | null {
  const title = (plan.custom?.title ?? '').trim();
  if (!title) return null;
  const note = (plan.custom?.note ?? '').trim();
  const pad = (value: number) => String(value).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  /*
   * id 会被 `projectName()` 截尾 6 位当项目名，所以这里只能用「字母/数字/下划线/连字符/中文」。
   * 教训：标题里带 `;`（Re;IRIS）会让项目名变成 `hot-1123-e;IRIS`，建项目直接报错。
   */
  const slug =
    title
      .replace(/[^\p{L}\p{N}_-]+/gu, '')
      .replace(/^[-_]+|[-_]+$/g, '')
      .slice(0, 14) || 'topic';
  const token = Math.random().toString(36).slice(2, 6).padEnd(4, '0');
  return {
    id: `custom-${date}-${slug}-${token}`,
    source: 'custom',
    title: note ? `${title}

【设定补充】${note}` : title,
    url: '',
    date,
    state: 'pending',
  };
}


/**
 * 启动配音导出；如果 GPU 正被别的作业占着，就等一会儿再试（最多 10 分钟）。
 * 返回 dub 作业。非 GPU 忙的错直接抛。
 */
async function startDubWithWait(
  project: string,
  start: (project: string, mode: 'subtitle') => { id: string },
  log: (line: string) => void,
  timeoutMs = 10 * 60 * 1000,
): Promise<{ id: string }> {
  const startedAt = Date.now();
  let attempt = 0;
  for (;;) {
    attempt += 1;
    try {
      return start(project, 'subtitle');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const busy = /GPU\s*正由|占用|GpuLeaseBusy|正在.*(?:image|tts|generate)/i.test(message);
      if (!busy || Date.now() - startedAt > timeoutMs) throw err;
      log(`[hot-video] GPU 忙，等 60s 再试配音（第 ${attempt} 次）：${message}`);
      await new Promise((resolve) => setTimeout(resolve, 60_000));
    }
  }
}

export async function runHotProductionOnce(
  profile: HotProductionPlan,
  deps: {
    createHotComic?: typeof createHotComic;
    runningJob?: typeof runningJob;
    startJob?: typeof startJob;
    waitComicJob?: typeof waitForComicJob;
    readSpec?: typeof loadSpec;
    bindSpeakers?: typeof bindHotComicSpeakers;
    startDubExport?: typeof startExport;
    waitDubJob?: typeof waitForDubJob;
    startAnimate?: typeof startAnimateJob;
    waitStoreJob?: typeof waitForStoreJob;
  } = {},
): Promise<HotVideoRunResult> {
  const comicOnly = profile.kind === 'hot-comic';
  const owner = profile.kind;
  const plan: HotVideoPlan = profile.kind === 'hot-video' ? profile : {
    ...profile,
    kind: 'hot-video',
    videoSize: 'vertical',
    maxPanels: 2,
    genChecks: { flat: false, drift: false, maxRetry: 0 },
  };
  const create = deps.createHotComic ?? createHotComic;
  const busyCheck = deps.runningJob ?? runningJob;
  const launch = deps.startJob ?? startJob;
  const waitComic = deps.waitComicJob ?? waitForComicJob;
  const readSpec = deps.readSpec ?? loadSpec;
  const bind = deps.bindSpeakers ?? bindHotComicSpeakers;
  const dubExport = deps.startDubExport ?? startExport;
  const waitDub = deps.waitDubJob ?? waitForDubJob;
  const startAnim = deps.startAnimate ?? startAnimateJob;
  const waitStore = deps.waitStoreJob ?? waitForStoreJob;

  const logDir = path.join(workstationRoot(), 'data', 'logs');
  fs.mkdirSync(logDir, { recursive: true });

  /** 配音前停掉 ComfyUI（GPT-SoVITS 要独占显存）。返回是否真的停了。 */
  const stopComfyForDub = async (): Promise<boolean> => {
    try {
      const [{ stopService, serviceViews }, { listeningPid, killPid }] = await Promise.all([
        import('../services.ts'),
        import('../proc.ts'),
      ]);
      const comfy = (await serviceViews()).find((svc) => svc.id === 'comfyui');
      if (!comfy?.listening) return false;
      const pid = await listeningPid(comfy.port);
      // 先走正常停止；如果这个 ComfyUI 是外部起的（工作站重启后丢 ownership），
      // 正常停止会拒绝，那就按端口找到 PID 直接杀——不然 TTS 永远拿不到显存。
      await stopService('comfyui').catch(() => undefined);
      const still = (await serviceViews()).find((svc) => svc.id === 'comfyui');
      if (still?.listening && pid) await killPid(pid).catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  };


  const logFile = path.join(logDir, comicOnly ? formatHotComicLogName() : formatHotVideoLogName());
  const started = Date.now();
  const dims = videoDimensions(plan.videoSize);

  const writeLog = (line: string) => {
    const text = `${comicOnly ? line.replace(/^\[hot-video\]/, '[hot-comic]') : line}\n`;
    fs.appendFileSync(logFile, text, 'utf8');
    process.stdout.write(text);
  };

  writeLog(`[hot-video] start plan=${plan.id} videoSize=${plan.videoSize} at ${new Date().toISOString()}`);

  if (!tryAcquireHotPipeline(owner)) {
    const message = '热点管线忙（另一档热点任务在跑）';
    writeLog(`SKIP: ${message}`);
    return { ok: false, summary: { skipped: 'pipeline-busy', logFile }, error: message, logFile };
  }

  let name = '';
  let specPath = '';
  let dubOk = true;
  let videoPath: string | undefined;
  let bgmFile: string | undefined;
  let genJobId = '';
  let compJobId = '';
  let dubJobId = '';
  let animJobId = '';
  let hotScript: ComicScript | undefined;

  try {
    const active = busyCheck();
    if (active) {
      const message = `漫画队列忙（${active.action} · ${active.project}）`;
      writeLog(`SKIP: ${message}`);
      return { ok: false, summary: { skipped: 'comic-busy', logFile }, error: message, logFile };
    }

    const custom = customTopicOf(plan);
    // 素材搜集写入 research-topics，通用热点需要独立更新。
    if (!custom && create === createHotComic) {
      const root = localAiRoot();
      try {
        const sync = await spawnLoraPullSegment(resolveComicResearchPython(),
          path.join(root, 'work', 'scripts', 'hot-topic-sync.py'), [], {
            cwd: root, env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
            timeoutMs: 90000, onOutput: writeLog,
          });
        if (sync.timedOut || sync.code !== 0) writeLog('热点同步失败，尝试使用现有热点池');
      } catch (error) {
        writeLog('热点同步异常，尝试使用现有热点池 ' + String(error));
      }
    }
    writeLog(
      `[hot-video] step1 createHotComic pages=${plan.pages}${custom ? ` 自定义题目「${plan.custom?.title ?? ''}」` : ' 热点选题'}`,
    );
    const castKeys = plan.custom?.cast?.map((item) => item.trim()).filter(Boolean) ?? [];
    const created = await create({
      dryRun: false,
      pages: plan.pages,
      shotStyle: plan.shotStyle ?? 'balanced',
      maxPanels: plan.maxPanels ?? 4,
      ...(custom ? { hot: custom } : {}),
      ...(castKeys.length ? { castKeys } : {}),
      ...(plan.custom?.lora ? { loraPreset: plan.custom.lora } : {}),
    });
    if (created.dryRun) throw new Error('createHotComic 未落盘');
    name = created.name;
    specPath = created.specPath;
    const spec = readSpec(name).spec;
    if (!comicOnly) hotScript = loadScript(name).script;
    writeLog(`[hot-video] project=${name} title=${spec.title}`);

    const binding = comicOnly ? { bound: 0, skipped: 0 } : bind(name, writeLog);
    if (!comicOnly) writeLog(`[hot-video] bound=${binding.bound} skipped=${binding.skipped}`);

    writeLog('[hot-video] step3 generate');
    /*
     * 出图自检（2026-11-24）：开关与重出上限都从计划来。
     * 定时任务批量跑时，自检最多重出 maxRetry 格，防一部片被拖到 1.5 小时。
     */
    const genChecks = plan.genChecks ?? {};
    const flatRetry = genChecks.flat !== false;
    const driftRetry = genChecks.drift === true;
    const maxRetry = Math.max(0, Math.min(32, genChecks.maxRetry ?? 3));
    if (flatRetry || driftRetry) {
      writeLog(`[gen] 自检：纯色 ${flatRetry ? '开' : '关'} · 漂移 ${driftRetry ? '开' : '关'} · 最多重出 ${maxRetry} 格`);
    }
    const gen = launch({
      project: name,
      specPath,
      action: 'generate',
      ...(!comicOnly ? { flatRetry, driftRetry, genMaxRetry: maxRetry } : {}),
    });
    genJobId = gen.job.id;
    const genJob = await waitComic(gen.job.id, { timeoutMs: GENERATE_TIMEOUT_MS }) as ComicJob;
    if (genJob.status !== 'succeeded') {
      const message = genJob.error ?? `生成失败（${genJob.status}）`;
      writeLog(`ERROR: ${message}`);
      return {
        ok: false,
        summary: {
          name,
          title: spec.title,
          bound: binding.bound,
          dubSkipped: binding.skipped,
          jobId: gen.job.id,
          videoSize: plan.videoSize,
          durationSec: Math.round((Date.now() - started) / 1000),
          logFile,
        },
        error: message,
        logFile,
      };
    }

    writeLog('[hot-video] step4 compose');
    const comp = launch({ project: name, specPath, action: 'compose' });
    compJobId = comp.job.id;
    const compJob = await waitComic(comp.job.id, { timeoutMs: COMPOSE_TIMEOUT_MS }) as ComicJob;
    if (compJob.status !== 'succeeded') {
      const message = compJob.error ?? `拼页失败（${compJob.status}）`;
      writeLog(`ERROR: ${message}`);
      return {
        ok: false,
        summary: {
          name,
          title: spec.title,
          pages: spec.pages.length,
          panels: spec.panels.length,
          bound: binding.bound,
          jobId: gen.job.id,
          composeJobId: comp.job.id,
          videoSize: plan.videoSize,
          durationSec: Math.round((Date.now() - started) / 1000),
          logFile,
        },
        error: message,
        logFile,
      };
    }

    if (comicOnly) {
      const durationSec = Math.round((Date.now() - started) / 1000);
      writeLog(`[hot-comic] done project=${name} duration=${durationSec}s`);
      return {
        ok: true,
        summary: { name, title: spec.title, pages: spec.pages.length, panels: spec.panels.length,
          jobId: genJobId, composeJobId: compJobId, durationSec, logFile },
        logFile,
      };
    }

    writeLog('[hot-video] step5 dub export (subtitle mode)');
    // GPT-SoVITS 要独占显存：出图/拼页已经做完，这里先把 ComfyUI 停掉再配音，
    // 否则 dub 会因为「ComfyUI 在跑但不是工作站启动的」直接失败（2026-11-19）。
    try {
      const stopped = await stopComfyForDub();
      if (stopped) writeLog('[hot-video] 已停止 ComfyUI 以腾出显存给 TTS');
    } catch (err) {
      writeLog(`WARN: 停止 ComfyUI 失败（继续尝试配音）：${err instanceof Error ? err.message : String(err)}`);
    }
  try {
      /*
       * 2026-11-23：定时生图抢到 GPU 时，dub 会立刻失败并降级成无声片（然后片头片尾拼接也崩）。
       * 配音是整条流程的关键一步，先等显存空出来（最多 10 分钟），别一撞就让片变哑。
       */
      const dubJob = await startDubWithWait(name, dubExport, writeLog);
      dubJobId = dubJob.id;
      const finished = await waitDub(dubJob.id, { timeoutMs: DUB_TIMEOUT_MS });
      if (finished.status !== 'succeeded') {
        dubOk = false;
        writeLog(`WARN: 配音导出失败，降级无声视频：${finished.error ?? finished.status}`);
      } else {
        writeLog(`[hot-video] dub done job=${dubJob.id}`);
      }
      writeLog('[hot-video] step6 animate');
      const view = resolveView(name, null);
      const audioMode = dubOk ? 'reuse' : 'none';
      if (!dubOk) writeLog('DEGRADE: TTS/Dub 失败，animate audio=none');

      const themeHint = `${hotScript?.theme ?? ''} ${spec.title}`;
      /*
       * BGM（2026-11-24）：计划里锁定具体曲目就优先用它；
       * 那个文件不在了（删曲/换机器）就回退自动挑，并记一条日志。
       */
      const locked = plan.bgm?.mode === 'file' ? (plan.bgm.file ?? '').trim() : '';
      if (locked) {
        if (stageBgmForProject(view.dir, locked)) {
          bgmFile = locked;
          writeLog(`[hot-video] bgm=锁定 ${locked}`);
        } else {
          writeLog(`WARN: 锁定的 BGM 不在曲库（${locked}），回退按主题自动挑`);
        }
      }
      const bgmPick = bgmFile ? null : pickGlobalBgm(themeHint);
      if (bgmPick) {
        bgmFile = bgmPick;
        if (stageBgmForProject(view.dir, bgmPick)) {
          writeLog(`[hot-video] bgm=${bgmPick}`);
        } else {
          writeLog(`WARN: BGM 文件不存在，跳过：${bgmPick}`);
          bgmFile = undefined;
        }
      } else {
        writeLog('[hot-video] 无可用 BGM，继续出片');
      }

      /*
       * 镜头表（2026-11-22 P0/P5）：按剧本推每格怎么动。
       * 之前是全局 still/strength 0 —— 每页静止 6 秒，所以"简陋"。
       * 现在交给"演出导演"（LLM）出镜头表，失败退回启发式；结果落盘 shots.json 方便复盘。
       */
      let shotPlan: ShotPlan | null = null;
      try {
        const pageOf = new Map<string, number>();
        spec.pages.forEach((page, index) => {
          for (const id of page.panels) pageOf.set(id, index + 1);
        });
        const dialogueStats: Record<string, { lines: number; chars: number; text?: string }> = {};
        for (const page of hotScript?.pages ?? []) {
          for (const panel of page.panels) {
            const lines = panel.dialogue ?? [];
            if (!lines.length) continue;
            const text = lines.map((line) => line.text ?? '').join(' ');
            dialogueStats[panel.id] = { lines: lines.length, chars: text.length, text };
          }
        }
        shotPlan = await planShots(
          {
            title: spec.title,
            panels: spec.panels.map((panel) => ({
              id: panel.id,
              scene: panel.scene ?? '',
              page: pageOf.get(panel.id) ?? 1,
            })),
            dialogue: dialogueStats,
          },
          { enabled: plan.director !== false },
        );
        for (const note of shotPlan.notes) writeLog(`[shots] ${note}`);
        fs.writeFileSync(path.join(view.dir, 'shots.json'), `${JSON.stringify(shotPlan, null, 2)}
`, 'utf8');
      } catch (shotErr) {
        writeLog(`WARN: 镜头表生成失败，退回默认静止：${shotErr instanceof Error ? shotErr.message : String(shotErr)}`);
        shotPlan = null;
      }

      /*
       * P3（2026-11-22）：表情差分。按每格的语气标记挑差分图，让"这一句该有的表情"上镜。
       * 没有差分图的格自动用原图，不影响出片。
       */
      const imageOverrides: Record<string, string> = {};
      try {
        const toneRows = (hotScript?.pages ?? []).flatMap((page) =>
          page.panels.flatMap((panel) =>
            (panel.dialogue ?? []).map((line) => ({ panel: panel.id, tone: line.tone ?? '' })),
          ),
        );
        const wanted = pickExpressionPanels(toneRows);
        for (const [panelId, tone] of Object.entries(wanted)) {
          const file = findExpression(view.specPath, panelId, tone);
          if (file) imageOverrides[panelId] = file;
        }
        if (Object.keys(imageOverrides).length) {
          writeLog(`[expr] 表情差分 ${Object.keys(imageOverrides).length} 格：${Object.keys(imageOverrides).join(', ')}`);
        }
      } catch (exprErr) {
        writeLog(`WARN: 表情差分挑选失败（不影响出片）：${exprErr instanceof Error ? exprErr.message : String(exprErr)}`);
      }

      /*
       * P4：口型。先探测能力 —— 没装就明确记一笔，绝不假装做了。
       */
      const lipsync = lipsyncStatus();
      writeLog(`[lipsync] ${lipsync.available ? lipsync.reason : `跳过：${lipsync.reason}`}`);

      /*
       * 换页翻页（2026-11-22）：算出「哪些格是新一页的第一格」，交给 animate。
       * 页内硬切、页界滑页；滑页时长算进该格自己的 seconds，时间轴不变。
       */
      const panelOrder = spec.panels.map((panel) => panel.id);
      const pageFirst = new Set<string>();
      for (const page of spec.pages) if (page.panels.length) pageFirst.add(page.panels[0]);
      const pageStarts = panelOrder.map((id) => pageFirst.has(id));
      const flipSeconds = plan.flipSeconds ?? 0.35;
      if (flipSeconds > 0) {
        writeLog(`[flip] 页数 ${spec.pages.length}，每页首格翻页 ${flipSeconds}s（页内硬切）`);
      }

      /*
       * 2026-11-23：镜头表 / 表情差分 / 页起始 / 翻页 统一走 core 的 staging，
       * 与 UI「脚本 → 生成动画」那条路同一个函数，两边效果一致。
       */
      const { resolveStaging } = await import('../comic/staging.ts');
      const staging = await resolveStaging({
        project: name,
        specPath: view.specPath,
        panelIds: spec.panels.map((panel) => panel.id),
        director: plan.director !== false,
        expressions: true,
        pageMode: plan.pageMode !== false,
        flipSeconds,
      });
      for (const note of staging.notes) writeLog(`[staging] ${note}`);

      const animateBody: Record<string, unknown> = {
        type: 'animate',
        project: name,
        audio: { mode: audioMode, overflow: 'extend', gapSeconds: plan.dub?.gapSeconds ?? 0.4 },
        subtitle: {
          mode: 'dub',
          // 边距存的是「占画布高度的比例」，换横竖版不跑位
          bottomMargin: Math.round(dims.band * (plan.subtitle?.bottomMarginRatio ?? 0.12)),
          maxWidth: 0.88,
          showSpeaker: plan.subtitle?.showSpeaker !== false,
        },
        fps: plan.fps ?? 24,
        // 有镜头表就按表来；没有（生成失败）才退回静态，保证能出片。
        motion: shotPlan ? 'push' : 'still',
        strength: shotPlan ? 26 : 0,
        zoom: shotPlan ? 1.055 : 1.0,
        dof: shotPlan ? 0.35 : 0,
        ease: 'smooth',
        // 页内短溶解（0.18s）；之前是 0（硬切），观感跳
        transition: shotPlan ? shotPlan.transition : 0,
        ...(Object.keys(staging.panelOverrides).length ? { panelOverrides: staging.panelOverrides } : {}),
        ...(Object.keys(staging.imageOverrides).length ? { imageOverrides: staging.imageOverrides } : {}),
        ...(staging.flipSeconds > 0 ? { pageStarts: staging.pageStarts, flipSeconds: staging.flipSeconds } : {}),
        // 页模式：整页同屏（用户 2026-11-22 要求），关掉才回到逐格播放
        pageMode: staging.pageMode,
        width: dims.width,
        height: dims.height,
        // 白底画布：图铺满上部，底部留 band 高的白带放字幕（不叠在人脸上）
        canvas: { width: dims.width, height: dims.height, band: dims.band },
        bgm: bgmFile
          ? {
              mode: 'file',
              file: bgmFile,
              volume: plan.bgm?.volume ?? 0.25,
              loop: plan.bgm?.loop !== false,
              duck: plan.bgm?.duck !== false,
            }
          : 'none',
      };
      const animJob = startAnim(animateBody);
      animJobId = animJob.id;
      const animFinished = await waitStore(animJob.id, { timeoutMs: ANIMATE_TIMEOUT_MS });
      if (animFinished.status !== 'succeeded') {
        writeLog(`ERROR: 视频合成失败：${animFinished.error ?? animFinished.status}`);
        return {
          ok: false,
          summary: {
            name,
            title: spec.title,
            pages: spec.pages.length,
            panels: spec.panels.length,
            bound: binding.bound,
            jobId: gen.job.id,
            composeJobId: comp.job.id,
            dubJobId: dubJob.id,
            animateJobId: animJob.id,
            dubFailed: !dubOk,
            videoFailed: true,
            videoSize: plan.videoSize,
            bgm: bgmFile,
            durationSec: Math.round((Date.now() - started) / 1000),
            logFile,
          },
          error: animFinished.error ?? '视频合成失败',
          logFile,
        };
      }
      videoPath = resolveAnimateOutput(animFinished) ?? undefined;
      if (videoPath) {
        const resized = await fitVideoSize(videoPath, dims.width, dims.height, writeLog);
        if (resized) videoPath = resized;
        writeLog(`[hot-video] animate mp4=${videoPath}`);
        const output = animFinished.output as { audio?: { panels?: { videoSeconds?: number }[] } } | undefined;
        const panelDurations = Array.isArray(output?.audio?.panels)
          ? output.audio.panels.map((p) => p.videoSeconds ?? 2.6)
          : Array(8).fill(2.6);
        const composeOut = videoPath.replace(/\.mp4$/i, '.hot.mp4');
        try {
          await composeHotVideo({
            mainVideo: videoPath,
            outVideo: composeOut,
            script: hotScript!,
            panelDurations,
            transition: 0,
            bgmFileName: bgmFile,
            words: plan.words ?? {},
            sfx: plan.sfx?.on !== false,
            log: writeLog,
          });
          videoPath = composeOut;
          writeLog(`[hot-video] 成片 mp4=${videoPath}`);
        } catch (composeErr) {
          writeLog(`WARN: 片头片尾/音效后处理失败，保留 animate 成片：${composeErr instanceof Error ? composeErr.message : String(composeErr)}`);
        }
      }
    } catch (dubErr) {
      dubOk = false;
      const message = dubErr instanceof Error ? dubErr.message : String(dubErr);
      writeLog(`WARN: Dub 链路失败，降级无声+字幕：${message}`);

      writeLog('[hot-video] step6 animate (degraded)');
      const view = resolveView(name, null);
      const degradedSpec = loadSpec(name).spec;
      const bgmPick = pickGlobalBgm(`${hotScript?.theme ?? ''} ${degradedSpec.title}`);
      if (bgmPick && stageBgmForProject(view.dir, bgmPick)) bgmFile = bgmPick;

      const animJob = startAnim({
        type: 'animate',
        project: name,
        audio: 'none',
        subtitle: 'dub',
        motion: 'push',
        width: dims.width,
        height: dims.height,
        bgm: bgmFile
          ? {
              mode: 'file',
              file: bgmFile,
              volume: plan.bgm?.volume ?? 0.25,
              loop: plan.bgm?.loop !== false,
              duck: plan.bgm?.duck !== false,
            }
          : 'none',
      });
      animJobId = animJob.id;
      const animFinished = await waitStore(animJob.id, { timeoutMs: ANIMATE_TIMEOUT_MS });
      if (animFinished.status !== 'succeeded') {
        writeLog(`ERROR: 视频合成失败：${animFinished.error ?? animFinished.status}`);
        return {
          ok: false,
          summary: {
            name,
            title: spec.title,
            bound: binding.bound,
            dubFailed: true,
            videoFailed: true,
            animateJobId: animJob.id,
            videoSize: plan.videoSize,
            durationSec: Math.round((Date.now() - started) / 1000),
            logFile,
          },
          error: animFinished.error ?? '视频合成失败',
          logFile,
        };
      }
      videoPath = resolveAnimateOutput(animFinished) ?? undefined;
      if (videoPath) {
        const resized = await fitVideoSize(videoPath, dims.width, dims.height, writeLog);
        if (resized) videoPath = resized;
      }
    }

    const durationSec = Math.round((Date.now() - started) / 1000);
    writeLog(`[hot-video] done project=${name} duration=${durationSec}s`);
    return {
      ok: true,
      summary: {
        name,
        title: spec.title,
        pages: loadSpec(name).spec.pages.length,
        panels: loadSpec(name).spec.panels.length,
        bound: binding.bound,
        jobId: genJobId,
        composeJobId: compJobId,
        dubJobId: dubJobId || undefined,
        animateJobId: animJobId || undefined,
        videoPath,
        videoSize: plan.videoSize,
        dubFailed: !dubOk,
        bgm: bgmFile,
        durationSec,
        logFile,
      },
      logFile,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    writeLog(`ERROR: ${message}`);
    return {
      ok: false,
      summary: {
        name: name || undefined,
        videoSize: plan.videoSize,
        durationSec: Math.round((Date.now() - started) / 1000),
        logFile,
      },
      error: message,
      logFile,
    };
  } finally {
    releaseHotPipeline(owner);
  }
}
