import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export async function buildRuntime() {
 await build({entryPoints:[fileURLToPath(new URL('../server/src/index.ts',import.meta.url))],outdir:fileURLToPath(new URL('.runtime',import.meta.url)),bundle:true,platform:'node',format:'esm',packages:'external',tsconfig:fileURLToPath(new URL('../../tsconfig.json',import.meta.url))});
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
 const syntax=spawnSync(process.execPath,['--check',fileURLToPath(new URL('server.mjs',import.meta.url))],{stdio:'inherit'});
 if(syntax.status!==0)process.exit(syntax.status ?? 1);
 await buildRuntime();
 const result=spawnSync(process.execPath,['node_modules/next/dist/bin/next','build','packages/web','--webpack'],{stdio:'inherit'});
 process.exitCode=result.status ?? 1;
}
