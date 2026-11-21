/**
 * 一次性的 A/B 实验：定位「背景大片纯色」到底是不是固定提示词造成的（2026-11-21）。
 *
 * 对同一格（同 seed、同 LoRA）跑三种 scene：
 *   A 现状（close-up + keep headroom + 40-70%）
 *   B 去掉固定尾缀
 *   C 段尾改成密度导向 + 明确背景
 * 每次出图后量「最大单色占比」，写到 work/tmp/flat-ab.json。
 */
import fs from 'node:fs';
import path from 'node:path';

const project = 'hot-1121-276676';
const panelId = 'p21';
const specPath = `D:/Local_AI/projects/comic/${project}/comic.json`;
const backup = 'D:/Local_AI/work/tmp/comic-backup-uno.json';
const out = 'D:/Local_AI/work/tmp/flat-ab.json';

const base = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const panel = base.panels.find((p) => p.id === panelId);
const original = panel.scene;

const TAIL = 'no extreme close-up, no face filling the frame, keep headroom, character occupies 40-70% of frame';
const stripped = original.replace(TAIL, '').replace(/,\s*$/, '').trim();
const density = `${stripped}, detailed classroom background clearly visible behind her, character occupies 60-80% of frame`;
const variants = [
  { key: 'A', label: '现状（close-up + keep headroom + 40-70%）', scene: original },
  { key: 'B', label: '去掉固定尾缀', scene: stripped },
  { key: 'C', label: '密度导向 + 明确背景', scene: density },
];

const results = [];

function writeScene(scene) {
  base.panels = base.panels.map((p) => (p.id === panelId ? { ...p, scene } : p));
  fs.writeFileSync(specPath, `${JSON.stringify(base, null, 1)}\n`, 'utf8');
}

for (const variant of variants) {
  writeScene(variant.scene);
  const dest = `D:/Local_AI/work/tmp/flat-ab-${variant.key}.png`;
  const { execFileSync } = await import('node:child_process');
  execFileSync(
    'node',
    ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', 'packages/core/src/comic/cli.ts', 'gen', project, '--only', panelId, '--force'],
    { cwd: 'D:/Local_AI/workstation', stdio: 'pipe', env: { ...process.env, LOCAL_AI_HOME: 'D:/Local_AI' } },
  );
  fs.copyFileSync(`D:/Local_AI/projects/comic/${project}/panels/${panelId}.png`, dest);
  results.push({ key: variant.key, label: variant.label, scene: variant.scene, png: dest });
}

// 恢复原 spec
fs.copyFileSync(backup, specPath);
fs.writeFileSync(out, `${JSON.stringify(results, null, 2)}\n`, 'utf8');
console.log('实验完成，结果在', out);
