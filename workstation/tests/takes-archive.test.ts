/**
 * 归档判重：`sameBytes`。运行：node tests/takes-archive.test.ts
 *
 * 为什么需要它：重跑时如果种子和提示词都没变，生成是**确定性的**，
 * 新图与旧图逐字节相同。早先「先归档再下载」会把这份一模一样的文件也归档，
 * 反复重跑就堆一串毫无信息量的重复版本。
 *
 * 这是 e2e 验证时抓到的真问题（实测：同种子重跑 p01.png 前后 sha256 完全相同）。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { sameBytes } from "../packages/core/src/comic/runner.ts";

let pass = 0;
let fail = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass++;
    console.log(`  ✓ ${name}  -> ${a}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}\n      期望 ${e}\n      实际 ${a}`);
  }
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "takes-test-"));
const a = path.join(dir, "a.png");
const b = path.join(dir, "b.png");
const c = path.join(dir, "c.png");
const empty = path.join(dir, "empty.png");

fs.writeFileSync(a, Buffer.from([1, 2, 3, 4, 5]));
fs.writeFileSync(b, Buffer.from([1, 2, 3, 4, 5]));
fs.writeFileSync(c, Buffer.from([1, 2, 3, 4, 6])); // 只差最后一个字节
fs.writeFileSync(empty, Buffer.alloc(0));

console.log("sameBytes（决定这次重跑有没有产生新信息）");
check("内容相同 → true", sameBytes(a, b), true);
check("内容不同（只差 1 字节）→ false", sameBytes(a, c), false);
check("自己比自己 → true", sameBytes(a, a), true);
check("空文件之间 → true", sameBytes(empty, empty), true);
check("空 vs 非空 → false", sameBytes(empty, a), false);

// 长度不同 → 靠 size 短路就返回 false（不必读内容）
const longer = path.join(dir, "longer.png");
fs.writeFileSync(longer, Buffer.from([1, 2, 3, 4, 5, 6]));
check("长度不同 → false", sameBytes(a, longer), false);

console.log("\n读不到时保守处理（宁可多留一份历史，也不要因为比较失败丢掉旧版）");
check("文件不存在 → false", sameBytes(path.join(dir, "nope.png"), a), false);
check("第二个不存在 → false", sameBytes(a, path.join(dir, "nope.png")), false);
check("目录当文件 → false", sameBytes(dir, a), false);

// 大一点的内容，确认不是只比了长度
const big1 = path.join(dir, "big1.bin");
const big2 = path.join(dir, "big2.bin");
const buf = Buffer.alloc(2 * 1024 * 1024, 7);
fs.writeFileSync(big1, buf);
fs.writeFileSync(big2, Buffer.from(buf));
console.log("\n等长但内容不同（长度相等，必须真比内容）");
check("2MB 全同 → true", sameBytes(big1, big2), true);
const big3 = path.join(dir, "big3.bin");
const flipped = Buffer.from(buf);
flipped[1024 * 1024] = 8; // 中间改一个字节，长度不变
fs.writeFileSync(big3, flipped);
check("2MB 中间改 1 字节 → false", sameBytes(big1, big3), false);

fs.rmSync(dir, { recursive: true, force: true });
console.log(`\n通过 ${pass}，失败 ${fail}`);
if (fail) process.exit(1);
