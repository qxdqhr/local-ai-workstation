import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { PublishRecord } from '../types.ts';
import { loadPublishSettings } from '../settings.ts';

/**
 * bili CLI 的位置（2026-11-20 迁移检查时改）。
 *
 * 原来写死 `C:\Users\95166\.local\bin\bili.exe` —— 换电脑/换用户名直接失效。
 * 现在按优先级找：`BILI_CLI` 环境变量 → 用户目录下的常见位置 → PATH。
 * `biliHints()` 给 doctor 用，说明都试过哪些地方。
 */
function biliCandidates(): string[] {
  const env = (process.env.BILI_CLI ?? '').trim();
  const home = process.env.USERPROFILE ?? process.env.HOME ?? os.homedir();
  const list = [
    env,
    path.join(home, '.local', 'bin', 'bili.exe'),
    path.join(home, '.local', 'bin', 'bili'),
    path.join(home, 'scoop', 'shims', 'bili.exe'),
    '/usr/local/bin/bili',
    '/usr/bin/bili',
  ];
  return list.filter((item) => item && item.trim());
}

/** 第一个真正存在的 bili 可执行文件；都没有就返回首选候选（让调用方报清晰错误）。 */
export function resolveBiliExe(): string {
  const found = biliCandidates().find((item) => {
    try {
      return fs.existsSync(item);
    } catch {
      return false;
    }
  });
  return found ?? biliCandidates()[0];
}

/** 给 doctor / 报错提示用的查找说明。 */
export function biliHints(): string[] {
  const candidates = biliCandidates();
  return [
    `BILI_CLI 环境变量：${process.env.BILI_CLI?.trim() || '(未设置)'}`,
    ...candidates.slice(1).map((item) => `候选：${item}${fs.existsSync(item) ? '（存在）' : ''}`),
    '也可以用 PATH 里的 bili（Windows 下通常由 scoop/npm 装到 ~/scoop/shims）',
  ];
}

/** 兼容旧调用点：等价于 resolveBiliExe()。 */
export function BILI_EXE_OR_ENV(): string {
  return resolveBiliExe();
}

export const BILI_EXE = resolveBiliExe();

const UPLOAD_TIMEOUT_MS = 30 * 60 * 1000;

export class BiliCliError extends Error {
  stderr: string;
  exitCode: number | null;

  constructor(message: string, stderr = '', exitCode: number | null = null) {
    super(stderr ? `${message}\n${stderr}` : message);
    this.name = 'BiliCliError';
    this.stderr = stderr;
    this.exitCode = exitCode;
  }
}

interface BiliResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: unknown;
}

function formatBiliError(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object') {
    const row = error as Record<string, unknown>;
    if (typeof row.message === 'string' && row.message) return row.message;
    const detail = row.detail;
    if (detail && typeof detail === 'object' && Array.isArray((detail as Record<string, unknown>).rejected_tags)) {
      const tags = (detail as Record<string, unknown>).rejected_tags as string[];
      return `B 站不接受这些标签：${tags.join('、')}`;
    }
    try {
      return JSON.stringify(error);
    } catch {
      return 'bili 返回失败';
    }
  }
  return 'bili 返回失败';
}

/** 从 bili 错误里解析被驳回的标签。 */
export function rejectedTagsFromError(error: unknown): string[] {
  const text = error instanceof Error ? error.message : String(error);
  const m = /不接受这些标签[：:]\s*(.+)/.exec(text);
  if (m) return m[1]!.split(/[、,]/).map((t) => t.trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const detail = parsed.detail;
    if (detail && typeof detail === 'object' && Array.isArray((detail as Record<string, unknown>).rejected_tags)) {
      return (detail as Record<string, unknown>).rejected_tags as string[];
    }
  } catch {
    /* 非 JSON */
  }
  return [];
}

function biliPath(): string {
  // 每次都重新解析：用户可能在设置页改了 BILI_CLI，或者中途装了 CLI
  return resolveBiliExe();
}

export function runBili(args: string[]): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const exe = biliPath();
    const child = spawn(exe, args, {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, NO_PROXY: '*', no_proxy: '*' },
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });
  const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new BiliCliError(`bili 超时（${UPLOAD_TIMEOUT_MS / 60000} 分钟）`, stderr, null));
    }, UPLOAD_TIMEOUT_MS);
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(new BiliCliError(err.message, stderr, null));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const text = stdout.trim();
      if (!text) {
        reject(new BiliCliError(`bili 无输出（退出码 ${code ?? '未知'}）`, stderr, code));
        return;
      }
      let parsed: BiliResponse;
      try {
        parsed = JSON.parse(text) as BiliResponse;
      } catch {
        reject(new BiliCliError('bili 输出不是 JSON', `${stderr}\n${text}`, code));
        return;
      }
      if (!parsed.ok) {
        reject(new BiliCliError(formatBiliError(parsed.error), stderr, code));
        return;
      }
      if (code !== 0) {
        reject(new BiliCliError(`bili 退出码 ${code}`, stderr, code));
        return;
      }
      resolve(parsed.data);
    });
  });
}

export interface UploadVideoOpts {
  dryRun?: boolean;
}

export async function uploadVideo(record: PublishRecord, opts: UploadVideoOpts = {}): Promise<unknown> {
  const settings = loadPublishSettings();
  const args = ['upload', 'video', path.resolve(record.videoPath), '--title', record.title];
  for (const tag of record.tags) args.push('--tag', tag);
  if (record.desc) args.push('--desc', record.desc);
  if (record.coverPath) args.push('--cover', path.resolve(record.coverPath));
  if (record.visibility === 'private') args.push('--private');
  if (settings.aiDeclare) args.push('--ai-declare');
  else args.push('--no-ai-declare');
  if (opts.dryRun) args.push('--dry-run');
  return runBili(args);
}

export async function listUploads(): Promise<unknown> {
  return runBili(['upload', 'list']);
}

export async function statusOf(bvid: string): Promise<unknown> {
  return runBili(['upload', 'status', bvid]);
}

export interface EditVideoPatch {
  title?: string;
  desc?: string;
  tags?: string[];
  coverPath?: string;
  aiDeclare?: boolean;
}

export async function editVideo(bvid: string, patch: EditVideoPatch): Promise<unknown> {
  const settings = loadPublishSettings();
  const args = ['upload', 'edit', bvid];
  if (patch.title) args.push('--title', patch.title);
  if (patch.desc) args.push('--desc', patch.desc);
  if (patch.tags) for (const tag of patch.tags) args.push('--tag', tag);
  if (patch.coverPath) args.push('--cover', path.resolve(patch.coverPath));
  const ai = patch.aiDeclare ?? settings.aiDeclare;
  args.push(ai ? '--ai-declare' : '--no-ai-declare');
  return runBili(args);
}