/**
 * 角色 key → 声线 id 的映射回归（2026-11-20）。
 *
 * 起因：角色库扩到 33 个之后 key 变成完整名字（himezaki_rinami），
 * 声线 id 还是短名（rinami）。映射只认 `hanami_` 前缀时，抽到姬崎莉波会让
 * 整部片子 18 句台词全被跳过 → 出来是哑片。这条测试守住「完整名字也能映射」。
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { mapCharacterKeyToSpeakerId } from '../packages/core/src/comic/hot-dub.ts';

test('完整角色名映射到短声线 id', () => {
  const cases: Array<[string, string | null]> = [
    ['himezaki_rinami', 'rinami'],
    ['shizuku_sumika', 'sumika'],
    ['kuramoto_china', 'china'],
    ['tsukimura_temari', 'temari'],
    ['arimura_mao', 'mao'],
    ['katsuragi_lilja', 'lilja'],
    ['shinosawa_hiro', 'hiro'],
    ['juo_sena', 'sena'],
    ['hataya_misuzu', 'misuzu'],
    ['amaya_tsubame', 'tsubame'],
    ['hanami_saki', 'saki'],
    ['hanami_ume', 'ume'],
    ['fujita_kotone', 'kotone'],
    // 短名直接用
    ['saki', 'saki'],
    ['rinami', 'rinami'],
  ];
  for (const [key, expected] of cases) {
    assert.equal(mapCharacterKeyToSpeakerId(key), expected, `${key} 应映射到 ${expected}`);
  }
});

test('没有声线的角色返回 null（不能硬塞给某个声线）', () => {
  assert.equal(mapCharacterKeyToSpeakerId('hiiwatari_kanae'), null);
  assert.equal(mapCharacterKeyToSpeakerId('amiya'), null);
  assert.equal(mapCharacterKeyToSpeakerId('chen'), null);
  assert.equal(mapCharacterKeyToSpeakerId('asari_sensei'), null);
  assert.equal(mapCharacterKeyToSpeakerId(''), null);
});

test('语气/空白不干扰映射', () => {
  assert.equal(mapCharacterKeyToSpeakerId('  himezaki_rinami '), 'rinami');
});
