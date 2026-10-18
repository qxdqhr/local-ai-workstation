/**
 * 「采用某一版」必须先归档当前版。运行：node tests/promote-archive.test.ts
 *
 * 为什么需要它：界面两处都写着「当前版会进历史，可再换回」。
 * 而最初的 `promoteTake` 是一句裸的 `copyFileSync(src, dst)` —— 没有归档。
 * 于是只要当前图不是 runner 产生的（手工放进去的、或早于归档机制就存在的），
 * 点一下「采用」就把它**永久删掉**，而界面告诉用户这是安全的。
 * 那是 critique 唯一一处「把丢工作说成安全」的路径（P1）。
 *
 * 这个测试直接盯住那个不变量：**采用之后，被替换掉的那张图必须能在历史里找到。**
 * 它不依赖 runner、不依赖 ComfyUI，也不碰真实项目目录（全程用临时目录）。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promoteTake, listTakes } from "../packages/core/src/comic/takes.ts";
import { panelFile, takeDir } from "../packages/core/src/comic/paths.ts";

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

// ── 临时项目骨架：spec 只需存在，路径都从它的目录推导 ──────────────────
const root = fs.mkdtempSync(path.join(os.tmpdir(), "promote-test-"));
const specPath = path.join(root, "comic.json");
fs.writeFileSync(specPath, "{}", "utf8");

const panelId = "p01";
const panels = path.join(root, "panels");
fs.mkdirSync(panels, { recursive: true });

const live = panelFile(specPath, panelId);

/** 造一个「历史版本」文件，内容用可区分的字节。 */
function makeTake(name: string, bytes: number[]) {
  const dir = takeDir(specPath, panelId);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), Buffer.from(bytes));
  return name;
}

const bytesOf = (p: string) => [...fs.readFileSync(p)];

console.log("采用某一版：被替换掉的当前版必须进历史");

// 场景 1：当前图是「手工放进去的」（不是 runner 产生的）
fs.writeFileSync(live, Buffer.from([1, 1, 1]));
const t1 = makeTake("20260101T000000000-p01-seed111.png", [2, 2, 2]);

promoteTake(specPath, panelId, t1);

check("采用后当前版 = 那一版的内容", bytesOf(live), [2, 2, 2]);

const takesAfter = listTakes(specPath, panelId);
const archivedContents = takesAfter.map((t) =>
  bytesOf(path.join(takeDir(specPath, panelId), t.id)),
);

check(
  "被替换的旧内容 [1,1,1] 仍能在历史里找到（这就是「可再换回」）",
  archivedContents.some((c) => JSON.stringify(c) === JSON.stringify([1, 1, 1])),
  true,
);
check("历史里有 2 版（原来的 111 那版 + 新归档进来的当前版）", takesAfter.length, 2);

// 场景 2：连着采用两次，第一版的旧图仍不丢（能一路换回去）
const t2 = makeTake("20260102T000000000-p01-seed222.png", [3, 3, 3]);
promoteTake(specPath, panelId, t2);
check("第二次采用后当前版 = [3,3,3]", bytesOf(live), [3, 3, 3]);

const contents2 = listTakes(specPath, panelId).map((t) =>
  bytesOf(path.join(takeDir(specPath, panelId), t.id)),
);
check(
  "两次采用之后，[1,1,1] 和 [2,2,2] 都还在历史里",
  JSON.stringify([
    contents2.some((c) => JSON.stringify(c) === JSON.stringify([1, 1, 1])),
    contents2.some((c) => JSON.stringify(c) === JSON.stringify([2, 2, 2])),
  ]),
  JSON.stringify([true, true]),
);

// 场景 3：拿第一次那版换回去 —— 端到端反悔
const oldest = listTakes(specPath, panelId).filter((t) => t.seed === "111")[0];
if (oldest) {
  promoteTake(specPath, panelId, oldest.id);
  check("换回 seed111 那一版后当前版 = [2,2,2]", bytesOf(live), [2, 2, 2]);
} else {
  fail++;
  console.log("  ✗ 找不到 seed111 那一版，无法验证回退");
}

// 场景 4：不存在的 take 必须抛错，且不能动当前版
const before = bytesOf(live);
try {
  promoteTake(specPath, panelId, "20990101T000000000-p01-seed999.png");
  fail++;
  console.log("  ✗ 采用不存在的版本 -> 期望抛错，实际没抛");
} catch {
  pass++;
  console.log("  ✓ 采用不存在的版本 -> 抛错");
}
check("抛错之后当前版没被动过", bytesOf(live), before);

// 场景 5：上限仍然是 5（归档不能无限堆）
/*
 * ⚠️ 时间戳必须**晚于**现在。
 *
 * pruneTakes 用文件名前缀的字典序当时间序来裁最旧的几版，
 * 而 archiveCurrent 写入的归档用的是**当前时间**。
 * 如果测试造的历史文件用了过去的日期（比如写死 20260301），
 * 它们会被判成「最旧」，在 promote 内部的归档+裁剪里先被删掉，
 * 于是 copyFileSync 拿到一个已经不存在的源 → ENOENT。
 * （第一版测试就是这么挂的，而且挂得很有误导性：错误看起来像「采用坏了」。）
 *
 * 另外要注意：**必须「造一版 → 立刻采用」**，不能先把 N 版都造出来再逐个采用，
 * 那样中间几版会被裁剪掉。
 */
const future = (i: number) =>
  `20990${i}01T000000000-p01-seed91${i}.png`;
for (let i = 0; i < 8; i++) {
  const t = makeTake(future(i), [9, i]);
  promoteTake(specPath, panelId, t);
}
check("反复采用后历史不超过 MAX_TAKES(5)", listTakes(specPath, panelId).length <= 5, true);
check("反复采用后历史恰好是 5", listTakes(specPath, panelId).length, 5);

fs.rmSync(root, { recursive: true, force: true });

console.log(`\n通过 ${pass}，失败 ${fail}`);
if (fail > 0) process.exit(1);
