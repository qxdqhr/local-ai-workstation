/**
 * 漫画脚本的 HTTP 面。
 *
 * 与漫画一样，把 Next 路由里的业务搬到 core，两个壳共用：Next 的
 * `/api/script/*` 与插件的 `/dsh-local/ws/script/*` 都调这里。
 *
 * 语义直接照搬原路由，包括错误码：`ScriptError` → 400/404，其余 → 500。
 */

import { ScriptError, type ScriptStep } from './logic.ts';
import { confirmStep, createScript, listScripts, loadScript, saveDraft, scriptOptions } from './disk.ts';

const STEPS = new Set<ScriptStep>(['theme', 'outline', 'plot', 'prompts']);

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function statusOf(error: unknown, fallback: number): number {
  return error instanceof ScriptError ? fallback : 500;
}

/** GET /script —— 列表 + 新建时可选的题材/角色。 */
export function scriptCollectionGet(): Response {
  try {
    return json({ scripts: listScripts(), options: scriptOptions() });
  } catch (error) {
    return json({ error: messageOf(error) }, 500);
  }
}

/** POST /script —— 只接受 `{ action: 'create', name }`。 */
export async function scriptCollectionPost(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (body.action !== 'create') return json({ error: '未知操作' }, 400);
    const created = createScript(String(body.name ?? ''));
    return json({ ...created, scripts: listScripts() });
  } catch (error) {
    return json({ error: messageOf(error) }, statusOf(error, 400));
  }
}

/** GET /script/<name> —— 单份脚本。 */
export function scriptDetailGet(name: string): Response {
  try {
    return json(loadScript(name));
  } catch (error) {
    return json({ error: messageOf(error) }, statusOf(error, 404));
  }
}

/** POST /script/<name> —— `save` 存草稿，`confirm` 确认某一步。 */
export async function scriptDetailPost(request: Request, name: string): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? '');
    if (action === 'save') {
      const script = saveDraft(name, body.draft);
      return json({ script, handedOff: loadScript(name).handedOff });
    }
    if (action === 'confirm') {
      const step = String(body.step ?? '') as ScriptStep;
      if (!STEPS.has(step)) throw new ScriptError('未知的确认步骤');
      const script = confirmStep(name, step, body.draft);
      return json({ script, handedOff: loadScript(name).handedOff });
    }
    throw new ScriptError('未知操作');
  } catch (error) {
    // 校验失败时 script 可能已经落盘（ScriptError.saved），要把当时的状态带回去。
    const saved = error instanceof ScriptError && error.saved;
    let script = null;
    let handedOff = false;
    if (saved) {
      try {
        const loaded = loadScript(name);
        script = loaded.script;
        handedOff = loaded.handedOff;
      } catch {
        script = null;
      }
    }
    return json({ error: messageOf(error), script, handedOff }, statusOf(error, 400));
  }
}
