/**
 * 角色列表。只读 voices 目录，不碰作业队列。
 */

import { listVoices } from "./voices.ts";

/** GET /voices —— `{ voices: listVoices() }`。 */
export function voicesGet(): Response {
  return Response.json({ voices: listVoices() });
}
