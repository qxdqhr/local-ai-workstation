import { createHash, createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { workstationRoot } from '../config.ts';

const providers = {
  jimeng: {
    label: '即梦',
    model: '即梦视频 3.0 Pro（旧接口）',
    docs: 'https://docs.volcengine.com/docs/jimeng-ai/jimeng-ai-video-generation-30-pro-interface-documentation',
    durations: [5, 10],
    ratios: ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9'],
    imageFollowsRatio: true,
    promptLimit: 800,
  },
  ark: {
    label: '火山方舟',
    model: 'Seedance 2.5',
    docs: 'https://console.volcengine.com/ark/region:cn-beijing/docs/video-generation-tutorial',
    durations: Array.from({ length: 27 }, (_, index) => index + 4),
    ratios: ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9'],
    imageFollowsRatio: true,
    promptLimit: 2000,
  },
  wan: {
    label: '通义万相',
    model: 'Wan 2.7',
    docs: 'https://www.alibabacloud.com/help/en/model-studio/video-generate-edit-model',
    durations: Array.from({ length: 14 }, (_, index) => index + 2),
    ratios: ['16:9', '9:16', '1:1', '4:3', '3:4'],
    imageFollowsRatio: true,
    promptLimit: 5000,
  },
  runway: {
    label: 'Runway',
    model: 'Gen-4.5',
    docs: 'https://docs.dev.runwayml.com/api/',
    durations: Array.from({ length: 9 }, (_, index) => index + 2),
    ratios: ['16:9', '9:16'],
    imageFollowsRatio: false,
    promptLimit: 1000,
  },
};

export type VideoProviderId = keyof typeof providers;
type JsonObject = Record<string, unknown>;

export function isVideoProviderId(value: string): value is VideoProviderId {
  return Object.hasOwn(providers, value);
}

function object(value: unknown): JsonObject {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as JsonObject : {};
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function credentials() {
  let config: JsonObject = {};
  const file = path.join(workstationRoot(), 'data', 'secrets', 'video-providers.json');
  try {
    config = object(JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error('无法读取工作站的 video-providers.json，请检查 JSON 格式及权限');
    }
  }
  const jimeng = object(config.jimeng);
  const ark = object(config.ark);
  const wan = object(config.wan);
  const runway = object(config.runway);
  return {
    jimengAccessKey: process.env.JIMENG_ACCESS_KEY_ID?.trim() || text(jimeng.accessKeyId).trim(),
    jimengSecretKey: process.env.JIMENG_SECRET_ACCESS_KEY?.trim() || text(jimeng.secretAccessKey).trim(),
    arkKey: process.env.ARK_API_KEY?.trim() || text(ark.apiKey).trim(),
    wanKey: process.env.DASHSCOPE_API_KEY?.trim() || text(wan.apiKey).trim(),
    wanWorkspace: process.env.DASHSCOPE_WORKSPACE_ID?.trim() || text(wan.workspaceId).trim(),
    wanRegion: process.env.DASHSCOPE_REGION?.trim() || text(wan.region).trim() || 'cn-beijing',
    runwayKey: process.env.RUNWAYML_API_SECRET?.trim() || text(runway.apiKey).trim(),
  };
}

function ready(id: VideoProviderId, keys: ReturnType<typeof credentials>): boolean {
  if (id === 'jimeng') return Boolean(keys.jimengAccessKey && keys.jimengSecretKey);
  if (id === 'ark') return Boolean(keys.arkKey);
  if (id === 'wan') {
    return Boolean(keys.wanKey && /^[a-z0-9-]{1,63}$/.test(keys.wanWorkspace)
      && ['cn-beijing', 'ap-southeast-1'].includes(keys.wanRegion));
  }
  return Boolean(keys.runwayKey);
}

export function videoProviderViews() {
  const keys = credentials();
  return (Object.keys(providers) as VideoProviderId[]).map(id => ({
    id, ...providers[id], configured: ready(id, keys),
  }));
}

function httpsLink(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 8192) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Invalid URL. */ }
  return undefined;
}

function parseInput(id: VideoProviderId, input: unknown) {
  const data = object(input);
  const provider = providers[id];
  const prompt = text(data.prompt).trim();
  const duration = typeof data.duration === 'number' ? data.duration : 5;
  const ratio = text(data.ratio) || '16:9';
  if (!prompt || prompt.length > provider.promptLimit) {
    throw new Error('提示词须为 1–' + provider.promptLimit + ' 个字符');
  }
  if (!provider.durations.includes(duration) || !provider.ratios.includes(ratio)) {
    throw new Error('当前平台不支持所选时长或画幅');
  }
  const mode = data.mode;
  if (mode !== 'text' && mode !== 'image') throw new Error('请选择文生视频或图生视频');
  const source = text(data.image).trim();
  let image = '';
  if (mode === 'image') {
    const match = /^data:image\/(?:jpeg|png);base64,([a-z0-9+/]+={0,2})$/i.exec(source);
    if (match && match[1].length <= Math.ceil(4 * 1024 * 1024 / 3) * 4) {
      image = source;
    } else {
      image = httpsLink(source) ?? '';
    }
    if (!image) throw new Error('首帧须为公网 HTTPS 地址，或不超过 4 MB 的 JPEG/PNG');
  }
  return { prompt, duration, ratio, image, resolution: data.resolution === '1080P' ? '1080P' : '720P' };
}

function sha256(input: string) {
  return createHash('sha256').update(input).digest('hex');
}

function jimengRequest(action: string, data: JsonObject, keys: ReturnType<typeof credentials>) {
  const url = new URL('https://visual.volcengineapi.com/');
  url.searchParams.set('Action', action);
  url.searchParams.set('Version', '2022-08-31');
  const body = JSON.stringify({ req_key: 'jimeng_ti2v_v30_pro', ...data });
  const timestamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const day = timestamp.slice(0, 8);
  const hash = sha256(body);
  const headers = { 'content-type': 'application/json', host: url.host, 'x-content-sha256': hash, 'x-date': timestamp };
  const signed = Object.keys(headers).join(';');
  const canonicalHeaders = Object.entries(headers).map(([key, value]) => key + ':' + value + '\n').join('');
  const canonicalRequest = ['POST', '/', url.searchParams.toString(), canonicalHeaders, signed, hash].join('\n');
  const scope = day + '/cn-north-1/cv/request';
  const signingKey = [day, 'cn-north-1', 'cv', 'request'].reduce(
    (key, item) => createHmac('sha256', key).update(item).digest(),
    Buffer.from(keys.jimengSecretKey),
  );
  const signature = createHmac('sha256', signingKey)
    .update(['HMAC-SHA256', timestamp, scope, sha256(canonicalRequest)].join('\n')).digest('hex');
  return {
    url,
    init: {
      method: 'POST',
      body,
      headers: {
        ...headers,
        authorization: 'HMAC-SHA256 Credential=' + keys.jimengAccessKey + '/' + scope
          + ', SignedHeaders=' + signed + ', Signature=' + signature,
      },
    },
  };
}

function bearer(token: string): Record<string, string> {
  return { authorization: 'Bearer ' + token, 'content-type': 'application/json' };
}

function wanBase(keys: ReturnType<typeof credentials>): string {
  return 'https://' + keys.wanWorkspace + '.' + keys.wanRegion + '.maas.aliyuncs.com/api/v1';
}

const arkTasks = 'https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks';

function providerError(payload: JsonObject, status: number): string {
  const nested = object(payload.error);
  const detail = text(payload.message) || text(payload.error) || text(nested.message) || text(payload.code);
  const requestId = text(payload.request_id);
  return (detail || '平台请求失败（HTTP ' + status + '）').slice(0, 500)
    + (requestId ? ' · 请求 ID ' + requestId.slice(0, 120) : '');
}

async function send(url: string | URL, init: RequestInit, id: VideoProviderId) {
  let response: Response;
  try {
    response = await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(30_000) });
  } catch {
    throw new Error('未收到' + providers[id].label + '响应，请检查网络；若提交超时，先到平台确认任务是否已创建');
  }
  const payload = object(await response.json().catch(() => null));
  if (!response.ok || (id === 'jimeng' && payload.code !== 10000) || (id === 'wan' && payload.code)) {
    throw new Error(providerError(payload, response.status));
  }
  return payload;
}

export type VideoTask = {
  id: string;
  status: 'queued' | 'running' | 'succeeded' | 'failed';
  videoUrl?: string;
  error?: string;
};

export async function submitVideoTask(id: VideoProviderId, raw: unknown): Promise<VideoTask> {
  const input = parseInput(id, raw);
  const keys = credentials();
  if (!ready(id, keys)) throw new Error('请先配置' + providers[id].label + '的工作站凭据');
  let taskId: string;
  if (id === 'jimeng') {
    const request = jimengRequest('CVSync2AsyncSubmitTask', {
      prompt: input.prompt,
      frames: input.duration * 24 + 1,
      ...(input.image.startsWith('data:') ? { binary_data_base64: [input.image.split(',')[1]] }
        : input.image ? { image_urls: [input.image] } : { aspect_ratio: input.ratio }),
    }, keys);
    taskId = text(object((await send(request.url, request.init, id)).data).task_id);
  } else if (id === 'ark') {
    const payload = await send(arkTasks, {
      method: 'POST',
      headers: bearer(keys.arkKey),
      body: JSON.stringify({
        model: 'doubao-seedance-2-5-260628',
        content: [
          { type: 'text', text: input.prompt },
          ...(input.image ? [{ type: 'image_url', image_url: { url: input.image }, role: 'first_frame' }] : []),
        ],
        duration: input.duration,
        ratio: input.image ? 'adaptive' : input.ratio,
        resolution: input.resolution.toLowerCase(),
      }),
    }, id);
    taskId = text(payload.id);
  } else if (id === 'wan') {
    const payload = await send(wanBase(keys) + '/services/aigc/video-generation/video-synthesis', {
      method: 'POST',
      headers: { ...bearer(keys.wanKey), 'X-DashScope-Async': 'enable' },
      body: JSON.stringify({
        model: input.image ? 'wan2.7-i2v-2026-04-25' : 'wan2.7-t2v-2026-06-12',
        input: {
          prompt: input.prompt,
          ...(input.image ? { media: [{ type: 'first_frame', url: input.image }] } : {}),
        },
        parameters: {
          duration: input.duration, resolution: input.resolution,
          ...(!input.image ? { ratio: input.ratio } : {}),
        },
      }),
    }, id);
    taskId = text(object(payload.output).task_id);
  } else {
    const endpoint = input.image ? '/v1/image_to_video' : '/v1/text_to_video';
    const payload = await send('https://api.dev.runwayml.com' + endpoint, {
      method: 'POST',
      headers: { ...bearer(keys.runwayKey), 'X-Runway-Version': '2024-11-06' },
      body: JSON.stringify({
        model: 'gen4.5',
        promptText: input.prompt,
        duration: input.duration,
        ratio: input.ratio === '9:16' ? '720:1280' : '1280:720',
        ...(input.image ? { promptImage: input.image } : {}),
      }),
    }, id);
    taskId = text(payload.id);
  }
  if (!taskId) throw new Error('平台未返回任务 ID，请先确认订单状态');
  return { id: taskId, status: 'queued' };
}

export async function queryVideoTask(id: VideoProviderId, taskId: string): Promise<VideoTask> {
  if (!/^[a-z\d_-]{1,128}$/i.test(taskId)) throw new Error('任务 ID 格式无效');
  const keys = credentials();
  if (!ready(id, keys)) throw new Error('请先配置' + providers[id].label + '的工作站凭据');
  let state: string;
  let url: unknown;
  let error = '';
  if (id === 'jimeng') {
    const request = jimengRequest('CVSync2AsyncGetResult', { task_id: taskId }, keys);
    const data = object((await send(request.url, request.init, id)).data);
    state = text(data.status).toUpperCase();
    url = data.video_url;
  } else if (id === 'ark') {
    const payload = await send(arkTasks + '/' + taskId, { headers: bearer(keys.arkKey) }, id);
    state = text(payload.status).toUpperCase();
    url = object(payload.content).video_url;
    error = text(object(payload.error).message) || text(object(payload.error).code);
  } else if (id === 'wan') {
    const payload = await send(wanBase(keys) + '/tasks/' + taskId, { headers: bearer(keys.wanKey) }, id);
    const output = object(payload.output);
    state = text(output.task_status);
    url = output.video_url;
    error = text(output.message) || text(output.code);
  } else {
    const payload = await send('https://api.dev.runwayml.com/v1/tasks/' + taskId, {
      headers: { ...bearer(keys.runwayKey), 'X-Runway-Version': '2024-11-06' },
    }, id);
    state = text(payload.status);
    url = Array.isArray(payload.output) ? payload.output[0] : undefined;
    error = text(payload.failure) || text(payload.failureCode);
  }
  if (['IN_QUEUE', 'QUEUED', 'PENDING', 'THROTTLED'].includes(state)) return { id: taskId, status: 'queued' };
  if (['GENERATING', 'RUNNING'].includes(state)) return { id: taskId, status: 'running' };
  const videoUrl = httpsLink(url);
  if (['DONE', 'SUCCEEDED'].includes(state) && videoUrl) return { id: taskId, status: 'succeeded', videoUrl };
  return { id: taskId, status: 'failed', error: error.slice(0, 500) || '平台未提供可用视频（' + (state || '未知状态') + '）' };
}
