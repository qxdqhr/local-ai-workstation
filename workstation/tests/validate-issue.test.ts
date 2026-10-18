/**
 * 校验条目「[格 id] 原因」格式的解析。运行：node tests/validate-issue.test.ts
 *
 * 这个格式是界面「[p03] 原因 → [跳到这一格]」的依据，
 * 也是命令行输出的依据。格式一旦漂掉，界面上就点不动了，
 * 所以把解析和「前缀是否真的带得出来」都钉住。
 */
import { splitIssue, formatReport } from "../packages/core/src/comic/validate.ts";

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

console.log("splitIssue（带格 id）");
check("基本", splitIssue("[p03] 还没填画面描述"), { panelId: "p03", text: "还没填画面描述" });
check("多位数格号", splitIssue("[p12] 缺 scene"), { panelId: "p12", text: "缺 scene" });
check(
  "正文里还有方括号也不影响（只吃第一个前缀）",
  splitIssue("[p03] 剧情段含分格词 [grid, panel 1]"),
  { panelId: "p03", text: "剧情段含分格词 [grid, panel 1]" },
);
check("前缀后紧跟内容（无空格）", splitIssue("[p01]缺 scene"), { panelId: "p01", text: "缺 scene" });

console.log("\nsplitIssue（不带格 id）");
check("普通条目", splitIssue("漫画定义缺字段 style_tag"), {
  panelId: null,
  text: "漫画定义缺字段 style_tag",
});
check("空串", splitIssue(""), { panelId: null, text: "" });
check("开括号但没闭括号 → 不当前缀", splitIssue("[p03 还没填"), {
  panelId: null,
  text: "[p03 还没填",
});

console.log("\nformatReport（命令行输出要把前缀渲染成人读的样子）");
const multi = formatReport({
  spec: "comic.json",
  panelCount: 2,
  pageCount: 1,
  distinctSegments: { persona: 1, style: 1, scene: 2, seed: 2 },
  duplicateGroups: [],
  errors: ["[p03] 还没填画面描述（占位文字不能出图）", "漫画定义缺字段 style_tag"],
  warnings: ["[p01] 还没有出图"],
  ok: false,
});
check("错误行用 p03: 形式，不显示方括号", multi.includes("  [错误] p03: 还没填画面描述（占位文字不能出图）"), true);
check("无格 id 的错误原样输出", multi.includes("  [错误] 漫画定义缺字段 style_tag"), true);
check("警告行同样处理", multi.includes("  [警告] p01: 还没有出图"), true);
check("结果里不应残留机器前缀", multi.includes("[p03]"), false);

console.log(`\n通过 ${pass}，失败 ${fail}`);
if (fail) process.exit(1);
