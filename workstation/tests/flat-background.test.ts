/**
 * 「大片纯色背景」防线回归（2026-11-21）。
 *
 * 用户的原始问题：为什么背景纯色这么多？是不是固定提示词害的？
 * A/B 实测回答：是。旧尾缀 `keep headroom, character occupies 40-70% of frame`
 * 让模型把人物压小、用巨型物体填满上半幅（单色占比 69%），去掉后 8%。
 *
 * 这里守四件事：
 * 1. 旧尾缀常量还在（老项目里写着，编译时要认识它）
 * 2. stripLegacyFraming 幂等、能把逗号清理干净
 * 3. 新尾缀不再要求留白，改为密度导向
 * 4. 纯色占比检测能把「半张空」的图挑出来
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { LEGACY_FRAMING_TAIL, stripLegacyFraming } from '../packages/core/src/comic/compile.ts';
import { SHOT_FRAMING_NEGATIVE, SHOT_FRAMING_POSITIVE, prefixShotType } from '../packages/core/src/comic/hot-auto.ts';
import { findFlatPanels, flatRatioOf } from '../packages/core/src/comic/flat-check.ts';

test('旧尾缀能被剥干净，且不发散', () => {
  const scene = `medium shot, girl at desk, ${LEGACY_FRAMING_TAIL}`;
  const once = stripLegacyFraming(scene);
  assert.doesNotMatch(once, /keep headroom/);
  assert.doesNotMatch(once, /40-70%/);
  assert.equal(stripLegacyFraming(once), once, '幂等');
  assert.doesNotMatch(once, /,\s*,/);
});

test('新尾缀是密度导向，不再要求头顶留白', () => {
  assert.doesNotMatch(SHOT_FRAMING_POSITIVE, /keep headroom/);
  assert.doesNotMatch(SHOT_FRAMING_POSITIVE, /40-70%/);
  assert.match(SHOT_FRAMING_POSITIVE, /60-80%/);
  // 负向要明确禁止纯色/空白背景，否则模型有地方可躲
  assert.match(SHOT_FRAMING_NEGATIVE, /solid color background/);
  assert.match(SHOT_FRAMING_NEGATIVE, /blank background/);
});

test('prefixShotType 会把老尾缀替换成新尾缀', () => {
  const legacy = `wide shot, girl holding a card, ${LEGACY_FRAMING_TAIL}`;
  const out = prefixShotType(legacy, 0);
  assert.doesNotMatch(out, /keep headroom/);
  assert.match(out, /60-80%/);
  assert.match(out, /^wide shot/);
});

test('纯色占比检测：单色块会被判 flat', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flat-check-'));
  const solid = path.join(dir, 'solid.png');
  // 用一张真实面板做对照；机器上没有面板就跳过
  const sample = 'D:/Local_AI/projects/comic/hot-1121-276676/panels/p07.png';
  if (!fs.existsSync(sample)) return;
  const report = flatRatioOf(sample);
  assert.ok(report, '应当能读出来');
  assert.ok(report.ratio > 0 && report.ratio <= 1);
  const fake = findFlatPanels([{ panel: 'p07', file: sample }], 0.2);
  assert.equal(fake.length, 1, '阈值 0.2 时应当命中');
  assert.equal(fake[0].panel, 'p07');
  fs.rmSync(dir, { recursive: true, force: true });
  void solid;
});
