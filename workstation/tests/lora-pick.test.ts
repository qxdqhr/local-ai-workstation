/**
 * 公用 LoRA 组合挑选的回归（2026-11-21）。
 *
 * 守三件事：
 * 1. 'none' 真的不挂（别偷偷挂上）
 * 2. 'random' 能挑到可用组合，且同一种子结果稳定
 * 3. 指定了不可用的组合要报错，而不是静默降级成「没挂」——否则会以为挂了其实没挂
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLoraPresets, pickLoraPreset, presetProblems } from '../packages/core/src/comic/lora-pick.ts';

test('none 不挂任何 LoRA', () => {
  const picked = pickLoraPreset({ choice: 'none', seed: 1 });
  assert.deepEqual(picked.loras, []);
  assert.equal(picked.preset, undefined);
});

test('random 挑到可用组合，且同种子结果稳定', () => {
  const presets = loadLoraPresets();
  if (!presets.length) return; // 机器上还没建组合，跳过
  const a = pickLoraPreset({ choice: 'random', seed: 42, modelVersion: 'anima-v1.0' });
  const b = pickLoraPreset({ choice: 'random', seed: 42, modelVersion: 'anima-v1.0' });
  assert.equal(a.loras.length > 0, true, '应当挑到至少一条 LoRA');
  assert.deepEqual(a.loras.map((x) => x.name), b.loras.map((x) => x.name), '同种子必须挑到同一组');
  assert.equal(a.loras.length, a.preset ? presets.find((p) => p.id === a.preset?.id)?.loras.length : -1);
  // 每条都必须带强度（compile 会因为没强度直接报错）
  for (const lora of a.loras) {
    assert.equal(Number.isFinite(lora.strength_model), true, `${lora.name} 缺 strength_model`);
    assert.equal(Number.isFinite(lora.strength_clip), true, `${lora.name} 缺 strength_clip`);
  }
});

test('指定不可用组合要抛错，不静默降级', () => {
  assert.throws(() => pickLoraPreset({ choice: '这个组合不存在', seed: 1, modelVersion: 'anima-v1.0' }), /不存在|不可用/);
});

test('底模不一致的组合会被跳过并说明原因', () => {
  const presets = loadLoraPresets();
  if (!presets.length) return;
  const problems = presetProblems(presets[0], 'qwen-image-edit-v1');
  assert.equal(problems.length > 0, true, '换了底模应当报底模或兼容问题');
  assert.match(problems.join('；'), /底模|兼容|缺失/);
});
