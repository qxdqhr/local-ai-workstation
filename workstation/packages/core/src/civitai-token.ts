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

/**
 * AUDIT-009：日志/界面里只允许出现掩码。
 * 明文落盘是本地单用户的取舍（文件 0600 + gitignore），但任何地方都不许把全量 token 打出来。
 */
export function maskToken(value: string): string {
  const text = String(value ?? '');
  if (!text) return '';
  if (text.length <= 8) return '*'.repeat(text.length);
  return `${text.slice(0, 4)}…${text.slice(-2)}`;
}
