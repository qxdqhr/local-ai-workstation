/**
 * 云端 ComfyUI 客户端。
 *
 * 只做四件事：探活、传图、提交工作流、等结果。
 * 不依赖远端装任何插件 —— 全部走 ComfyUI 自带的 HTTP API。
 */

export interface CloudResult {
  promptId: string;
  filename: string;
  subfolder: string;
  type: string;
}

function base(url: string): string {
  return url.replace(/\/+$/, "");
}

export async function cloudHealth(url: string): Promise<{ ok: boolean; detail: string }> {
  try {
    const response = await fetch(`${base(url)}/system_stats`, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return { ok: false, detail: `HTTP ${response.status}` };
    const body = (await response.json()) as { system?: { comfyui_version?: string }; devices?: Array<{ name?: string; vram_total?: number }> };
    const device = body.devices?.[0];
    const vram = device?.vram_total ? `${Math.round(device.vram_total / 1024 ** 3)} GB` : "?";
    return {
      ok: true,
      detail: `ComfyUI ${body.system?.comfyui_version ?? "?"} · ${device?.name ?? "?"} · ${vram}`,
    };
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : String(error) };
  }
}

/** 把一张图传到远端的 input 目录，返回远端文件名。 */
export async function uploadImage(url: string, data: Buffer, filename: string): Promise<string> {
  const form = new FormData();
  form.append("image", new Blob([new Uint8Array(data)], { type: "image/png" }), filename);
  form.append("overwrite", "true");
  const response = await fetch(`${base(url)}/upload/image`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok) throw new Error(`上传图片失败：HTTP ${response.status}`);
  const body = (await response.json()) as { name?: string; subfolder?: string };
  if (!body.name) throw new Error("上传图片失败：远端没返回文件名");
  return body.subfolder ? `${body.subfolder}/${body.name}` : body.name;
}

export async function submitPrompt(url: string, graph: Record<string, unknown>): Promise<string> {
  const response = await fetch(`${base(url)}/prompt`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt: graph, client_id: "local-ai-workstation" }),
    signal: AbortSignal.timeout(60000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`提交失败：HTTP ${response.status} ${text.slice(0, 400)}`);
  const body = JSON.parse(text) as { prompt_id?: string; error?: unknown };
  if (!body.prompt_id) throw new Error(`提交失败：${JSON.stringify(body).slice(0, 400)}`);
  return body.prompt_id;
}

export interface CloudProgress {
  status: "running" | "succeeded" | "failed";
  queued?: number;
  running?: number;
  error?: string;
  outputs?: CloudResult[];
}

/** 轮询一次 /history，返回当前状态；未完成时带着队列长度。 */
export async function pollPrompt(url: string, promptId: string): Promise<CloudProgress> {
  const response = await fetch(`${base(url)}/history/${encodeURIComponent(promptId)}`, {
    signal: AbortSignal.timeout(20000),
  });
  if (response.ok) {
    const body = (await response.json()) as Record<string, unknown>;
    const entry = body[promptId] as
      | { status?: { status_str?: string; completed?: boolean; messages?: unknown[] }; outputs?: Record<string, unknown> }
      | undefined;
    if (entry) {
      const status = entry.status ?? {};
      if (status.status_str === "error") {
        return { status: "failed", error: JSON.stringify(status.messages ?? "").slice(0, 600) };
      }
      if (status.completed || status.status_str === "success") {
        const outputs: CloudResult[] = [];
        for (const node of Object.values(entry.outputs ?? {})) {
          const record = node as Record<string, unknown>;
          for (const value of Object.values(record)) {
            if (!Array.isArray(value)) continue;
            for (const item of value) {
              const file = item as { filename?: string; subfolder?: string; type?: string };
              if (file?.filename && /\.(webp|mp4|webm|gif|png)$/i.test(file.filename)) {
                outputs.push({
                  promptId,
                  filename: file.filename,
                  subfolder: file.subfolder ?? "",
                  type: file.type ?? "output",
                });
              }
            }
          }
        }
        return { status: "succeeded", outputs };
      }
    }
  }
  try {
    const queue = await fetch(`${base(url)}/queue`, { signal: AbortSignal.timeout(10000) });
    if (queue.ok) {
      const body = (await queue.json()) as { queue_running?: unknown[]; queue_pending?: unknown[] };
      return {
        status: "running",
        running: body.queue_running?.length ?? 0,
        queued: body.queue_pending?.length ?? 0,
      };
    }
  } catch {
    /* 队列读不到不影响 */
  }
  return { status: "running" };
}

export async function downloadFile(url: string, file: CloudResult): Promise<Buffer> {
  const query = new URLSearchParams({ filename: file.filename, subfolder: file.subfolder, type: file.type });
  const response = await fetch(`${base(url)}/view?${query.toString()}`, { signal: AbortSignal.timeout(180000) });
  if (!response.ok) throw new Error(`下载产物失败：HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}
