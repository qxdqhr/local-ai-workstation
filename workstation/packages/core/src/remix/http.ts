import { remixEnvStatus } from './env.ts';
import { openRemixProject } from './launcher.ts';

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  return (await request.json().catch(() => ({}))) as Record<string, unknown>;
}

/** GET /remix —— 环境自检 + 工程列表 + 速查指南。 */
export function remixGet(): Response {
  try {
    return json({ ok: true, data: remixEnvStatus() });
  } catch (error) {
    return json({ ok: false, error: messageOf(error) }, 500);
  }
}

/** POST /remix/open —— 用 REAPER 打开 .rpp。 */
export async function remixOpenPost(request: Request): Promise<Response> {
  try {
    const body = await bodyOf(request);
    const result = openRemixProject(String(body.path ?? body.project ?? ''));
    return json({ ok: true, path: result.path, data: remixEnvStatus() });
  } catch (error) {
    return json({ ok: false, error: messageOf(error) }, 400);
  }
}