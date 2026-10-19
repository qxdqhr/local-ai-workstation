/**
 * 顶层 /models。不要挂在 /comic/ 下，否则会被当成名为 models 的项目。
 */

import { checkModels, currentDefaultModelVersion, listModelManifests, modelFiles, readModelManifest } from "./models.ts";
import { COMIC_PATHS } from "./paths.ts";
import { writePromptLib } from "./spec.ts";
import fs from "node:fs";

export interface ModelsPayload {
  current: string;
  items: Array<ReturnType<typeof listModelManifests>[number] & { files: ReturnType<typeof modelFiles> }>;
  issues: ReturnType<typeof checkModels>;
}

export function modelsPayload(): ModelsPayload {
  return {
    current: currentDefaultModelVersion(),
    items: listModelManifests().map((item) => ({ ...item, files: modelFiles(item) })),
    issues: checkModels(),
  };
}

export function modelsGet(): Response {
  return Response.json(modelsPayload());
}

export async function modelsPost(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "请求体不是 JSON" }, { status: 400 });
  }
  const record = body && typeof body === "object" ? (body as { action?: unknown; id?: unknown }) : {};
  if (record.action !== "use" || typeof record.id !== "string" || !record.id) {
    return Response.json({ ok: false, error: "需要 { action: 'use', id }" }, { status: 400 });
  }
  try {
    readModelManifest(record.id);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ ok: false, error: message }, { status: 404 });
  }
  const raw = JSON.parse(fs.readFileSync(COMIC_PATHS.promptLib, "utf8")) as {
    model?: { _note?: unknown; version?: string };
  };
  const note = typeof raw.model?._note === "string" ? raw.model._note : undefined;
  raw.model = note ? { version: record.id, _note: note } : { version: record.id };
  writePromptLib(raw);
  return Response.json(modelsPayload());
}
