#!/usr/bin/env node
/**
 * 随机出图命令行工具：随机提示词 + 随机 LoRA → 提交作业 → 轮询结果。
 * 用法：npm run gen:random -- [选项]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKSTATION_ROOT = path.resolve(SCRIPT_DIR, '..');
const LOCAL_AI_ROOT = process.env.LOCAL_AI_HOME
  || path.resolve(WORKSTATION_ROOT, '..');
const AUTO_START_LOG = path.join(WORKSTATION_ROOT, 'data', 'logs', 'web-auto-start.log');
const WEB_LOCK_FILE = path.join(LOCAL_AI_ROOT, '.workstation-web.lock');

const EXIT = { ok: 0, service: 1, job: 2, args: 3 };
const AUTO_START_WAIT_MS = 90_000;
const COMFY_START_WAIT_MS = 180_000;

function printHelp() {
  console.log(`随机出图 CLI

用法：
  npm run gen:random -- [选项]

选项（均可选）：
  --count <2|3>       抽几个 LoRA，默认 2
  --width <px>        宽度，默认 896
  --height <px>       高度，默认 1152
  --model <id>        底模 id，默认取 /models 第一个可用
  --negative <text>   自定义负向提示词
  --seed <n>          固定种子复现，默认随机
  --prompt-only       只打印抽到的提示词与 LoRA，不提交作业
  --json              输出机器可读 JSON
  --open              生成完用系统默认程序打开图片
  --base-url <url>    工作站地址，默认 http://127.0.0.1:3000
  --timeout <sec>     轮询超时秒数，默认 600
  --auto-start        工作站未启动时自动拉起（detached，CLI 退出后仍常驻）
  --check             验收模式（断言 style/quality 等），默认关闭
  --help              显示此帮助

退出码：0 成功 | 1 服务不可用 | 2 作业失败/超时 | 3 参数非法`);
}

function failArgs(msg, json) {
  if (json) console.log(JSON.stringify({ ok: false, error: msg }));
  else console.error(`参数错误：${msg}。加 --help 查看用法。`);
  process.exit(EXIT.args);
}

function parseArgs(argv) {
  const opts = {
    count: 2,
    width: 896,
    height: 1152,
    model: '',
    negative: '',
    seed: '',
    promptOnly: false,
    json: false,
    open: false,
    baseUrl: 'http://127.0.0.1:3000',
    timeout: 600,
    check: false,
    autoStart: false,
    help: false,
  };
  const rest = argv.slice(2);
  for (let i = 0; i < rest.length; i += 1) {
    const a = rest[i];
    if (a === '--help' || a === '-h') {
      opts.help = true;
      continue;
    }
    if (a === '--prompt-only') {
      opts.promptOnly = true;
      continue;
    }
    if (a === '--json') {
      opts.json = true;
      continue;
    }
    if (a === '--open') {
      opts.open = true;
      continue;
    }
    if (a === '--check') {
      opts.check = true;
      continue;
    }
    if (a === '--auto-start') {
      opts.autoStart = true;
      continue;
    }
    const next = () => {
      if (i + 1 >= rest.length) failArgs(`${a} 需要跟一个值`, opts.json);
      return rest[++i];
    };
    if (a === '--count') {
      opts.count = Number(next());
      if (opts.count !== 2 && opts.count !== 3) failArgs('--count 只能是 2 或 3', opts.json);
      continue;
    }
    if (a === '--width') {
      opts.width = Number(next());
      if (!Number.isFinite(opts.width) || opts.width < 256 || opts.width > 2048) {
        failArgs('--width 需在 256–2048 之间', opts.json);
      }
      continue;
    }
    if (a === '--height') {
      opts.height = Number(next());
      if (!Number.isFinite(opts.height) || opts.height < 256 || opts.height > 2048) {
        failArgs('--height 需在 256–2048 之间', opts.json);
      }
      continue;
    }
    if (a === '--model') {
      opts.model = String(next()).trim();
      continue;
    }
    if (a === '--negative') {
      opts.negative = String(next());
      continue;
    }
    if (a === '--seed') {
      opts.seed = String(next()).trim();
      continue;
    }
    if (a === '--base-url') {
      opts.baseUrl = String(next()).replace(/\/$/, '');
      continue;
    }
    if (a === '--timeout') {
      opts.timeout = Number(next());
      if (!Number.isInteger(opts.timeout) || opts.timeout < 10) {
        failArgs('--timeout 需为不小于 10 的整数', opts.json);
      }
      continue;
    }
    failArgs(`未知选项：${a}`, opts.json);
  }
  return opts;
}

async function fetchJson(url, init) {
  let r;
  try {
    r = await fetch(url, init);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`网络请求失败：${msg}`);
  }
  let body;
  const text = await r.text();
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`响应不是 JSON（HTTP ${r.status}）：${text.slice(0, 500)}`);
  }
  if (!r.ok) {
    const err = body?.error ?? body?.message ?? text.slice(0, 500);
    throw new Error(typeof err === 'string' ? err : JSON.stringify(err));
  }
  return body;
}

async function pingWorkstation(baseUrl) {
  try {
    const r = await fetch(`${baseUrl}/`, { signal: AbortSignal.timeout(5000) });
    return r.ok;
  } catch {
    return false;
  }
}

function readWebServerPid() {
  try {
    const raw = fs.readFileSync(WEB_LOCK_FILE, 'utf8').trim();
    const pid = Number(raw);
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch {
    return null;
  }
}

/** detached 拉起工作站；stdout/stderr 追加到 web-auto-start.log */
function spawnWorkstationServer() {
  fs.mkdirSync(path.dirname(AUTO_START_LOG), { recursive: true });
  const logFd = fs.openSync(AUTO_START_LOG, 'a');
  fs.writeSync(logFd, `\n--- auto-start ${new Date().toISOString()} ---\n`);
  const child = spawn(process.execPath, ['packages/web/server.mjs'], {
    cwd: WORKSTATION_ROOT,
    detached: true,
    stdio: ['ignore', logFd, logFd],
    env: { ...process.env, LOCAL_AI_HOME: LOCAL_AI_ROOT, PORT: '3000' },
  });
  fs.closeSync(logFd);
  child.unref();
}

async function waitForWorkstation(baseUrl, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await pingWorkstation(baseUrl)) return true;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
}

async function ensureWorkstation(baseUrl, opts) {
  if (await pingWorkstation(baseUrl)) return;

  if (!opts.autoStart) {
    const msg = '工作站服务没启动，先运行 npm start';
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(msg);
    process.exit(EXIT.service);
  }

  spawnWorkstationServer();
  const up = await waitForWorkstation(baseUrl, AUTO_START_WAIT_MS);
  if (!up) {
    const msg = `自动拉起工作站超时（${AUTO_START_WAIT_MS / 1000} 秒），请查看日志：${AUTO_START_LOG}`;
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(msg);
    process.exit(EXIT.service);
  }

  const pid = readWebServerPid();
  if (!opts.json) {
    console.log(`服务未启动，已自动拉起（PID ${pid ?? '未知'}）`);
  }
}

async function probeComfyUp() {
  try {
    const r = await fetch('http://127.0.0.1:8188/system_stats', { signal: AbortSignal.timeout(3000) });
    return r.ok;
  } catch {
    return false;
  }
}

async function comfyListeningViaApi(api) {
  try {
    const body = await fetchJson(`${api}/services`);
    const row = (body?.services || []).find((s) => s.id === 'comfyui');
    return Boolean(row?.listening);
  } catch {
    return false;
  }
}

/** ComfyUI 不通时尝试 POST /api/services/comfyui/start，失败只警告 */
async function ensureComfyUI(api, json) {
  if (await probeComfyUp()) return true;

  let started = false;
  try {
    await fetchJson(`${api}/services/comfyui/start`, { method: 'POST' });
    started = true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (!json) {
      console.warn(
        `警告：ComfyUI 未响应，且无法通过工作站拉起（${msg}）。作业可能会失败。`,
      );
    }
    return false;
  }

  if (started && !json) {
    console.log('ComfyUI 未启动，已通过 POST /api/services/comfyui/start 拉起…');
  }

  const deadline = Date.now() + COMFY_START_WAIT_MS;
  while (Date.now() < deadline) {
    if (await probeComfyUp() || (await comfyListeningViaApi(api))) return true;
    await new Promise((r) => setTimeout(r, 3000));
  }

  if (!json) {
    console.warn('警告：ComfyUI 拉起超时，作业可能会失败。可在工作站概览页手动启动 ComfyUI。');
  }
  return false;
}

async function probeComfy(json) {
  if (await probeComfyUp()) return true;
  const msg = '警告：ComfyUI 未响应（http://127.0.0.1:8188），作业可能会失败。请先启动 ComfyUI。';
  if (!json) console.warn(msg);
  return false;
}

function apiBase(baseUrl) {
  return `${baseUrl.replace(/\/$/, '')}/api`;
}

function mergeTriggers(positive, triggers) {
  let out = positive || '';
  for (const t of triggers || []) {
    const token = String(t).trim();
    if (!token) continue;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`(?:^|[\\s,])${escaped}(?:$|[\\s,])`, 'i').test(out)) {
      out = out ? `${out}, ${token}` : token;
    }
  }
  return out;
}

function formatPicksLine(picks) {
  const parts = [];
  if (picks?.character?.name) parts.push(`角色：${picks.character.name}`);
  if (picks?.plot?.name) parts.push(`剧情：${picks.plot.name}`);
  if (picks?.work?.name) parts.push(`作品：${picks.work.name}`);
  return parts.join(' ｜ ');
}

function formatLoraLine(loras) {
  return (loras || [])
    .map((l) => `${l.name} (${l.kind} ${l.strength_model} ${l.strengthSource ?? ''})`.trim())
    .join(' · ');
}

/** 从作业详情解析首张图片的绝对路径（与 server jobOpen 逻辑一致）。 */
function resolveImagePath(row, jobId) {
  if (!row) return '';
  const legacy = Array.isArray(row.outputs) ? row.outputs : [];
  const fromLegacy = legacy.find((o) => /\.(png|jpg|webp)$/i.test(String(o))) || legacy[0];
  if (fromLegacy && fs.existsSync(fromLegacy)) return String(fromLegacy);

  const outDir =
    typeof row.output?.dir === 'string' && row.output.dir.trim()
      ? row.output.dir.trim()
      : path.join(LOCAL_AI_ROOT, 'projects', 'simple', 'jobs', jobId, 'output');
  const listed = Array.isArray(row.output?.files)
    ? row.output.files.filter((n) => typeof n === 'string' && n)
    : [];
  const single = typeof row.output?.file === 'string' ? row.output.file : '';
  const name =
    listed.find((n) => /\.(png|jpg|webp|jpeg)$/i.test(n)) || single || listed[0] || '';
  if (!name) return '';
  if (path.isAbsolute(name) && fs.existsSync(name)) return name;
  const full = path.join(outDir, path.basename(name));
  return fs.existsSync(full) ? full : '';
}

function formatBytes(n) {
  return `${Number(n).toLocaleString('zh-CN')} 字节`;
}

function openFile(filePath) {
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', filePath], { detached: true, stdio: 'ignore' }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [filePath], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [filePath], { detached: true, stdio: 'ignore' }).unref();
  }
}

function runAcceptChecks({ positive, loraRes, status, imgBytes, randomLoraSources }) {
  const errors = [];
  const hasVisual = (loraRes.loras || []).some((l) => l.kind === 'style' || l.kind === 'quality');
  const mikuWrong = /hatsune miku|vocaloid/i.test(positive) && /, idolmaster$/.test(positive);
  if (!hasVisual) errors.push('缺少 style 或 quality 类 LoRA');
  if (mikuWrong) errors.push('vocaloid 提示词错误地以 idolmaster 结尾');
  if (status !== 'succeeded') errors.push(`作业状态不是 succeeded（当前：${status}）`);
  if (!imgBytes) errors.push('未找到有效输出图片');
  const badSource = (randomLoraSources || []).some(
    (l) => l.strengthSource !== 'policy' && l.strengthSource !== 'hint',
  );
  if (badSource) errors.push('randomLoraSources 中存在非法 strengthSource');
  return errors;
}

export async function runGenRandom(rawOpts = parseArgs(process.argv)) {
  if (rawOpts.help) {
    printHelp();
    process.exit(EXIT.ok);
  }

  const opts = rawOpts;
  const api = apiBase(opts.baseUrl);

  await ensureWorkstation(opts.baseUrl, opts);
  if (!opts.promptOnly) {
    if (opts.autoStart) await ensureComfyUI(api, opts.json);
    else await probeComfy(opts.json);
  }

  const post = (path, body) =>
    fetchJson(`${api}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    });
  const get = (path) => fetchJson(`${api}${path}`);

  let modelVersion = opts.model;
  if (!modelVersion) {
    try {
      const models = await get('/models');
      modelVersion = models?.data?.items?.[0]?.id || models?.items?.[0]?.id || '';
      if (!modelVersion) throw new Error('模型列表为空');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (opts.json) {
        console.log(JSON.stringify({ ok: false, error: `无法获取底模：${msg}` }));
      } else {
        console.error(`无法获取底模：${msg}。请用 --model 指定，或检查 /api/models。`);
      }
      process.exit(EXIT.service);
    }
  }

  let promptRes;
  let loraRes;
  try {
    promptRes = await post('/prompts/random-pick', {});
    loraRes = await post('/loras/random-pick', { modelVersion, count: opts.count });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`随机抽取失败：${msg}`);
    process.exit(EXIT.job);
  }

  if (loraRes.error) {
    const msg = typeof loraRes.error === 'string' ? loraRes.error : JSON.stringify(loraRes.error);
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`随机 LoRA 失败：${msg}`);
    process.exit(EXIT.job);
  }

  const positive = mergeTriggers(promptRes.positive || '', loraRes.triggers);
  const loras = (loraRes.loras || []).map((l) => ({
    name: l.name,
    strength_model: l.strength_model,
    strength_clip: l.strength_clip,
    trigger: l.trigger || '',
    enabled: true,
  }));

  if (opts.promptOnly) {
    const out = {
      ok: true,
      jobId: null,
      status: 'prompt-only',
      prompt: positive,
      picks: promptRes.picks,
      loras: loraRes.loras,
      seed: opts.seed || null,
      elapsedSec: 0,
      imagePath: null,
      imageBytes: 0,
      error: null,
      modelVersion,
    };
    if (opts.json) {
      console.log(JSON.stringify(out));
    } else {
      console.log(`提示词：${positive}`);
      const pickLine = formatPicksLine(promptRes.picks);
      if (pickLine) console.log(pickLine);
      console.log(`LoRA：${formatLoraLine(loraRes.loras)}`);
      console.log(`底模：${modelVersion}（仅预览，未提交作业）`);
    }
    process.exit(EXIT.ok);
  }

  let jobBody;
  try {
    jobBody = await post('/jobs', {
      type: 'image',
      modelVersion,
      positive,
      negative: opts.negative,
      loras,
      seed: opts.seed,
      width: opts.width,
      height: opts.height,
      randomPromptSources: promptRes.picks,
      randomLoraSources: (loraRes.loras || []).map((l) => ({
        name: l.name,
        kind: l.kind,
        strength_model: l.strength_model,
        strength_clip: l.strength_clip,
        strengthSource: l.strengthSource,
      })),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (opts.json) console.log(JSON.stringify({ ok: false, error: msg }));
    else console.error(`创建作业失败：${msg}`);
    process.exit(EXIT.job);
  }

  const id = jobBody?.data?.id || jobBody?.job?.id || jobBody?.id;
  if (!id) {
    const raw = JSON.stringify(jobBody, null, 2);
    if (opts.json) console.log(JSON.stringify({ ok: false, error: '创建作业未返回 id', raw: jobBody }));
    else {
      console.error('创建作业未返回 id，服务端原始响应：');
      console.error(raw);
    }
    process.exit(EXIT.job);
  }

  const t0 = Date.now();
  const pollIntervalMs = 3000;
  const maxPolls = Math.ceil((opts.timeout * 1000) / pollIntervalMs);
  let status = 'queued';
  let detail = null;
  let lastError = '';

  for (let i = 0; i < maxPolls; i += 1) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));
    try {
      detail = await get(`/jobs/${id}`);
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      continue;
    }
    const row = detail?.job || detail?.data || detail;
    status = row?.status || 'unknown';
    if (row?.error) lastError = String(row.error);
    if (status === 'succeeded' || status === 'failed' || status === 'cancelled') break;
  }

  const elapsedSec = Math.round((Date.now() - t0) / 1000);
  const out = detail?.job || detail?.data || detail;
  const imgPath = resolveImagePath(out, id);
  const imgBytes = imgPath && fs.existsSync(imgPath) ? fs.statSync(imgPath).size : 0;

  const seedUsed = out?.output?.seed ?? out?.input?.seed ?? opts.seed ?? '';
  const jobError =
    lastError ||
    (status === 'failed' ? out?.error || '作业失败' : '') ||
    (status === 'succeeded' && !imgBytes ? '作业已成功但未找到输出图片' : '');

  if (status !== 'succeeded' && elapsedSec >= opts.timeout - pollIntervalMs / 1000) {
    status = status === 'queued' || status === 'running' ? 'timeout' : status;
  }

  const result = {
    ok: status === 'succeeded' && imgBytes > 0,
    jobId: id,
    status,
    prompt: positive,
    picks: promptRes.picks,
    loras: loraRes.loras,
    seed: seedUsed,
    elapsedSec,
    imagePath: imgPath || null,
    imageBytes: imgBytes,
    error: status === 'succeeded' ? null : jobError || `状态：${status}`,
    modelVersion,
  };

  if (opts.check) {
    const checkErrors = runAcceptChecks({
      positive,
      loraRes,
      status: status === 'timeout' ? 'failed' : status,
      imgBytes,
      randomLoraSources: out?.input?.randomLoraSources,
    });
    if (checkErrors.length) {
      result.ok = false;
      result.error = checkErrors.join('；');
    }
  }

  if (opts.json) {
    console.log(JSON.stringify(result));
  } else {
    console.log(`提示词：${positive}`);
    const pickLine = formatPicksLine(promptRes.picks);
    if (pickLine) console.log(pickLine);
    console.log(`LoRA：${formatLoraLine(loraRes.loras)}`);
    console.log(`作业：${id} 状态：${status} 耗时：${elapsedSec}s`);
    if (imgPath) console.log(`图片：${imgPath}（${formatBytes(imgBytes)}）`);
    if (!result.ok) {
      console.log(`失败：${result.error || '未知错误'}`);
      if (out?.error && out.error !== result.error) console.log(`服务端：${out.error}`);
    }
  }

  if (result.ok && opts.open && imgPath && fs.existsSync(imgPath)) {
    openFile(imgPath);
  }

  if (!result.ok) process.exit(EXIT.job);
  process.exit(EXIT.ok);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  runGenRandom().catch((e) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(EXIT.job);
  });
}