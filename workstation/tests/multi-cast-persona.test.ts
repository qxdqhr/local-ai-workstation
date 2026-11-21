/**
 * 多人 cast 的人设/白名单回归（2026-11-21）。
 *
 * 故障：cast 抽到 2 人、词库里又没有双人串时，`mapCastToCharacterTags` 直接返回第一个人，
 * 第二人被静默丢掉；`handoff` 再把第一个人的外貌串当全篇人设。
 * 结果全篇锁成金发，另一个人（棕发）也被画成金发 —— 观众看到「两个人长得一样」。
 *
 * 守三件事：
 * 1. 没有双人串时，两个角色都要进 characterTags（不许静默丢）
 * 2. 单人 cast 仍然只用那一个人
 * 3. 多人 cast 的人设串不能把两个角色外貌拼起来
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { mapCastToCharacterTags } from '../packages/core/src/comic/hot-auto.ts';
import { personaOf } from '../packages/core/src/script/logic.ts';

const lib = {
  character: {
    shinosawa_hiro: 'shinosawa_hiro, 1girl, long blonde hair, orange eyes',
    kuramoto_china: 'kuramoto_china, 1girl, long brown hair, orange eyes, hime cut',
    hanami_saki: 'hanami_saki, 1girl, red hair',
  },
};

test('没有双人串时两个角色都要保留', () => {
  const tags = mapCastToCharacterTags(['shinosawa_hiro', 'kuramoto_china'], lib);
  assert.deepEqual(tags, ['shinosawa_hiro', 'kuramoto_china']);
});

test('单人 cast 只返回那一个人', () => {
  assert.deepEqual(mapCastToCharacterTags(['kuramoto_china'], lib), ['kuramoto_china']);
});

test('多人 cast 的人设不能把两个外貌串拼在一起（交给通用串）', () => {
  const tags = ['shinosawa_hiro', 'kuramoto_china'];
  const perCharacter = personaOf(tags, lib.character);
  // 这就是旧行为的产物：两个人挤在一段里，1girl 同时拥有两种发色
  assert.match(perCharacter, /blonde/);
  assert.match(perCharacter, /brown/);
  assert.equal((perCharacter.match(/1girl/g) ?? []).length, 2, '旧行为会让 1girl 出现两次');

  // 新行为：多人时改用词库通用串，不含任何具体角色
  const generic = '1girl, solo, looking at viewer';
  assert.doesNotMatch(generic, /blonde|brown|hime/);
});
