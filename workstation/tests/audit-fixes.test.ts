/**
 * 审计修复的回归测试（2026-11-20，engineering-audit 19 项）。
 *
 * 只测「用户能感知 / 出错会伤人」的行为：
 * - 跨站请求必须被拦（AUDIT-001）
 * - 服务清单只能有一个来源，端口不能各写一份（AUDIT-002）
 * - 每个服务必须声明 lifecycle（AUDIT-003）
 * - 日志按级别过滤、带模块名（AUDIT-005）
 * - token 只以掩码形式出现在日志/界面（AUDIT-009）
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { SERVICE_DEFAULTS, SERVICE_IDS } from '../packages/core/src/types.ts';
import { DEFAULT_SERVICES, SERVICE_IDS as SETTINGS_IDS } from '../packages/core/src/settings.ts';
import { createLogger } from '../packages/core/src/log.ts';
import { maskToken } from '../packages/core/src/civitai-token.ts';
import { requestGate } from '../packages/server/src/request-gate.ts';

const sameOriginHeaders = { host: '127.0.0.1:3000', 'sec-fetch-site': 'same-origin' };

test('AUDIT-001 跨站请求被拒绝（Sec-Fetch-Site: cross-site）', () => {
  // <img src="http://127.0.0.1:3000/api/comic/x/export"> 就是这种：不带 Origin，带 cross-site
  const gate = requestGate({ host: '127.0.0.1:3000', 'sec-fetch-site': 'cross-site' });
  assert.equal(gate?.status, 403);
  assert.match(gate?.error ?? '', /cross-site/);
});

test('AUDIT-001 同源与旧客户端（无 Sec-Fetch-Site）放行', () => {
  assert.equal(requestGate(sameOriginHeaders), null);
  assert.equal(requestGate({ host: '127.0.0.1:3000' }), null);
  assert.equal(requestGate({ host: '127.0.0.1:3000', 'sec-fetch-site': 'none' }), null);
});

test('AUDIT-001 带 Origin 的跨源请求仍然拒绝', () => {
  const gate = requestGate({ host: '127.0.0.1:3000', origin: 'https://evil.example' });
  assert.equal(gate?.status, 403);
  assert.match(gate?.error ?? '', /cross-origin/);
});

test('AUDIT-002 服务清单只有一个来源：设置默认值必须与 SERVICE_DEFAULTS 对齐', () => {
  assert.deepEqual([...SETTINGS_IDS].sort(), [...SERVICE_IDS].sort());
  for (const item of SERVICE_DEFAULTS) {
    assert.equal(DEFAULT_SERVICES[item.id]?.port, item.port, `${item.id} 端口在两处不一致`);
    assert.equal(DEFAULT_SERVICES[item.id]?.enabled, true);
  }
  // 端口不允许撞车
  const ports = SERVICE_DEFAULTS.map((item) => item.port);
  assert.equal(new Set(ports).size, ports.length, '服务端口有重复');
});

test('AUDIT-003 每个服务都声明 lifecycle，纯 CPU 服务不占 GPU', () => {
  for (const item of SERVICE_DEFAULTS) {
    assert.ok(item.lifecycle === 'child' || item.lifecycle === 'detached', `${item.id} 缺少 lifecycle`);
  }
  const lyric = SERVICE_DEFAULTS.find((item) => item.id === 'lyricgrid');
  assert.equal(lyric?.gpu, false);
  assert.equal(lyric?.lifecycle, 'detached');
});

test('AUDIT-005 日志按 WS_LOG_LEVEL 过滤，并带模块名', () => {
  const original = process.env.WS_LOG_LEVEL;
  const lines: string[] = [];
  const write = process.stdout.write.bind(process.stdout);
  const errWrite = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((chunk: string) => { lines.push(String(chunk)); return true; }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: string) => { lines.push(String(chunk)); return true; }) as typeof process.stderr.write;
  try {
    process.env.WS_LOG_LEVEL = 'warn';
    const log = createLogger('schedule');
    log.info('这条不该出现');
    log.warn('目录创建失败', { dir: 'x' });
    assert.equal(lines.length, 1, 'info 在 warn 级别下不该输出');
    assert.match(lines[0], /WARN\s+schedule 目录创建失败 dir=x/);

    lines.length = 0;
    const quiet = createLogger('quiet');
    quiet.debug('调试');
    assert.equal(lines.length, 0);
  } finally {
    process.stdout.write = write;
    process.stderr.write = errWrite;
    if (original === undefined) delete process.env.WS_LOG_LEVEL;
    else process.env.WS_LOG_LEVEL = original;
  }
});

test('AUDIT-009 token 只以掩码形式出现', () => {
  assert.equal(maskToken(''), '');
  assert.equal(maskToken('short'), '*****');
  const masked = maskToken('abcdef1234567890abcdef');
  assert.equal(masked, 'abcd…ef');
  assert.ok(!masked.includes('1234567890'));
});
