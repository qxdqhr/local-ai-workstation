/**
 * 角色库 → 漫画人设 的合并在真实数据上必须成立：
 * 追加后不能出现重复片段，空片段不能留下多余逗号。
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { mergePersonaSegments } from '../packages/ui/src/characters/persona-merge.ts';

test('mergePersonaSegments: 追加新片段', () => {
  const out = mergePersonaSegments('1girl, solo', ['hanami_saki, red hair']);
  assert.equal(out, '1girl, solo, hanami_saki, red hair');
});

test('mergePersonaSegments: 重复片段只留一份（含大小写差异）', () => {
  const out = mergePersonaSegments('1Girl, solo', ['1girl, Red hair', 'red HAIR, smile']);
  assert.equal(out, '1Girl, solo, Red hair, smile');
});

test('mergePersonaSegments: 空输入不产生多余逗号', () => {
  assert.equal(mergePersonaSegments('', ['  ', 'amiya']), 'amiya');
  assert.equal(mergePersonaSegments('', []), '');
  assert.equal(mergePersonaSegments('solo,', [' , tail']), 'solo, tail');
});

test('mergePersonaSegments: 现有内容原样保留顺序', () => {
  const out = mergePersonaSegments('k-on, 2girls', ['k-on']);
  assert.equal(out, 'k-on, 2girls');
});
