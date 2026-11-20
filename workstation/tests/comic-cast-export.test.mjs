import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { resolvePython } from '../packages/core/src/comic/python.ts';
const python = resolvePython();
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-cast-export-'));
try {
  const run = path.join(root, 'runs', 'variant');
  fs.mkdirSync(path.join(run, 'pages'), { recursive: true });
  fs.writeFileSync(path.join(run, 'pages', 'page_01.png'), 'export fixture');
  fs.writeFileSync(path.join(run, 'comic.json'), JSON.stringify({ characterMode: 'cast-v1', characterRevision: 1, characters: [{ id: 'a', name: 'Old name', positive: 'old' }], commonPrompt: 'common', panels: [{ id: 'p01', scene: 'walking', cast: ['a'] }] }));
  fs.writeFileSync(path.join(root, 'characters.json'), JSON.stringify({ revision: 2, characters: [{ id: 'a', name: 'Current name', positive: 'current prompt' }] }));
  const zip = path.join(root, 'review.zip');
  execFileSync(python, [path.resolve('../scripts/comic/comic.py'), 'export', path.join(run, 'comic.json'), '--out', zip, '--include-spec'], { encoding: 'utf8', windowsHide: true });
  const result = JSON.parse(execFileSync(python, ['-c', 'import sys,json,zipfile; z=zipfile.ZipFile(sys.argv[1]); print(json.dumps({"spec":json.loads(z.read("comic.json")),"manifest":z.read("manifest.txt").decode("utf-8")}))', zip], { encoding: 'utf8', windowsHide: true }));
  assert.equal(result.spec.characters[0].positive, 'current prompt');
  assert.equal(result.spec.characterRevision, 2);
  assert(result.manifest.includes('Current name') && result.manifest.includes('common'));
  assert(!result.manifest.includes('Old name'));
  assert.equal(JSON.parse(fs.readFileSync(path.join(run, 'comic.json'), 'utf8')).characters[0].name, 'Old name');
  console.log('PASS cast export: current shared roster is archived and described; saved group snapshot remains untouched');
} finally { fs.rmSync(root, { recursive: true, force: true }); }
