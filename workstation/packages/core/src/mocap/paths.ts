import path from 'node:path';
import { localAiRoot } from '../config.ts';

export const MOCAP_DEFAULT_PORT = 60550;

/** FlowHMR 独立应用根目录（自带 Python 运行时）。 */
export function flowHmrRoot(): string {
  return path.join(localAiRoot(), 'work', 'FlowHMR-app', 'FlowHMR');
}

export function flowHmrLogsDir(): string {
  return path.join(flowHmrRoot(), 'logs');
}

export function flowHmrStartScript(): string {
  return path.join(flowHmrRoot(), 'tools', 'windows', 'start-web.ps1');
}

export function flowHmrStopScript(): string {
  return path.join(flowHmrRoot(), 'tools', 'windows', 'stop-web.ps1');
}

export function flowHmrCheckScript(): string {
  return path.join(flowHmrRoot(), 'tools', 'windows', 'check_install.py');
}

export function flowHmrPython(): string {
  return path.join(flowHmrRoot(), 'runtime', 'python.exe');
}

export function flowHmrCheckCache(): string {
  return path.join(flowHmrLogsDir(), 'ws-check-install.json');
}