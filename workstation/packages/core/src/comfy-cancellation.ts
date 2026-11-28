/** A signal is the task owner. Never use ComfyUI's global interrupt endpoint. */
export interface OwnedPrompt { promptId: string; baseUrl: string }
const prompts = new WeakMap<AbortSignal, OwnedPrompt[]>();
const cleanups = new WeakMap<AbortSignal, Promise<void>>();

export class ComfyExecutionUnknown extends Error {
  constructor(message: string) { super(`ComfyUI 执行状态未知：${message}。请检查原页面队列后再重试。`); }
}

export async function submitRequest(baseUrl: string, body: string): Promise<Response> {
  try {
    return await fetch(`${baseUrl}/prompt`, {
      method: 'POST', headers: {'Content-Type':'application/json'}, body,
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    throw new ComfyExecutionUnknown(`提交响应丢失，无法取得 promptId (${String(error)})`);
  }
}

export function rememberPrompt(signal: AbortSignal | undefined, promptId: string, baseUrl: string) {
  if (!signal) return;
  const owned = prompts.get(signal) ?? [];
  owned.push({promptId, baseUrl});
  prompts.set(signal, owned);
}

export function ownedPrompts(signal: AbortSignal): OwnedPrompt[] {
  return [...(prompts.get(signal) ?? [])];
}

export function cancelOwnedPrompts(signal: AbortSignal): Promise<void> {
  const previous = cleanups.get(signal);
  if (previous) return previous;
  const cleanup = (async () => {
    for (const {promptId, baseUrl} of ownedPrompts(signal)) {
      const request = async (suffix: string, init?: RequestInit) => {
        const res = await fetch(`${baseUrl}${suffix}`, {...init, signal: AbortSignal.timeout(5000)});
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res;
      };
      try {
        // Delete only this task's pending prompt. Running prompts drain naturally:
        // the server's global interrupt cannot safely target a single owner.
        await request('/queue', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({delete:[promptId]})});
        const deadline = Date.now() + 30000;
        while (true) {
          const queue = await (await request('/queue')).json() as {queue_running?: unknown[][]; queue_pending?: unknown[][]};
          if (!Array.isArray(queue.queue_running) || !Array.isArray(queue.queue_pending)) throw new Error('队列响应不完整');
          if (![...queue.queue_running, ...queue.queue_pending].some(row => row[1] === promptId)) break;
          if (Date.now() >= deadline) throw new Error(`任务 ${promptId} 仍在执行`);
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      } catch (error) {
        throw new ComfyExecutionUnknown(`${promptId}: ${error instanceof Error ? error.message : error}`);
      }
    }
  })();
  cleanups.set(signal, cleanup);
  return cleanup;
}

export async function observeComfy<T>(signal: AbortSignal | undefined, operation: () => Promise<T>): Promise<T> {
  try {
    signal?.throwIfAborted();
    const result = await operation();
    signal?.throwIfAborted();
    return result;
  } catch (error) {
    if (error instanceof ComfyExecutionUnknown) throw error;
    if (signal?.aborted) {
      await cancelOwnedPrompts(signal);
      throw new DOMException('已取消', 'AbortError');
    }
    throw error;
  }
}
