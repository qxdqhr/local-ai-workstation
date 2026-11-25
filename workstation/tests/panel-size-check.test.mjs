import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { checkPanelSizes } from '../packages/core/src/comic/panel-size-check.ts';

/*
 * 「分格图分辨率 vs 排版要求」对账（2026-11-25）。
 *
 * 拼页时 python 侧是 fit_panel 缩放贴格：比例不对不会报错，只会悄悄裁掉。
 * 所以要在拼页前把不符的格挑出来，引导用户重出。这条测试盯判据本身。
 */

/** 造一张纯色 PNG（只用于读尺寸，不关心像素内容） */
function makePng(file, width, height) {
  const chunk = (type, body) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(body.length);
    const typeBuf = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32 ? zlib.crc32(Buffer.concat([typeBuf, body])) : 0);
    return Buffer.concat([length, typeBuf, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc((width * 3 + 1) * height);
  const idat = zlib.deflateSync(raw);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(file, png);
}

const dir = mkdtempSync(path.join(tmpdir(), 'ws-sizecheck-'));
const panelsDir = path.join(dir, 'panels');
mkdirSync(panelsDir, { recursive: true });

writeFileSync(
  path.join(dir, 'layout.json'),
  JSON.stringify(
    { panel_size: [592, 815], gap: 18, margin: 32, band: 64, bleed: 0, page: { width: 1240, height: 1754 } },
    null,
    1,
  ),
  'utf8',
);

writeFileSync(
  path.join(dir, 'comic.json'),
  JSON.stringify(
    {
      title: 'size check',
      character_tag: 'test',
      style_tag: 'comic_panel',
      panels: [
        // 排版要求：大格 1536×1400
        { id: 'p01', scene: 'a', canvas: { width: 1536, height: 1400 } },
        // 排版要求：小格 1536×700
        { id: 'p02', scene: 'b', canvas: { width: 1536, height: 700 } },
        // 比例一致、尺寸偏小 → size
        { id: 'p03', scene: 'c', canvas: { width: 1536, height: 1058 } },
        // 还没出图
        { id: 'p04', scene: 'd', canvas: { width: 1536, height: 1058 } },
      ],
      pages: [
        { page: 1, panels: ['p01', 'p02'], layout: '2-hero' },
        { page: 2, panels: ['p03', 'p04'], layout: '2-v' },
      ],
    },
    null,
    1,
  ),
  'utf8',
);

try {
  makePng(path.join(panelsDir, 'p01.png'), 1536, 1400); // 完全对
  makePng(path.join(panelsDir, 'p02.png'), 1536, 1058); // 比例不对（应为 700 高）
  makePng(path.join(panelsDir, 'p03.png'), 800, 551); // 比例对，但小很多

  const report = checkPanelSizes(path.join(dir, 'comic.json'));
  const byPanel = new Map(report.issues.map((item) => [item.panel, item]));

  assert.equal(byPanel.has('p01'), false, 'p01 尺寸正确，不该报');
  assert.equal(byPanel.get('p02')?.kind, 'aspect', 'p02 应判为比例不符');
  assert.equal(byPanel.get('p03')?.kind, 'size', 'p03 应判为尺寸偏小');
  assert.deepEqual(report.missing, ['p04'], 'p04 没出图应进 missing');
  assert.equal(report.ok, false);

  console.log(
    `PASS 尺寸对账：p01 通过、p02=${byPanel.get('p02')?.kind}、p03=${byPanel.get('p03')?.kind}、missing=${report.missing.join(',')}`,
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
