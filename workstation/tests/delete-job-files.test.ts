/**
 * 「删除记录 + 原图」的核心逻辑。运行：node tests/delete-job-files.test.ts
 *
 * 这条路径不可恢复，所以只钉三件事：
 *   1. output/ 真的被删，记录文件也真的被删；
 *   2. 作业目录本身还在（日志与 input/ 留着，方便回溯）；
 *   3. 进行中的作业拒绝删除，且一个文件都不动。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-delete-job-'));
process.env.LOCAL_AI_HOME = root;

const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
configureCore({ root, workstation: root });
const { PATHS } = await import('../packages/core/src/paths.ts');
const { writeJob, deleteJobWithOutputs } = await import('../packages/core/src/store.ts');
type Job = import('../packages/core/src/types.ts').Job;

const now = new Date().toISOString();
const id = '20261117-000000-test';
/* jobDir = <projectDir>/jobs/<id>；output 在它下面（simple 作业则按 workJobs 推导） */
const projectDir = path.join(root, 'projects', 'simple');
const jobDir = path.join(projectDir, 'jobs', id);
const outDir = path.join(jobDir, 'output');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'pic.png'), Buffer.from('89504e470d0a1a0a', 'hex'));
fs.writeFileSync(path.join(jobDir, 'log.txt'), 'log', 'utf8');

const job: Job = {
  id,
  type: 'image',
  title: '删除测试',
  status: 'succeeded',
  createdAt: now,
  updatedAt: now,
  input: { projectDir },
  output: { files: ['pic.png'] },
};
writeJob(job);
const record = path.join(PATHS.jobsDir, `${id}.json`);
assert.equal(fs.existsSync(record), true);

assert.equal(deleteJobWithOutputs(id), true);
assert.equal(fs.existsSync(record), false, '记录要删掉');
assert.equal(fs.existsSync(outDir), false, 'output/ 要整目录删掉');
assert.equal(fs.existsSync(jobDir), true, '作业目录要留着（日志/input 回溯用）');
assert.equal(fs.existsSync(path.join(jobDir, 'log.txt')), true);

// 进行中：拒绝，且什么都不动
const runId = '20261117-000001-run';
const runJobDir = path.join(projectDir, 'jobs', runId);
fs.mkdirSync(path.join(runJobDir, 'output'), { recursive: true });
fs.writeFileSync(path.join(runJobDir, 'output', 'keep.png'), Buffer.from('89504e470d0a1a0a', 'hex'));
const running: Job = { ...job, id: runId, status: 'running', output: { files: ['keep.png'] } };
writeJob(running);
assert.throws(() => deleteJobWithOutputs(running.id), /进行中/);
assert.equal(fs.existsSync(path.join(runJobDir, 'output', 'keep.png')), true, '拒绝时不能动文件');
assert.equal(fs.existsSync(path.join(PATHS.jobsDir, `${running.id}.json`)), true, '拒绝时记录还在');

fs.rmSync(root, { recursive: true, force: true });
resetCoreConfig();
console.log('delete-job-files: 全部通过');
