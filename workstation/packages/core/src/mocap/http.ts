import { mocapStatus, runInstallCheck, startMocap, stopMocap } from './service.ts';
import type { MocapStatus } from './types.ts';

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** GET /mocap —— 服务状态 + 安装检查摘要。 */
export async function mocapGet(): Promise<Response> {
  try {
    const data: MocapStatus = await mocapStatus();
    return json({ ok: true, data });
  } catch (error) {
    return json({ ok: false, error: messageOf(error) }, 500);
  }
}

/** POST /mocap/check —— 强制重跑 check_install.py。 */
export async function mocapCheckPost(): Promise<Response> {
  try {
    const install = await runInstallCheck(true);
    const status = await mocapStatus();
    return json({ ok: true, install, status });
  } catch (error) {
    return json({ ok: false, error: messageOf(error) }, 500);
  }
}

/** POST /mocap/start */
export async function mocapStartPost(): Promise<Response> {
  try {
    const status = await startMocap();
    return json({ ok: true, status });
  } catch (error) {
    return json({ ok: false, error: messageOf(error) }, 409);
  }
}

/** POST /mocap/stop */
export async function mocapStopPost(): Promise<Response> {
  try {
    const status = await stopMocap();
    return json({ ok: true, status });
  } catch (error) {
    return json({ ok: false, error: messageOf(error) }, 409);
  }
}