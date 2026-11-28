import path from 'node:path';
import { localAiRoot } from '../config.ts';

export function reaperExe(): string {
  return path.join(localAiRoot(), 'work', 'apps', 'REAPER', 'reaper.exe');
}

export function kongAudioDir(): string {
  return path.join(localAiRoot(), 'work', 'apps', 'KongAudio');
}

export function remixDownloadDir(): string {
  return path.join(localAiRoot(), 'work', 'dl', 'remix');
}

export function remixProjectsDir(): string {
  return path.join(localAiRoot(), 'work', 'projects');
}