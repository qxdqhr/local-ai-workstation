import { api } from '../../api';

export type ProjectKind = 'script' | 'comic' | 'dub' | 'animate';

export interface DeleteProjectResponse {
  ok: boolean;
  blockedBy?: string[];
  error?: string;
}

export async function deleteProjectClient(kind: ProjectKind, name: string, cascade = false): Promise<DeleteProjectResponse> {
  const query = cascade ? '?cascade=1' : '';
  const response = await fetch(api(`/projects/${encodeURIComponent(kind)}/${encodeURIComponent(name)}${query}`), {
    method: 'DELETE',
    cache: 'no-store',
  });
  const text = await response.text();
  let body: DeleteProjectResponse = { ok: false };
  try {
    body = text ? (JSON.parse(text) as DeleteProjectResponse) : { ok: false };
  } catch {
    throw new Error(`Invalid JSON (HTTP ${response.status})`);
  }
  if (!response.ok && response.status !== 409) {
    throw new Error(body.error ?? `HTTP ${response.status}`);
  }
  return body;
}
