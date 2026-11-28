import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const probe = 'packages/core/src/__build_gate_probe.ts';
assert.equal(fs.existsSync(probe), false);
const artifact = 'packages/plugin/dist/host.js';
const before = fs.readFileSync(artifact);
try {
  for (const [label, source, diagnostic] of [
    ['boundaries', "import '../../ui/src/tabs.ts';", 'core-not-to-view'],
    ['types', 'const probe: number = "wrong"; export { probe };', 'TS2322'],
  ]) {
    fs.writeFileSync(probe, source);
    const result = spawnSync(process.execPath, ['packages/plugin/scripts/build.mjs'], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.ok((result.stdout + result.stderr).includes(diagnostic));
    assert.ok(!result.stdout.includes('[build] ok'));
    assert.deepEqual(fs.readFileSync(artifact), before);
    console.log(`${label}: rejected injected error; artifacts unchanged`);
  }
} finally {
  fs.unlinkSync(probe);
}
console.log('build gates: 2 passed, 0 failed');
