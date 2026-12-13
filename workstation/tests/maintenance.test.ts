/**
 * 数据保留与健康检查的回归测试（2026-11-20 优化项）。
 *
 * 守两件事：
 * 1. 计划文件内容没变时**不应该**产生新备份（曾经一天 11,600 个）
 * 2. 维护脚本按天数清理备份/日志，且不碰用户产物
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { configureCore, resetCoreConfig } from '../packages/core/src/config.ts';

async function withRoot(run: (root: string) => void | Promise<void>): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-maint-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  delete process.env.LOCAL_AI_HOME;
  resetCoreConfig();
  configureCore({ root, workstation: path.join(root, 'workstation') });
  fs.mkdirSync(path.join(root, 'workstation', 'data', 'logs'), { recursive: true });
  fs.mkdirSync(path.join(root, 'workstation', 'data', 'jobs'), { recursive: true });
  fs.mkdirSync(path.join(root, 'workstation', 'data', 'schedule', 'backups'), { recursive: true });
  try {
    // 必须 await：不然 finally 会在测试体跑完之前就把临时目录删掉
    await run(root);
  } finally {
    resetCoreConfig();
    if (prevHome === undefined) delete process.env.LOCAL_AI_HOME;
    else process.env.LOCAL_AI_HOME = prevHome;
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('计划保存：内容没变不写盘、不产生新备份', async () => {
  await withRoot(async (root) => {
    const { loadPlans, savePlans } = await import('../packages/core/src/schedule/store.ts');
    const plans = loadPlans();
    const backupsDir = path.join(root, 'workstation', 'data', 'schedule', 'backups');
    const before = fs.readdirSync(backupsDir).length;

    // 同一个内容的重复保存：不应该再长备份
    savePlans(structuredClone(plans));
    savePlans(structuredClone(plans));
    savePlans(structuredClone(plans));
    const after = fs.readdirSync(backupsDir).length;
    assert.equal(after, before, `重复保存不应增加备份（${before} → ${after}）`);

    // 真的改内容：每天最多一份
    const changed = structuredClone(plans);
    changed[0].enabled = !changed[0].enabled;
    savePlans(changed);
    const afterChange = fs.readdirSync(backupsDir).length;
    assert.ok(afterChange <= before + 1, `改内容最多加一份备份（${before} → ${afterChange}）`);
  });
});

test('维护：超过保留期的备份与日志被清理，产物目录不动', async () => {
  await withRoot(async (root) => {
    const backupsDir = path.join(root, 'workstation', 'data', 'schedule', 'backups');
    const logsDir = path.join(root, 'workstation', 'data', 'logs');
    const old = Date.now() - 40 * 86_400_000;

    const oldBackup = path.join(backupsDir, '2026-01-01.json');
    fs.writeFileSync(oldBackup, '{}');
    fs.utimesSync(oldBackup, old / 1000, old / 1000);
    const freshBackup = path.join(backupsDir, '2026-11-20.json');
    fs.writeFileSync(freshBackup, '{}');

    const oldLog = path.join(logsDir, 'old.log');
    fs.writeFileSync(oldLog, 'x'.repeat(128));
    fs.utimesSync(oldLog, old / 1000, old / 1000);
    const freshLog = path.join(logsDir, 'today.log');
    fs.writeFileSync(freshLog, 'y');

    // 用户产物：不该被清
    const panels = path.join(root, 'projects', 'comic', 'demo', 'panels');
    fs.mkdirSync(panels, { recursive: true });
    const panel = path.join(panels, 'p01.png');
    fs.writeFileSync(panel, 'png');
    fs.utimesSync(panel, old / 1000, old / 1000);

    const { runMaintenance } = await import('../packages/core/src/maintenance.ts');

    const dry = runMaintenance({ dryRun: true });
    assert.equal(dry.backups, 1);
    assert.ok(fs.existsSync(oldBackup), '预览不能删除计划备份');
    assert.equal(dry.logs, 1, 'dryRun 应统计到 1 个超期日志');
    assert.ok(fs.existsSync(oldLog), 'dryRun 不删文件');

    const result = runMaintenance({ backupDays: 14, logDays: 7, jobDays: 30, exportDays: 30 });
    assert.equal(result.logs, 1);
    assert.equal(fs.existsSync(oldLog), false, '超期日志应被删');
    assert.equal(fs.existsSync(freshLog), true, '当天日志要留');
    assert.equal(fs.existsSync(oldBackup), false, '超期备份应被删');
    assert.equal(fs.existsSync(freshBackup), true, '当天备份要留');
    assert.equal(fs.existsSync(panel), true, '分格产物绝不清理');
  });
});

test('健康检查：返回队列/计划/磁盘三块，且不抛错', async () => {
  await withRoot(async () => {
    const { healthPayload } = await import('../packages/core/src/health.ts');
    const payload = await healthPayload();
    assert.equal(payload.ok, true);
    assert.ok(payload.queue && typeof payload.queue.total === 'number');
    assert.ok(Array.isArray(payload.plans) && payload.plans.length >= 5);
    assert.ok(payload.disk && typeof payload.disk.logsBytes === 'number');
    assert.ok(payload.disk.backupsCount >= 0);
  });
});
