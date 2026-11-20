import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLoraPullSteps,
  parseLoraPullSummary,
  resolveLoraPullScriptPath,
} from '../packages/core/src/schedule/runner-lora.ts';
import { DEFAULT_LORA_PULL_PLAN } from '../packages/core/src/schedule/types.ts';

test('buildLoraPullSteps 按开关拼三段', () => {
  const full = buildLoraPullSteps(DEFAULT_LORA_PULL_PLAN);
  assert.equal(full.length, 3);
  assert.equal(full[0]!.scriptRel, 'work/scripts/lora-scout.py');
  assert.equal(full[1]!.scriptRel, 'work/scripts/lora-import.py');
  assert.deepEqual(full[2]!.args, ['--apply']);

  const scoutOnly = buildLoraPullSteps({
    ...DEFAULT_LORA_PULL_PLAN,
    autoImport: false,
    syncManifest: false,
  });
  assert.equal(scoutOnly.length, 1);
});

test('resolveLoraPullScriptPath 拼到 LOCAL_AI 根下', () => {
  const joined = resolveLoraPullScriptPath('work/scripts/lora-scout.py', 'D:\\Local_AI');
  assert.ok(joined.endsWith('work\\scripts\\lora-scout.py') || joined.endsWith('work/scripts/lora-scout.py'));
});

test('parseLoraPullSummary 解析摘要行', () => {
  const output = [
    '侦察中...',
    '本轮完成：成功 3，失败 1',
    '导入完成：成功 2',
    'manifest 已补 5 条',
  ].join('\n');
  const summary = parseLoraPullSummary(output);
  assert.equal(summary.scoutSuccess, 3);
  assert.equal(summary.scoutFail, 1);
  assert.equal(summary.importSuccess, 2);
  assert.equal(summary.manifestAdded, 5);
});