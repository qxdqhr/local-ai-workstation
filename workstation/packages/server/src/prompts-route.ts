import { pickRandomPrompts } from '@ws/core/prompts/random-pick';
import { PromptError, PromptStore, duplicates, promptWarnings, searchPrompts, validateContent } from '@ws/core/prompts/store';
import type { PromptCommand } from '@ws/core/prompts/types';
import { nodeRequest } from './body';

/** Isolated global library; no project or generation routes call into it. */
export async function handlePrompts(req: any, res: any, pathname: string, store = new PromptStore()): Promise<boolean> {
  if (pathname !== '/prompts' && !pathname.startsWith('/prompts/')) return false;
  let status = 200; let result: unknown;
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const query = url.searchParams;
    if (req.method === 'GET') {
      if (pathname === '/prompts') { const view = store.read(); result = { ...view, entries: searchPrompts(view.library.entries, { q: query.get('q') ?? '', work: query.getAll('work'), character: query.getAll('character'), plot: query.getAll('plot'), tags: query.getAll('tag'), archived: query.get('archived') === 'true' }) }; }
      else if (pathname === '/prompts/backups') result = { backups: store.backups() };
      else if (pathname === '/prompts/backup-preview') result = store.previewRollback(query.get('name') ?? '');
      else if (pathname === '/prompts/import-preview') result = store.previewImport(query.get('persona') === 'true');
      else if (pathname === '/prompts/random-pick') result = pickRandomPrompts(store.read().library, {});
      else if (pathname.startsWith('/prompts/entry/')) { const entry = store.read().library.entries.find(e => e.id === decodeURIComponent(pathname.slice('/prompts/entry/'.length))); if (!entry) throw new PromptError('词条不存在', 404); result = { entry, warnings: promptWarnings(entry) }; }
      else throw new PromptError('未找到提示词接口', 404);
    } else if (req.method === 'POST') {
      const body = await (await nodeRequest(req)).json();
      if (pathname === '/prompts/check') { validateContent(body.content); result = { duplicates: duplicates(store.read().library.entries, body.content, body.id), warnings: promptWarnings(body.content) }; }
      else if (pathname === '/prompts/random-pick') {
        result = pickRandomPrompts(store.read().library, {
          maxLength: body.maxLength,
          locks: body.locks,
          current: body.current,
        });
      } else if (pathname === '/prompts') {
        if (!body.command || !['create', 'save', 'publish', 'draft', 'archive', 'restore', 'delete', 'lock', 'import', 'rollback', 'copy'].includes(body.command.action)) throw new PromptError('未知提示词操作');
        const view = store.mutate(body.expected, body.command as PromptCommand);
        result = { ...view, warnings: view.library.entries.flatMap(e => promptWarnings(e).map(message => ({ id: e.id, message }))) };
      } else throw new PromptError('未找到提示词接口', 404);
    } else throw new PromptError('不支持此 HTTP 方法', 405);
  } catch (e) { status = e instanceof PromptError ? e.status : e instanceof SyntaxError ? 400 : 500; result = { error: e instanceof Error ? e.message : String(e), code: status === 409 ? 'PROMPTLIB_CONFLICT' : 'PROMPTLIB_ERROR' }; }
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(result));
  return true;
}
