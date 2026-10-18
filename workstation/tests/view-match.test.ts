/**
 * 「作业属不属于当前视图」的路径比较。运行：node tests/view-match.test.ts
 *
 * 这段逻辑决定「A 组跑完的完成角标会不会挂到 B 组的同名格上」，
 * 错了不会报错、只会显示假状态，所以必须钉住。
 */
import { sameView, specDirOf } from "../packages/ui/src/comic/view-match.ts";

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

const BASE_DIR = "D:\\Local_AI\\projects\\comic\\ktn_test";
const BASE_SPEC = `${BASE_DIR}\\comic.json`;
const RUN_DIR = `${BASE_DIR}\\runs\\comic_panel-20261010-015239`;
const RUN_SPEC = `${RUN_DIR}\\comic.json`;

console.log("specDirOf（把文件路径归一成目录）");
check("基准 spec → 基准目录", specDirOf(BASE_SPEC), specDirOf(BASE_DIR));
check("组 spec → 组目录", specDirOf(RUN_SPEC), specDirOf(RUN_DIR));
check("正斜杠也认", specDirOf("D:/Local_AI/projects/comic/ktn_test/comic.json"), specDirOf(BASE_DIR));
check("结尾多分隔符不影响", specDirOf(`${BASE_DIR}\\`), specDirOf(BASE_DIR));
check("大小写不影响", specDirOf("d:\\local_ai\\PROJECTS\\comic\\ktn_test\\comic.json"), specDirOf(BASE_DIR));
check("只有文件名时剥成空串", specDirOf("comic.json"), "");

console.log("\nsameView（核心判据）");
check("同一份 spec → true", sameView(BASE_SPEC, BASE_DIR), true);
check("同一个组 → true", sameView(RUN_SPEC, RUN_DIR), true);
check("基准作业 vs 某组视图 → false（这就是那个假角标的 bug）", sameView(BASE_SPEC, RUN_DIR), false);
check("组 A 的作业 vs 组 B 的视图 → false", sameView(RUN_SPEC, `${BASE_DIR}\\runs\\op_art-20261010-015239`), false);
check("斜杠风格混用仍为 true", sameView("D:/Local_AI/projects/comic/ktn_test/comic.json", BASE_DIR), true);
check("缺 job → false", sameView(undefined, BASE_DIR), false);
check("缺视图 → false", sameView(BASE_SPEC, undefined), false);
check("两边都缺 → false", sameView(null, null), false);
check("空串 → false", sameView("", BASE_DIR), false);

console.log("\n真实场景：同名格 id 但不同组，绝不能互相污染");
const a = `${BASE_DIR}\\runs\\comic_panel-20261010-015239\\comic.json`;
const b = `${BASE_DIR}\\runs\\pop_art-20261010-015239\\comic.json`;
check("组 A 作业在组 A 视图 → 显示", sameView(a, `${BASE_DIR}\\runs\\comic_panel-20261010-015239`), true);
check("组 A 作业在组 B 视图 → 不显示", sameView(a, `${BASE_DIR}\\runs\\pop_art-20261010-015239`), false);
check("组 A 作业在基准视图 → 不显示", sameView(a, BASE_DIR), false);
check("组 B 作业在组 A 视图 → 不显示", sameView(b, `${BASE_DIR}\\runs\\comic_panel-20261010-015239`), false);

console.log(`\n通过 ${pass}，失败 ${fail}`);
if (fail) process.exit(1);
