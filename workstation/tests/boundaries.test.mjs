import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const cases=[['packages/plugin/src/client/__boundary_probe.ts',"import '../host/index';",'plugin-client-not-to-host'],['packages/plugin/src/host/__boundary_probe.ts',"import '../client/index';",'plugin-host-not-to-client'],['packages/ui/src/__boundary_probe.ts',"import '../../plugin/src/host/index';",'ui-not-to-plugin']];
for(const [file,source,rule] of cases){
 assert(!fs.existsSync(file));
 try {fs.writeFileSync(file,source);const r=spawnSync(process.execPath,['node_modules/dependency-cruiser/bin/dependency-cruiser.mjs','packages','--config','.dependency-cruiser.cjs'],{encoding:'utf8'});assert.notEqual(r.status,0);assert.match(r.stdout+r.stderr,new RegExp(rule));console.log(`PASS ${rule}: injected import rejected`);}
 finally {fs.unlinkSync(file);}
}
console.log('boundaries: 3 passed, 0 failed; probes removed');
