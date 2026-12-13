import fs from 'node:fs';
import path from 'node:path';
import { readPngInfo } from '../comic/png.ts';
import { ffprobePath } from '../env.ts';
import { localAiRoot } from '../config.ts';
import { runCommand } from '../proc.ts';

const pngEnd = Buffer.from('0000000049454e44ae426082', 'hex');

function completePng(file: string) {
  const { width, height } = readPngInfo(file);
  const fd = fs.openSync(file, 'r');
  try {
    const tail = Buffer.alloc(pngEnd.length);
    const offset = fs.fstatSync(fd).size - tail.length;
    return width > 0 && height > 0 && offset > 33 &&
      fs.readSync(fd, tail, 0, tail.length, offset) === tail.length && tail.equals(pngEnd);
  } finally {
    fs.closeSync(fd);
  }
}

export function requireImages(stage: string, files: string[]) {
  if (!files.length) throw new Error(stage + '清单为空');
  const invalid = files.filter(file => {
    try { return !completePng(file); }
    catch { return true; }
  });
  if (invalid.length) throw new Error(stage + '缺失或损坏，请重做 ' + invalid.map(f => path.basename(f)).join('、'));
}

export async function videoInfo(file: string) {
  if (!fs.statSync(file).size) throw new Error('成片为空');
  const probe = await runCommand(ffprobePath(localAiRoot()), [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=width,height:format=duration', '-of', 'json', file,
  ], { timeoutMs: 30000 });
  if (probe.code) throw new Error('视频无法读取 ' + probe.stderr.slice(0, 200));
  const data = JSON.parse(probe.stdout);
  const { width, height } = data.streams?.[0] ?? {};
  const seconds = Number(data.format?.duration);
  if (!(width > 0 && height > 0 && Number.isFinite(seconds) && seconds > 0))
    throw new Error('成片缺少有效视频轨或时长');
  return { width: Number(width), height: Number(height), seconds };
}
