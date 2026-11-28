import { listCharacters } from '@ws/core/characters/store.ts';

export async function handleCharacters(req: { method?: string }, res: { writeHead: (code: number, headers: Record<string, string>) => void; end: (body: string) => void }, pathname: string): Promise<boolean> {
  if (pathname !== '/characters') return false;
  if (req.method !== 'GET') {
    res.writeHead(405, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ error: '不支持此 HTTP 方法' }));
    return true;
  }
  const characters = listCharacters();
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  // items 给新前端用；characters / count 保留兼容
  res.end(JSON.stringify({ ok: true, items: characters, characters, count: characters.length }));
  return true;
}