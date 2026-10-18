/**
 * `ws_service` / `ws_job`。
 *
 * 不依赖 `@deepseek-ai/dsh-tools` 的 `defineTool`：宿主没有把这个包暴露成可 import 的模块。
 * 直接交给 `ctx.tools.register` 的是 JSON Schema，参数在 execute 里自己校验。
 * 显卡被占不抛异常，而是返回 `{ ok: false, code: 'gpu_busy', blocker }`，
 * 这样模型拿到的是可继续操作的结构，而不是一句被包进 isError 的文本。
 */

import { serviceViews } from '@ws/core/services';
import { cancelJobAction, continueJobAction, jobStatus, runServiceAction, submitJob, type ServiceAction } from './actions';

const SERVICE_ACTIONS = new Set(['list', 'start', 'stop', 'open']);
const JOB_ACTIONS = new Set(['start', 'status', 'cancel', 'log', 'continue']);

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
        type: { type: 'string', enum: ['image', 'tts', 'character'], description: 'start 必填' },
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
      for (const key of ['positive', 'negative', 'seed', 'width', 'height', 'character', 'text', 'lang', 'sources', 'uvr', 'f0Lo', 'f0Hi']) {
        if (args[key] !== undefined) body[key] = args[key];
      }
      return (await submitJob(body)).body;
    },
  };
}
