import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { PromptStore } from '../packages/core/src/prompts/store.ts';
import { pickCommunityPrompt } from '../packages/core/src/schedule/community/pick.ts';

test('社区提示词离线组合，保留来源且不泄漏通配符', () => {
  const ids = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const { positive, picks } = pickCommunityPrompt(() => i / 1000);
    assert.equal(positive.split(', ').length, 6);
    assert.match(positive, /^adult [a-z ,\-]+$/);
    assert.ok(picks.plot.id.startsWith('jumbo:'));
    ids.add(picks.character.id);
  }
  assert.ok(ids.size > 500);
});

test('锁定时禁止删除，删除已归档条目同时清除复制登记，备份可以恢复', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-prompt-delete-'));
  try {
    const store = new PromptStore(path.join(root, 'prompts.json'));
    const expected = () => {
      const {library, etag} = store.read();
      return {revision: library.revision, etag};
    };
    const {id} = store.mutate(expected(), {action:'create',content:{
      name:'test', text:'test', source:'test', note:'', polarity:'positive', tags:[],
      categories:{character:[],plot:[],style:[],work:[]}, constraints:{},
    }}).library.entries[0]!;
    store.mutate(expected(), { action:'copy', id, version:'draft', revision:1, format:'text', destination:'test', warningAcknowledged:true });
    store.mutate(expected(), { action:'lock', id, locked:true });
    assert.throws(() => store.mutate(expected(), { action:'delete', id }), /锁定/);
    store.mutate(expected(), { action:'lock', id, locked:false });
    store.mutate(expected(), { action:'archive', id });
    const prev = expected();
    const result = store.mutate(prev, { action:'delete', id });
    assert.equal(result.library.entries.length, 0);
    assert.equal(result.library.copies.length, 0);
    const backup = store.backups().find(b => b.revision === prev.revision)!;
    const restored = store.mutate(expected(), {action:'rollback', backup:backup.name});
    assert.equal(restored.library.entries[0]?.id, id);
    assert.equal(restored.library.copies.length, 1);
  } finally {
    fs.rmSync(root, {recursive:true, force:true});
  }
});

test('角色和场景触发词优先，社区词不覆盖发色职业和地点', () => {
  const draw = () => 0;
  const full = pickCommunityPrompt(draw).positive.split(', ');
  const both = pickCommunityPrompt(draw, {character:true, scene:true}).positive.split(', ');
  assert.deepEqual(both, [full[2], full[4], full[5]]);
  assert.equal(pickCommunityPrompt(draw, {scene:true}).positive.split(', ').length, 5);
  assert.equal(pickCommunityPrompt(draw, {character:true}).positive.split(', ').length, 4);
});
