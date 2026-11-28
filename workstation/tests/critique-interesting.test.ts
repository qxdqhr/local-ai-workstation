/**
 * 剧情校验官（critique）提示词的回归（2026-11-21）。
 *
 * 用户要求：出片前，校验流程里必须加「剧情一定要有趣」。
 * 这条测试守住「有趣」是硬指标，不是一句形容词：
 * - 校验官要能因为「无聊」判致命
 * - 要能点出笑点数量、角色台词可辨识度、名场面、注水格
 * - 重写指令里也要带这条，否则批注提了、重写不管用
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCritiquePrompt, buildRevisePrompt } from '../packages/core/src/comic/hot-auto.ts';

const hot = { id: 't1', source: 'custom', title: '三个人在教室玩 UNO', url: '', date: '2026-11-21', state: 'pending' };
const draft = { theme: 'x', pages: [] };
const cast = [
  { key: 'shinosawa_hiro', persona: '天才但体弱', appearance: 'long blonde hair' },
  { key: 'kuramoto_china', persona: '大小姐', appearance: 'long brown hair' },
];

test('校验官把「有趣」当硬指标：无聊算致命问题', () => {
  const prompt = buildCritiquePrompt(hot, draft, 16);
  assert.match(prompt, /有趣/);
  assert.match(prompt, /致命/);
  assert.match(prompt, /无聊/);
});

test('校验官要检查笑点数量、台词可辨识度、名场面、注水', () => {
  const prompt = buildCritiquePrompt(hot, draft, 16);
  assert.match(prompt, /笑点/);
  assert.match(prompt, /遮住名字|分辨出是谁/);
  assert.match(prompt, /截图/);
  assert.match(prompt, /注水/);
  // 至少两条修改建议必须是「怎么更好笑」
  assert.match(prompt, /更好笑|反差/);
});

test('重写指令同样要求有趣，不能只在校验里提', () => {
  const revise = buildRevisePrompt(hot, cast as never, draft, { fatal: ['无聊'], fixes: [] }, 16);
  assert.match(revise, /必须有趣/);
  assert.match(revise, /笑点/);
});
