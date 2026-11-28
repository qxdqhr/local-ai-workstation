import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { runLoraClassify } from '../packages/core/src/comic/classify-loras.ts';
import { configureCore, resetCoreConfig } from '../packages/core/src/config.ts';
import {
  LORA_STRENGTH_BY_KIND,
  resolveLoraStrength,
} from '../packages/core/src/comic/lora-strength-policy.ts';
import {
  appendLoraTriggers,
  pickRandomLoras,
  type RandomLoraCandidate,
} from '../packages/core/src/comic/random-lora-pick.ts';
import { saveLoraPreset, listLoraPresets, LoraPresetConflictError } from '../packages/core/src/comic/lora-presets.ts';

const basePool: RandomLoraCandidate[] = [
  { name: 'a.safetensors', kind: 'style', present: true, baseModels: ['*'], trigger: 'style_a', strengthHint: { model: 0.7, clip: 0.7 } },
  { name: 'b.safetensors', kind: 'style', present: true, baseModels: ['*'], trigger: '', strengthHint: { model: 0.8, clip: 0.8 } },
  { name: 'c.safetensors', kind: 'character', present: true, baseModels: ['*'], trigger: 'char_c' },
  { name: 'd.safetensors', kind: 'action', present: true, baseModels: ['anima-v1.0'], trigger: '', strengthHint: { model: 0.8, clip: 0.8 } },
  { name: 'h.safetensors', kind: 'quality', present: true, baseModels: ['anima-v1.0'], trigger: 'hq', strengthHint: { model: 0.8, clip: 0.8 } },
  { name: 'e.safetensors', kind: 'other', present: true, baseModels: ['*'] },
  { name: 'f.safetensors', kind: 'slider', present: false, baseModels: ['*'] },
  { name: 'g.safetensors', kind: 'scene', present: true, baseModels: ['other-model'] },
];

test('pickRandomLoras: mutex per kind', () => {
  const result = pickRandomLoras(basePool, { modelVersion: 'anima-v1.0', count: 3, rng: () => 0 });
  const kinds = result.loras.map((l) => l.kind);
  assert.equal(new Set(kinds).size, kinds.length);
});

test('pickRandomLoras: other excluded and incompatible filtered', () => {
  const result = pickRandomLoras(basePool, { modelVersion: 'anima-v1.0', count: 3, rng: () => 0 });
  assert.ok(!result.loras.some((l) => l.name === 'e.safetensors'));
  assert.ok(!result.loras.some((l) => l.name === 'f.safetensors'));
  assert.ok(!result.loras.some((l) => l.name === 'g.safetensors'));
});

test('pickRandomLoras: count 2 and 3', () => {
  const two = pickRandomLoras(basePool, { modelVersion: 'anima-v1.0', count: 2, rng: () => 0 });
  const three = pickRandomLoras(basePool, { modelVersion: 'anima-v1.0', count: 3, rng: () => 0 });
  assert.equal(two.loras.length, 2);
  assert.equal(three.loras.length, 3);
});

test('pickRandomLoras: locked kind stays', () => {
  const current = {
    style: {
      name: 'a.safetensors',
      kind: 'style' as const,
      strength_model: 0.7,
      strength_clip: 0.7,
      strengthSource: 'hint' as const,
      trigger: 'style_a',
    },
  };
  const unlocked = pickRandomLoras(basePool, {
    modelVersion: 'anima-v1.0',
    count: 2,
    rng: () => 0.99,
  });
  const locked = pickRandomLoras(basePool, {
    modelVersion: 'anima-v1.0',
    count: 2,
    rng: () => 0.99,
    locks: { style: true },
    current,
  });
  assert.equal(locked.picks.style?.name, 'a.safetensors');
  assert.notEqual(unlocked.picks.style?.name, 'a.safetensors');
});

test('pickRandomLoras: excludeKinds skips character', () => {
  const result = pickRandomLoras(basePool, {
    modelVersion: 'anima-v1.0',
    count: 3,
    excludeKinds: ['character'],
    rng: () => 0,
  });
  assert.ok(!result.loras.some((l) => l.kind === 'character'));
});

test('resolveLoraStrength: policy per kind when hint is default 0.8', () => {
  for (const [kind, expected] of Object.entries(LORA_STRENGTH_BY_KIND)) {
    if (kind === 'other') continue;
    const resolved = resolveLoraStrength(kind as keyof typeof LORA_STRENGTH_BY_KIND, { model: 0.8, clip: 0.8 });
    assert.equal(resolved.strength_model, expected);
    assert.equal(resolved.strength_clip, expected);
    assert.equal(resolved.strengthSource, 'policy');
  }
});

test('resolveLoraStrength: manual hint wins', () => {
  const resolved = resolveLoraStrength('action', { model: 0.65, clip: 0.65 });
  assert.equal(resolved.strength_model, 0.65);
  assert.equal(resolved.strengthSource, 'hint');
});

test('pickRandomLoras: strengthSource on every pick', () => {
  const result = pickRandomLoras(basePool, { modelVersion: 'anima-v1.0', count: 2, rng: () => 0 });
  assert.ok(result.loras.length > 0);
  for (const lora of result.loras) {
    assert.ok(lora.strengthSource === 'policy' || lora.strengthSource === 'hint');
  }
});

test('pickRandomLoras: includes style or quality when available', () => {
  const result = pickRandomLoras(basePool, { modelVersion: 'anima-v1.0', count: 2, rng: () => 0.42 });
  assert.ok(result.loras.some((l) => l.kind === 'style' || l.kind === 'quality'));
});

test('pickRandomLoras: excludeKinds can drop visual kinds', () => {
  const result = pickRandomLoras(basePool, {
    modelVersion: 'anima-v1.0',
    count: 2,
    excludeKinds: ['style', 'quality'],
    rng: () => 0.42,
  });
  assert.ok(!result.loras.some((l) => l.kind === 'style' || l.kind === 'quality'));
});

test('appendLoraTriggers deduplicates', () => {
  assert.equal(appendLoraTriggers('hello, char_c', ['char_c', 'newtag']), 'hello, char_c, newtag');
  assert.equal(appendLoraTriggers('char_c', ['char_c']), 'char_c');
});

test('saveLoraPreset: name conflict', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-random-lora-'));
  const home = process.env.LOCAL_AI_HOME;
  const config = process.env.LOCAL_AI_CONFIG;
  // configureCore 的 override 会被 LOCAL_AI_HOME 盖住；测试期间必须摘掉，finally 原样恢复。
  delete process.env.LOCAL_AI_HOME;
  delete process.env.LOCAL_AI_CONFIG;
  configureCore({ root, workstation: path.join(root, 'workstation') });
  try {
    const assets = path.join(root, 'models/comfyui/loras');
    fs.mkdirSync(assets, { recursive: true });
    fs.writeFileSync(path.join(assets, 'a.safetensors'), 'fixture');
    const scripts = path.join(root, 'scripts/comic');
    fs.mkdirSync(scripts, { recursive: true });
    fs.writeFileSync(
      path.join(scripts, 'loras.json'),
      JSON.stringify({ items: { 'a.safetensors': { baseModels: ['base-v1'], kind: 'style' } } }),
    );
    saveLoraPreset({ name: '组合 A', modelVersion: 'base-v1', loras: [{ name: 'a.safetensors', strength_model: 0.7, strength_clip: 0.7 }] });
    assert.throws(
      () =>
        saveLoraPreset({
          name: '组合 A',
          modelVersion: 'base-v1',
          loras: [{ name: 'a.safetensors', strength_model: 0.5, strength_clip: 0.5 }],
        }),
      LoraPresetConflictError,
    );
    saveLoraPreset({
      name: '组合 A',
      modelVersion: 'base-v1',
      overwrite: true,
      loras: [{ name: 'a.safetensors', strength_model: 0.5, strength_clip: 0.5 }],
    });
    assert.equal(listLoraPresets()[0].loras[0].strength_model, 0.5);
  } finally {
    if (home === undefined) delete process.env.LOCAL_AI_HOME;
    else process.env.LOCAL_AI_HOME = home;
    if (config === undefined) delete process.env.LOCAL_AI_CONFIG;
    else process.env.LOCAL_AI_CONFIG = config;
    resetCoreConfig();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('runLoraClassify idempotent on catalog copy', () => {
  const source = path.join(localCatalogRoot(), 'scripts/comic/loras.json');
  if (!fs.existsSync(source)) return;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-classify-'));
  const file = path.join(root, 'loras.json');
  fs.copyFileSync(source, file);
  try {
    runLoraClassify({ file });
    const second = runLoraClassify({ file });
    assert.equal(second.changed, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

function localCatalogRoot(): string {
  const fromEnv = process.env.LOCAL_AI_HOME;
  if (fromEnv) return fromEnv;
  return path.resolve('..');
}