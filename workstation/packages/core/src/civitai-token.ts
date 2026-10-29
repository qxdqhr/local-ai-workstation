import fs from 'node:fs';
import path from 'node:path';
import { localAiRoot } from './config.ts';
function tokenFile() { return path.join(localAiRoot(), 'workstation', 'data', 'secrets', 'civitai-token.json'); }
export function getCivitaiToken(): string {
  const file = tokenFile();
  if (fs.existsSync(file)) return String(JSON.parse(fs.readFileSync(file, 'utf8')).token ?? '').trim();
  return (process.env.CIVITAI_TOKEN ?? '').trim();
}
export function saveCivitaiToken(value: unknown) {
  if (typeof value !== 'string' || value.length > 4096 || /[\r\n]/.test(value)) throw new Error('Token 格式不正确');
  const file = tokenFile(); fs.mkdirSync(path.dirname(file), {recursive:true});
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify({token:value.trim()}), {mode:0o600}); fs.renameSync(temp,file);
}
