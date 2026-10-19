/**
 * `ws_service` / `ws_job`。
 *
 * 不依赖 `@deepseek-ai/dsh-tools` 的 `defineTool`：宿主没有把这个包暴露成可 import 的模块。
 * 直接交给 `ctx.tools.register` 的是 JSON Schema，参数在 execute 里自己校验。
 * 显卡被占不抛异常，而是返回 `{ ok: false, code: 'gpu_busy', blocker }`，
 * 这样模型拿到的是可继续操作的结构，而不是一句被包进 isError 的文本。
 */

import {
  comicCollectionGet,
  comicDetailGet,
  comicExportGet,
  comicJobsPost,
} from '@ws/core/comic/http';
import { lorasGet } from '@ws/core/comic/loras-http';
import { modelsGet, modelsPost } from '@ws/core/comic/models-http';
import {
  scriptCollectionGet,
  scriptCollectionPost,
  scriptDetailGet,
  scriptDetailPost,
} from '@ws/core/script/http';
import {
  dubCollectionGet,
  dubExportPost,
  dubJobGet,
  dubPreviewPost,
  dubProjectGet,
  dubProjectPost,
} from '@ws/core/dub/http';
import {
  live2dCollectionGet,
  live2dCollectionPost,
  live2dJobGet,
  live2dProjectGet,
  live2dProjectPost,
} from '@ws/core/live2d/http';
import { serviceViews } from '@ws/core/services';
import { cancelJobAction, continueJobAction, jobStatus, runServiceAction, submitJob, type ServiceAction } from './actions';

const SERVICE_ACTIONS = new Set(['list', 'start', 'stop', 'open']);
const JOB_ACTIONS = new Set(['start', 'status', 'cancel', 'log', 'continue']);
const COMIC_ACTIONS = new Set(['list', 'detail', 'gen', 'compose', 'validate', 'export', 'models', 'models-use', 'loras']);
const SCRIPT_ACTIONS = new Set(['list', 'detail', 'create', 'save', 'confirm']);
const DUB_ACTIONS = new Set(['list', 'detail', 'bind', 'unbind', 'preview', 'export', 'job']);
const LIVE2D_ACTIONS = new Set(['list', 'detail', 'create', 'update', 'generate', 'export', 'cancel', 'job']);
const ASSET_BASE = '/dsh-local/ws/comic';

function textResult(value: unknown) {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
}

function reject(error: string) {
  return { ok: false, error };
}

export function wsServiceTool() {
  return {
    name: 'ws_service',
    description:
      '管理本机 GPU 服务（ComfyUI、IndexTTS、RVC、UVR5、GPT-SoVITS）。action=list 列出端口与是否在听；start 启动；stop 停止（含不是本插件启动的进程）；open 启动并钉住 GPU，返回页面地址。显卡被占时返回 code=gpu_busy 与 blocker，先 stop 那个服务再重试。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: ['list', 'start', 'stop', 'open'],
          description: 'list 不需要 id；其余动作需要 id',
        },
        id: {
          type: 'string',
          description: 'comfyui | indextts | indextts-worker | rvc | uvr | gptsovits',
        },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => textResult(value),
    },
    async execute(args: { action?: string; id?: string }) {
      const action = args?.action ?? '';
      if (!SERVICE_ACTIONS.has(action)) return reject('action 必须是 list、start、stop 或 open');
      if (action === 'list') return { ok: true, services: await serviceViews() };
      if (!args.id) return reject('start / stop / open 需要 id');
      const result = await runServiceAction(args.id, action as ServiceAction);
      return result.body;
    },
  };
}

export function wsJobTool() {
  return {
    name: 'ws_job',
    description:
      '提交或查看通用作业（文生图 image、念稿 tts、角色构建 character）。action=start 提交并进入队列；status 看状态；log 看日志尾部；cancel 取消排队或正在跑的作业；continue 在角色试听后继续训练。建模（model）需要上传图片，这一版工具不接受。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: ['start', 'status', 'cancel', 'log', 'continue'],
        },
        id: { type: 'string', description: 'status / log / cancel / continue 必填' },
        type: { type: 'string', enum: ['image', 'tts', 'character', 'model'], description: 'start 必填' },
        image: { type: 'string', description: '建模用的本地图片绝对路径' },
        faces: { type: 'number', description: '建模面数，默认 16000，范围 500–20000' },
        positive: { type: 'string', description: '文生图正向提示词' },
        negative: { type: 'string' },
        seed: { description: '数字，或空字符串表示随机' },
        width: { type: 'number' },
        height: { type: 'number' },
        character: { type: 'string', description: '念稿或角色构建的角色名' },
        text: { type: 'string', description: '念稿文稿' },
        lang: { type: 'string', enum: ['ZH', 'JA'] },
        sources: {
          type: 'array',
          items: { type: 'string' },
          description: '角色构建的本地音视频绝对路径',
        },
        uvr: { type: 'string' },
        f0Lo: { type: 'number' },
        f0Hi: { type: 'number' },
        keep: { type: 'array', items: { type: 'string' }, description: 'continue：留下的片段名' },
        restore: { type: 'array', items: { type: 'string' }, description: 'continue：从音高不符里捞回的片段名' },
        ref: { type: 'string', description: 'continue：参考音片段名，可省略' },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => textResult(value),
    },
    async execute(args: Record<string, unknown>) {
      const action = String(args?.action ?? '');
      if (!JOB_ACTIONS.has(action)) return reject('action 必须是 start、status、cancel、log 或 continue');
      const id = typeof args.id === 'string' ? args.id : '';
      if (action === 'status' || action === 'log') {
        if (!id) return reject(`${action} 需要 id`);
        return jobStatus(id).body;
      }
      if (action === 'cancel') {
        if (!id) return reject('cancel 需要 id');
        return (await cancelJobAction(id)).body;
      }
      if (action === 'continue') {
        if (!id) return reject('continue 需要 id');
        const result = await continueJobAction(id, {
          keep: Array.isArray(args.keep) ? args.keep.map(String) : [],
          restore: Array.isArray(args.restore) ? args.restore.map(String) : [],
          ref: typeof args.ref === 'string' ? args.ref : null,
        });
        return result.body;
      }
      const type = String(args.type ?? '');
      if (!type) return reject('start 需要 type');
      const body: Record<string, unknown> = { type };
      for (const key of ['positive', 'negative', 'seed', 'width', 'height', 'character', 'text', 'lang', 'sources', 'uvr', 'f0Lo', 'f0Hi', 'image', 'faces']) {
        if (args[key] !== undefined) body[key] = args[key];
      }
      return (await submitJob(body)).body;
    },
  };
}

export function wsComicTool() {
  return {
    name: 'ws_comic',
    description:
      '操作漫画项目。action=list 列项目；detail 读一部的分格与成品；validate 做契约校验；gen 逐格出图；compose 拼页；export 导出成品 zip 并返回落盘路径。models 列出底模；models-use 把词库默认版本改成 id；loras 列出 LoRA 与问题。gen / compose 会占 GPU，调用前先 validate。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['list', 'detail', 'gen', 'compose', 'validate', 'export', 'models', 'models-use', 'loras'] },
        project: { type: 'string', description: '项目目录名。除 list、models、models-use、loras 外必填' },
        id: { type: 'string', description: 'models-use 要设成默认的底模版本 id' },
        run: { type: 'string', description: '变体组名。省略表示基准项目' },
        only: { type: 'array', items: { type: 'string' }, description: 'gen 时只出这些格' },
        force: { type: 'boolean' },
        panels: { type: 'boolean', description: 'export 时连分格原图' },
        spec: { type: 'boolean', description: 'export 时连 comic.json 等规格文件' },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => textResult(value),
    },
    async execute(args: Record<string, unknown>) {
      const action = String(args?.action ?? '');
      if (!COMIC_ACTIONS.has(action)) return reject('action 必须是 list、detail、gen、compose、validate、export、models、models-use 或 loras');
      if (action === 'list') return (await comicCollectionGet()).json();
      if (action === 'models') return modelsGet().json();
      if (action === 'loras') return lorasGet().json();
      if (action === 'models-use') {
        const id = String(args.id ?? '');
        if (!id) return reject('models-use 需要 id');
        const response = await modelsPost(new Request('http://127.0.0.1/models', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'use', id }),
        }));
        const body = await response.json();
        return response.ok ? body : { ok: false, ...body };
      }
      const project = String(args.project ?? '');
      if (!project) return reject(`${action} 需要 project`);
      const run = args.run == null || args.run === '' ? null : String(args.run);
      const query = run ? `?run=${encodeURIComponent(run)}` : '';
      if (action === 'detail') {
        const response = await comicDetailGet(new Request(`http://127.0.0.1/comic/${encodeURIComponent(project)}/detail${query}`), project, ASSET_BASE);
        return response.json();
      }
      if (action === 'validate' || action === 'gen' || action === 'compose') {
        const response = await comicJobsPost(
          new Request('http://127.0.0.1/comic/jobs', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              project,
              run,
              action: action === 'gen' ? 'generate' : action === 'compose' ? 'compose' : 'validate',
              only: Array.isArray(args.only) ? args.only : [],
              force: Boolean(args.force),
            }),
          }),
        );
        const body = await response.json();
        return response.ok ? body : { ok: false, ...body };
      }
      const exportQuery = `${query}${query ? '&' : '?'}${args.panels ? 'panels=1&' : ''}${args.spec ? 'spec=1' : ''}`;
      const response = await comicExportGet(
        new Request(`http://127.0.0.1/comic/${encodeURIComponent(project)}/export${exportQuery}`),
        project,
      );
      if (!response.ok) return { ok: false, ...(await response.json()) };
      return {
        ok: true,
        pages: Number(response.headers.get('x-export-pages') ?? 0),
        bytes: Number(response.headers.get('x-export-bytes') ?? 0),
        recomposed: response.headers.get('x-export-recomposed') === '1',
      };
    },
  };
}

export function wsScriptTool() {
  return {
    name: 'ws_script',
    description:
      '操作漫画脚本（写稿阶段的 script.json）。action=list 列脚本；detail 读一份；create 新建；save 存草稿；confirm 确认某一步（theme / outline / plot / prompts）。不出图，也不写漫画对白——那是 ws_comic 的事。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['list', 'detail', 'create', 'save', 'confirm'] },
        name: { type: 'string', description: '脚本目录名；除 list 外必填' },
        step: { type: 'string', enum: ['theme', 'outline', 'plot', 'prompts'], description: 'confirm 必填' },
        draft: { type: 'object', additionalProperties: true, description: 'save / confirm 的草稿对象' },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => textResult(value),
    },
    async execute(args: Record<string, unknown>) {
      const action = String(args?.action ?? '');
      if (!SCRIPT_ACTIONS.has(action)) return reject('action 必须是 list、detail、create、save 或 confirm');
      if (action === 'list') return (await scriptCollectionGet()).json();

      const name = String(args.name ?? '');
      if (!name) return reject(`${action} 需要 name`);
      if (action === 'detail') return (await scriptDetailGet(name)).json();

      const headers = { 'content-type': 'application/json' };
      if (action === 'create') {
        const response = await scriptCollectionPost(
          new Request('http://127.0.0.1/script', {
            method: 'POST',
            headers,
            body: JSON.stringify({ action: 'create', name }),
          }),
        );
        const payload = await response.json();
        return response.ok ? payload : { ok: false, ...payload };
      }

      const step = String(args.step ?? '');
      if (action === 'confirm' && !step) return reject('confirm 需要 step');
      const body =
        action === 'save'
          ? { action: 'save', draft: args.draft ?? {} }
          : { action: 'confirm', step, draft: args.draft ?? {} };
      const response = await scriptDetailPost(
        new Request(`http://127.0.0.1/script/${encodeURIComponent(name)}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        }),
        name,
      );
      const payload = await response.json();
      return response.ok ? payload : { ok: false, ...payload };
    },
  };
}

export function wsDubTool() {
  return {
    name: 'ws_dub',
    description:
      '操作有声漫画。action=list 看说话人/权重/可配音项目；detail 看一部项目的绑定；bind/unbind 给某格某条气泡指定或清除说话人；preview 试听一条；export 出整片（mode=bubble|subtitle）；job 查作业。preview/export 会占 GPU。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['list', 'detail', 'bind', 'unbind', 'preview', 'export', 'job'] },
        name: { type: 'string', description: '漫画项目名；list 与 job 外必填' },
        panel: { type: 'string', description: '格子 id，例如 p01' },
        index: { type: 'number', description: '该格第几条气泡，从 0 起' },
        speaker: { type: 'string', description: 'bind 的说话人 id' },
        tone: { type: 'string', description: 'bind 可选的语气标记' },
        mode: { type: 'string', enum: ['bubble', 'subtitle'], description: 'export 的画面样式' },
        job: { type: 'string', description: 'job 的作业 id' },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => textResult(value),
    },
    async execute(args: Record<string, unknown>) {
      const action = String(args?.action ?? '');
      if (!DUB_ACTIONS.has(action)) return reject('action 必须是 list、detail、bind、unbind、preview、export 或 job');

      if (action === 'list') return (await dubCollectionGet()).json();
      if (action === 'job') {
        const id = String(args.job ?? '');
        if (!id) return reject('job 需要 job id');
        return (await dubJobGet(id)).json();
      }

      const name = String(args.name ?? '');
      if (!name) return reject(`${action} 需要 name`);
      const headers = { 'content-type': 'application/json' };
      const post = (path: string, payload: Record<string, unknown>) =>
        new Request(`http://127.0.0.1/dub${path}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
      const encoded = encodeURIComponent(name);

      if (action === 'detail') return (await dubProjectGet(name)).json();

      if (action === 'bind' || action === 'unbind') {
        const panel = String(args.panel ?? '');
        const index = Number(args.index);
        if (!panel || !Number.isInteger(index)) return reject('bind/unbind 需要 panel 与 index');
        const payload: Record<string, unknown> = { panel, index };
        if (action === 'bind') {
          const speaker = String(args.speaker ?? '');
          if (!speaker) return reject('bind 需要 speaker');
          payload.speaker = speaker;
          if (args.tone !== undefined) payload.tone = String(args.tone);
        }
        const response = await dubProjectPost(await post(`/${encoded}`, payload), name);
        const body = await response.json();
        return response.ok ? body : { ok: false, ...body };
      }

      if (action === 'preview') {
        const panel = String(args.panel ?? '');
        const index = Number(args.index);
        if (!panel || !Number.isInteger(index)) return reject('preview 需要 panel 与 index');
        const response = await dubPreviewPost(await post(`/${encoded}/preview`, { panel, index }), name);
        const body = await response.json();
        return response.ok ? body : { ok: false, ...body };
      }

      const mode = String(args.mode ?? '');
      if (mode !== 'bubble' && mode !== 'subtitle') return reject('export 的 mode 只能是 bubble 或 subtitle');
      const response = await dubExportPost(await post(`/${encoded}/export`, { mode }), name);
      const body = await response.json();
      return response.ok ? body : { ok: false, ...body };
    },
  };
}

export function wsLive2dTool() {
  return {
    name: 'ws_live2d',
    description:
      '操作 Live2D 项目。action=list 看项目和预设；detail 看一部；create 新建；update 改设定；generate 出图层；export 导出；cancel 取消项目上的作业；job 查作业。不上传参考图和图层。已有作业在跑时返回 code=busy，不抛异常。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: ['list', 'detail', 'create', 'update', 'generate', 'export', 'cancel', 'job'],
        },
        name: { type: 'string', description: '项目名。list 与 job 以外必填' },
        title: { type: 'string' },
        prompt: { type: 'string' },
        negative: { type: 'string' },
        preset: { type: 'string' },
        seed: { type: 'number' },
        confirmed: { type: 'boolean' },
        denoise: { type: 'object', additionalProperties: { type: 'number' } },
        only: { type: 'array', items: { type: 'string' }, description: 'generate/export 只处理这些图层' },
        force: { type: 'boolean' },
        job: { type: 'string', description: 'job 的作业 id，或 cancel 要取消的作业 id' },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => textResult(value),
    },
    async execute(args: Record<string, unknown>) {
      const action = String(args?.action ?? '');
      if (!LIVE2D_ACTIONS.has(action)) {
        return reject('action 必须是 list、detail、create、update、generate、export、cancel 或 job');
      }
      if (action === 'list') return (await live2dCollectionGet()).json();
      if (action === 'job') {
        const id = String(args.job ?? '');
        if (!id) return reject('job 需要 job id');
        return (await live2dJobGet(id)).json();
      }

      const headers = { 'content-type': 'application/json' };
      if (action === 'create') {
        const name = String(args.name ?? '');
        if (!name) return reject('create 需要 name');
        const response = await live2dCollectionPost(
          new Request('http://127.0.0.1/live2d', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              action: 'create',
              name,
              title: args.title,
              prompt: args.prompt ?? '',
              preset: args.preset,
              seed: args.seed,
            }),
          }),
        );
        const payload = await response.json();
        return response.ok ? payload : { ok: false, ...payload };
      }

      const name = String(args.name ?? '');
      if (!name) return reject(`${action} 需要 name`);
      if (action === 'detail') return (await live2dProjectGet(name)).json();
      const payload: Record<string, unknown> = { action };
      if (action === 'update') {
        if (args.title !== undefined) payload.title = args.title;
        if (args.prompt !== undefined) payload.prompt = args.prompt;
        if (args.negative !== undefined) payload.negative = args.negative;
        if (args.seed !== undefined) payload.seed = args.seed;
        if (args.confirmed !== undefined) payload.confirmed = args.confirmed;
        if (args.denoise !== undefined) payload.denoise = args.denoise;
      } else if (action === 'generate' || action === 'export') {
        payload.only = Array.isArray(args.only) ? args.only : [];
        payload.force = Boolean(args.force);
      } else if (action === 'cancel') {
        const id = String(args.job ?? '');
        if (!id) return reject('cancel 需要 job id');
        payload.jobId = id;
      }
      const response = await live2dProjectPost(
        new Request(`http://127.0.0.1/live2d/${encodeURIComponent(name)}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        }),
        name,
      );
      const body = (await response.json()) as { error?: string };
      if (response.status === 409) return { ok: false, code: 'busy', error: body.error ?? '已有作业在跑' };
      return response.ok ? body : { ok: false, ...body };
    },
  };
}
