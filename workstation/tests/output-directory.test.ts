import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import { findOutputDirectory } from '../packages/plugin/src/host/output-directory.ts';

const root = resolve('tests/fixture-root');
const output = join(root, 'job', 'output');
const other = join(root, 'other', 'output');
const choose = (candidates: string[], existing: string[]) => findOutputDirectory(candidates, root, p => existing.includes(p));
assert.equal(choose([output], [root, output]), output);
console.log('PASS existing output: opens output directory');
assert.equal(choose([output], [root, join(root, 'job')]), join(root, 'job'));
assert.equal(choose([output, other], [root, other]), other);
console.log('PASS deleted output: nearest in-root ancestor; existing alternate output takes precedence');
assert.equal(choose([output], []), null);
assert.equal(choose([output], [root]), root);
console.log('PASS all candidates missing: root fallback if present; null triggers actionable 404 otherwise; no TypeError');
assert.equal(choose([`${root}-outside/output`], [`${root}-outside`, resolve(root, '..')]), null);
assert.equal(choose([join(root, '..', 'outside')], [resolve(root, '..')]), null);
console.log('PASS sibling-prefix and parent escape: rejected at every fallback step');
