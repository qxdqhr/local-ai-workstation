/**
 * 历史 take 的纯逻辑。运行：node tests/takes.test.ts
 *
 * 文件名既是 id 又是排序键，还是「种子」的载体，所以解析必须稳。
 * 另外 assertTakeId 是**路径穿越的防线** —— 文件名来自 URL/客户端，
 * 不校验就可能被 `../../` 跳出项目目录。
 */
import { parseStamp, seedFromName, assertTakeId } from "../packages/core/src/comic/takes.ts";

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

function throws(name: string, fn: () => unknown) {
  try {
    fn();
    fail++;
    console.log(`  ✗ ${name}  -> 期望抛错，实际没抛`);
  } catch {
    pass++;
    console.log(`  ✓ ${name}  -> 抛错（符合预期）`);
  }
}

console.log("parseStamp（紧凑时间戳 → ISO）");
check("合法", parseStamp("20261010T203045123"), "2026-10-10T20:30:45.123Z");
check("月日补零", parseStamp("20260101T000000000"), "2026-01-01T00:00:00.000Z");
check("位数不对 → null（不编假时间）", parseStamp("20261010T203045"), null);
check("乱码 → null", parseStamp("abc"), null);
check("空 → null", parseStamp(""), null);

console.log("\nseedFromName（从文件名取种子）");
check("普通种子", seedFromName("20261010T203045123-p03-seed12345.png"), "12345");
check("大种子", seedFromName("20261010T203045123-p01-seed2899317901688.png"), "2899317901688");
check("unknown 种子", seedFromName("20261010T203045123-p02-seedunknown.png"), "unknown");
check("没有种子段 → null", seedFromName("20261010T203045123-p02.png"), null);
check("非 png → null", seedFromName("x-seed1.jpg"), null);

console.log("\nassertTakeId（路径穿越防线）");
check("我们生成的形状放行", assertTakeId("20261010T203045123-p03-seed12345.png"), "20261010T203045123-p03-seed12345.png");
throws("拒绝 ../ 穿越", () => assertTakeId("../../../comic.json"));
throws("拒绝绝对路径", () => assertTakeId("D:\\evil.png"));
throws("拒绝正斜杠", () => assertTakeId("sub/dir-seed1.png"));
throws("拒绝反斜杠", () => assertTakeId("sub\\dir-seed1.png"));
throws("拒绝隐藏文件", () => assertTakeId(".hidden-seed1.png"));
throws("拒绝不以 png 结尾", () => assertTakeId("20261010T203045123-p03-seed12345.jpg"));
throws("拒绝空串", () => assertTakeId(""));
throws("拒绝只有 seed 段", () => assertTakeId("seed1.png"));

console.log("\n排序语义：文件名前缀字典序必须等于时间序");
const names = [
  "20261010T203045123-p03-seed1.png",
  "20261010T203046000-p03-seed2.png",
  "20261010T203100000-p03-seed3.png",
];
const sorted = [...names].sort();
check("字典序 = 时间序", sorted, names);

console.log(`\n通过 ${pass}，失败 ${fail}`);
if (fail) process.exit(1);
