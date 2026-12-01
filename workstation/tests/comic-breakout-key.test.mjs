import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/*
 * 绿幕抠像守卫（2026-12-01）
 *
 * 用户连着两轮反馈「人物细节被破坏」：RMBG 会把「头发压头发」的区域连同细发丝一起挖掉。
 * 这条用例造一张「绿底 + 实心块 + 3px 细发丝」的图，跑 tools/comic/breakout-key.py，
 * 断言：细发丝仍然不透明（不被吃掉）、背景被完整抠掉。
 */

const python = process.env.LOCAL_AI_PYTHON || 'C:/Users/95166/scoop/apps/python/current/python.exe';
const keyer = path.resolve('tools/comic/breakout-key.py');
const dir = mkdtempSync(path.join(os.tmpdir(), 'breakout-key-'));

try {
  const make = `
from PIL import Image, ImageDraw
im = Image.new('RGB', (300, 400), (0, 220, 40))
d = ImageDraw.Draw(im)
d.ellipse((80, 60, 220, 240), fill=(210, 60, 60))     # 实心块（人）
d.line((150, 240, 150, 380), fill=(210, 60, 60), width=3)  # 3px 细发丝
im.save(r'${path.join(dir, 'char.png')}')
Image.new('RGB', (300, 400), (240, 236, 230)).save(r'${path.join(dir, 'plate.png')}')
`;
  const check = `
from PIL import Image
fg = Image.open(r'${path.join(dir, 'fg.png')}').convert('RGBA')
a = fg.getchannel('A')
assert a.getpixel((10, 10)) == 0, '角落绿底没被抠掉'
assert a.getpixel((150, 300)) > 200, '细发丝被抠没了（正是用户反馈的细节破坏）'
assert a.getpixel((150, 150)) > 200, '主体中心不透明'
print('OK')
`;
  execFileSync(python, ['-c', make], { stdio: 'inherit' });
  execFileSync(python, [
    keyer,
    '--character', path.join(dir, 'char.png'),
    '--background', path.join(dir, 'plate.png'),
    '--foreground', path.join(dir, 'fg.png'),
    '--composite', path.join(dir, 'comp.png'),
  ], { stdio: 'inherit' });
  const out = execFileSync(python, ['-c', check], { encoding: 'utf8' }).trim();
  assert.equal(out, 'OK');
  console.log('PASS 绿幕抠像：细发丝保留、绿底抠净');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
