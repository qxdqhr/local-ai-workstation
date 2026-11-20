/**
 * 动捕 / Remix 分区核心常量与路由。运行：node tests/mocap-remix.test.ts
 */
import assert from 'node:assert/strict';
import { FMW_REMIX_GUIDE } from '../packages/core/src/remix/guide.ts';
import { sectionForPath } from '../packages/ui/src/tabs.ts';

assert.equal(sectionForPath('/mocap'), 'mocap');
assert.equal(sectionForPath('/remix'), 'remix');
assert.equal(FMW_REMIX_GUIDE.bpm, 132);
assert.equal(FMW_REMIX_GUIDE.key, 'Fm');
assert.deepEqual(FMW_REMIX_GUIDE.pentatonicNotes, ['F', 'A♭', 'B♭', 'C', 'E♭']);
assert.ok(FMW_REMIX_GUIDE.melodyRules.length >= 3);
assert.ok(FMW_REMIX_GUIDE.chordRules.some((rule) => rule.title.includes('三音')));

console.log('mocap-remix core checks passed');