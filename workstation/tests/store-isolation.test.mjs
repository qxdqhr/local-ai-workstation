import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root = fs.mkdtempSync(path.resolve('tests/store-fixture-'));
let queue;
const errors = [];
const originalError = console.error;
console.error = (...args) => errors.push(args.join(' '));
const bundleDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-store-'));
const bundleFile = path.join(bundleDir, 'store-queue.mjs');

try {
  const result = await build({
    stdin: {
      contents: `export * from './packages/core/src/store.ts'; export * from './packages/core/src/queue.ts';`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    plugins: [
      {
        name: 'controlled-io',
        setup(b) {
          b.onResolve({ filter: /runners\.ts$/ }, () => ({ path: 'runners', namespace: 'fixture' }));
          b.onResolve({ filter: /^\.\/(paths\.ts|review|runners|voices|services|proc|comfy-cancellation|store)(\.ts)?$/ }, (a) => {
            // 只替换 packages/core/src 顶层自己的 ./store 等依赖：
            // 不过滤 importer 时 prompts/import-comic.ts 的 ./store.ts 也会被 stub 掉（2026-11-19）
            if (!/packages[\\/]core[\\/]src[\\/][^\\/]+\.ts$/.test(a.importer ?? '')) return undefined;
            return {
              path: a.path.replace(/^\.\//, '').replace(/\.ts$/, ''),
              namespace: 'fixture',
            };
          });
          b.onLoad({ filter: /.*/, namespace: 'fixture' }, (a) => {
            const storeAbs = path.resolve('packages/core/src/store.ts').replaceAll('\\', '/');
            const sources = {
              paths: `export const PATHS=${JSON.stringify({ jobsDir: root, logsDir: root, workJobs: root })}; export function jobDir(){return ${JSON.stringify(root)}}; export function jobWorkDir(){return ${JSON.stringify(root)}}`,
              review: 'export function continueCharacter(){}',
              voices: 'export function ensureCharacterDefaults(){}',
              proc: 'export class Cancelled extends Error {}; export async function runCommand(){throw new Error("runCommand 不该在夹具里被调用")}',
              services:
                'export class GpuLeaseBusyError extends Error{};export async function withGpuLease(_x,fn){return fn()} export async function gpuBlocker(){return null} export async function releaseIdle(){} export async function stopOwnedAll(){}',
              'comfy-cancellation':
                'export class ComfyExecutionUnknown extends Error {} export function observeComfy(_s,fn){return fn()} export function ownedPrompts(){return[]}',
              store: `export * from '${storeAbs}';`,
              runners: `import {updateJob} from '${storeAbs}'; async function run(j){await updateJob(j.id,x=>({...x,status:'succeeded'}))} export {run as runImage,run as runModel,run as runTts,run as runAnimate,run as runCharacterPrepare,run as runCharacterTrain};`,
            };
            return { contents: sources[a.path] ?? 'export {}', loader: 'js', resolveDir: process.cwd() };
          });
        },
      },
    ],
  });
  fs.writeFileSync(bundleFile, result.outputFiles[0].text);
  delete globalThis.__wsBooted;
  queue = await import(pathToFileURL(bundleFile).href);
  const good = {
    id: 'healthy',
    type: 'image',
    status: 'queued',
    title: 'healthy',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    input: {},
  };
  queue.writeJob(good);
  fs.writeFileSync(path.join(root, 'truncated.json'), '{"id":');
  fs.writeFileSync(path.join(root, 'invalid.json'), JSON.stringify({ ...good, id: 'invalid', input: [] }));
  assert.equal(queue.listJobs().length, 1);
  assert.deepEqual(
    queue.scanJobs().diagnostics.map((x) => path.basename(x.file)).sort(),
    ['invalid.json', 'truncated.json'],
  );
  assert.throws(() => queue.writeJob({ ...good, id: 'truncated' }), /truncated.json/);
  assert.throws(() => queue.readJob('invalid'), /invalid.json/);
  queue.boot();
  for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r));
  assert.equal(queue.readJob('healthy').status, 'succeeded');
  assert.equal(fs.readFileSync(path.join(root, 'truncated.json'), 'utf8'), '{"id":');
  assert(errors.some((x) => x.includes('truncated.json')));
  console.log(
    'PASS A08: truncated JSON + invalid structure isolated; healthy job listed and scheduled to succeeded; diagnostic paths available; corrupt bytes unchanged; overwrite rejected',
  );
} finally {
  await queue?.dispose();
  console.error = originalError;
  for (const name of fs.readdirSync(root)) fs.unlinkSync(path.join(root, name));
  fs.rmdirSync(root);
  fs.rmSync(bundleDir, { recursive: true, force: true });
}