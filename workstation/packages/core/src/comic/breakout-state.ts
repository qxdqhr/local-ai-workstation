import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const filename = 'breakouts.json';

interface AutomaticEntry {
  mode: 'auto';
  enabled: boolean;
  asset?: string;
  background?: string;
  sourceDigest?: string;
}

function read(directory: string): Record<string, unknown> {
  const file = path.join(directory, filename);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown> : {};
}

function write(directory: string, entries: Record<string, unknown>) {
  const file = path.join(directory, filename);
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temporary, JSON.stringify(entries, null, 2) + '\n', { flag: 'wx' });
    fs.renameSync(temporary, file);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

function automatic(value: unknown): AutomaticEntry | undefined {
  const entry = value as AutomaticEntry | undefined;
  return entry?.mode === 'auto' ? entry : undefined;
}

function sourceDigest(buffer: Buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export function readBreakout(directory: string, panel: string, source: string) {
  const entries = read(directory);
  const entry = automatic(Object.hasOwn(entries, panel) ? entries[panel] : undefined);
  const exists = (asset?: string) => Boolean(asset && /^[0-9a-f-]{36}\.png$/.test(asset)
    && fs.existsSync(path.join(directory, 'breakouts', asset)));
  return {
    enabled: entry?.enabled === true,
    ready: Boolean(entry && exists(entry.asset) && exists(entry.background) && fs.existsSync(source)
      && entry.sourceDigest === sourceDigest(fs.readFileSync(source))),
  };
}

export function setBreakout(directory: string, panel: string, enabled: boolean) {
  const entries = read(directory);
  const previous = automatic(Object.hasOwn(entries, panel) ? entries[panel] : undefined);
  if ((previous && previous.enabled === enabled) || (!previous && !enabled && !Object.hasOwn(entries, panel))) return;
  Object.defineProperty(entries, panel, {
    value: { ...previous, mode: 'auto', enabled }, enumerable: true, configurable: true,
  });
  write(directory, entries);
}

export function publishBreakout(
  directory: string, panel: string, foreground: Buffer, background: Buffer, composite: Buffer,
) {
  const entries = read(directory);
  const previous = automatic(Object.hasOwn(entries, panel) ? entries[panel] : undefined);
  if (!previous) return;
  const assets = path.join(directory, 'breakouts');
  fs.mkdirSync(assets, { recursive: true });
  const asset = randomUUID() + '.png';
  const backgroundName = randomUUID() + '.png';
  try {
    fs.writeFileSync(path.join(assets, asset), foreground, { flag: 'wx' });
    fs.writeFileSync(path.join(assets, backgroundName), background, { flag: 'wx' });
    Object.defineProperty(entries, panel, { enumerable: true, configurable: true, value: {
      ...previous, asset, background: backgroundName, sourceDigest: sourceDigest(composite),
    } });
    write(directory, entries);
  } catch (error) {
    fs.rmSync(path.join(assets, asset), { force: true });
    fs.rmSync(path.join(assets, backgroundName), { force: true });
    throw error;
  }
}
