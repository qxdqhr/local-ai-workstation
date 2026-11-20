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
import { serviceViews } from '@ws/core/services';
import { cancelJobAction, continueJobAction, jobStatus, runServiceAction, submitJob, type ServiceAction } from './actions';

const SERVICE_ACTIONS = new Set(['list', 'start', 'stop', 'open']);
const JOB_ACTIONS = new Set(['start', 'status', 'cancel', 'log', 'continue']);
const COMIC_ACTIONS = new Set(['list', 'detail', 'gen', 'compose', 'validate', 'export', 'models', 'models-use', 'loras', 'animate']);
const SCRIPT_ACTIONS = new Set(['list', 'detail', 'create', 'save', 'confirm']);
const DUB_ACTIONS = new Set(['list', 'detail', 'bind', 'unbind', 'preview', 'export', 'job']);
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
      '操作漫画项目。action=list 列项目；detail 读一部的分格与成品；validate 做契约校验；gen 逐格出图；compose 拼页；export 导出成品 zip 并返回落盘路径；animate 用 2.5D 运镜把分格图做成动态 mp4（纯 CPU，不占 ComfyUI）。models 列出底模；models-use 把词库默认版本改成 id；loras 列出 LoRA 与问题。gen / compose 会占 GPU，调用前先 validate。',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: ['list', 'detail', 'gen', 'compose', 'validate', 'export', 'models', 'models-use', 'loras', 'animate'],
        },
        project: { type: 'string', description: '项目目录名。除 list、models、models-use、loras 外必填' },
        id: { type: 'string', description: 'models-use 要设成默认的底模版本 id' },
        run: { type: 'string', description: '变体组名。省略表示基准项目；detail / export / animate 都按它取对应的组' },
        only: { type: 'array', items: { type: 'string' }, description: 'gen 时只出这些格' },
        force: { type: 'boolean' },
        panels: {
          description: 'export 时为 boolean（连分格原图）；animate 时为 string[]（只处理这些格）',
        },
        spec: { type: 'boolean', description: 'export 时连 comic.json 等规格文件' },
        seconds: { type: 'number', description: 'animate：每格时长，默认 2.6' },
        fps: { type: 'number', description: 'animate：帧率，默认 24' },
        strength: { type: 'number', description: 'animate：视差幅度，默认 30' },
        zoom: { type: 'number', description: 'animate：推镜，默认 1.055' },
        transition: { type: 'number', description: 'animate：交叉溶解秒数，默认 0.5；0=硬切' },
        audio: {
          type: 'string',
          enum: ['reuse', 'tts', 'none'],
          description: 'animate：reuse=用 dub/lines 已有配音；tts=缺则走有声漫画合成；none=无声',
        },
        gap: { type: 'number', description: 'animate：同一格多句间隔秒数，默认 0.15' },
        overflow: {
          type: 'string',
          enum: ['trim', 'extend', 'speed'],
          description: 'animate：音频比视频长时 trim 截断 / extend 拉长画面 / speed 加速（≤1.15×）',
        },
        subtitle: {
          type: 'string',
          enum: ['dub', 'none'],
          description: 'animate：dub=烧有声漫画同款字幕；none=不烧',
        },
        showSpeaker: { type: 'boolean', description: 'animate：字幕是否带「说话人：」前缀，默认 true' },
        interp: {
          type: 'string',
          enum: ['none', 'blend', 'mci'],
          description: 'animate：补帧模式，none=不补；blend=两帧混合（快，有重影）；mci=运动补偿（慢，更顺）',
        },
        interpFps: { type: 'number', description: 'animate：补帧目标帧率，默认 60（fps 仍是运镜源帧率）' },
        motion: {
          type: 'string',
          enum: ['push', 'left', 'right', 'tilt-up', 'tilt-down', 'breathe', 'still'],
          description: 'animate：运镜预设，默认 push',
        },
        ease: {
          type: 'string',
          enum: ['smooth', 'linear', 'out', 'in'],
          description: 'animate：缓动，默认 smooth',
        },
        dof: { type: 'number', description: 'animate：景深虚化 0–1，默认 0.5' },
        handheld: { type: 'number', description: 'animate：手持微抖 0–1，默认 0' },
        bgm: {
          type: 'object',
          additionalProperties: true,
          description:
            'animate：背景音乐 { mode:"file", file:"曲名.mp3", volume:0.25, loop:true, fadeIn:1, fadeOut:2, duck:true }；曲目放在 D:\\Local_AI\\media\\bgm',
        },
        panelOverrides: {
          type: 'object',
          additionalProperties: true,
          description: 'animate：按格覆盖 seconds/strength/zoom/motion/ease/dof/handheld',
        },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => textResult(value),
    },
    async execute(args: Record<string, unknown>) {
      const action = String(args?.action ?? '');
      if (!COMIC_ACTIONS.has(action)) {
        return reject('action 必须是 list、detail、gen、compose、validate、export、models、models-use、loras 或 animate');
      }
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
      if (action === 'animate') {
        const panels = Array.isArray(args.panels)
          ? args.panels.map(String)
          : Array.isArray(args.only)
            ? args.only.map(String)
            : [];
        const body: Record<string, unknown> = { type: 'animate', project, run, panels };
        for (const key of [
          'seconds',
          'fps',
          'strength',
          'zoom',
          'transition',
          'panelOverrides',
          'audio',
          'gap',
          'overflow',
          'subtitle',
          'showSpeaker',
          'interp',
          'interpFps',
          'motion',
          'ease',
          'dof',
          'handheld',
          'bgm',
        ] as const) {
          if (args[key] !== undefined) body[key] = args[key];
        }
        return (await submitJob(body)).body;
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

