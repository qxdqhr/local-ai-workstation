/**
 * 「这个作业是不是属于当前这一组？」
 *
 * 为什么需要它：作业（job）是**全局**的 —— 一个漫画作业在跑时，你换到别的风格分组
 * 也会在界面上看到它。而各分组的格 id 是**同名**的（都是 p01…p04）。
 * 所以如果直接拿事件流去标状态，在 A 组跑出来的「完成」角标会挂到 B 组的同名格上，
 * 那是假的状态 —— 比不显示更糟。
 *
 * 判据是 spec 路径：
 *   job.specPath   是**文件**路径，例如 …\projects\comic\ktn_test\comic.json
 *   detail.view.dir 是**目录**，例如 …\projects\comic\ktn_test
 * 两个字符串直接比永远不相等，所以必须先把结尾的 comic.json 剥掉。
 *
 * 路径比较还碰到三件容易出错的事，都在测试里钉住了：
 *   1. Windows 上分隔符可能是 \ 也可能是 /（取决于谁拼的）
 *   2. 结尾可能多一个分隔符
 *   3. 大小写（这里按 Windows 的习惯忽略大小写）
 */

/**
 * 把路径归一成可比对的形式。
 *
 * 三件事都要做，缺一个就会得到「看起来相等其实不等」的静默失败：
 *   1. 剥掉结尾的 comic.json（job.specPath 是文件路径，view.dir 是目录）
 *   2. **把分隔符统一成 `/`** —— 必须先统一再剥文件名，否则
 *      `/comic.json` 和 `\comic.json` 会剥出不同风格的前缀，比不相等
 *   3. 去掉结尾的多余分隔符（Windows 上偶发）
 * 大小写按 Windows 习惯忽略。
 */
export function specDirOf(p: string): string {
  return p
    .replace(/\\/g, "/")
    // 开头的 `/` 可选：既要处理 "…/ktn_test/comic.json"，
    // 也要处理裸文件名 "comic.json"（剥完是空串，不是 "comic.json"）
    .replace(/\/?comic\.json$/i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

/** 作业所属的 spec 是否就是当前视图那一份。 */
export function sameView(jobSpecPath: string | undefined | null, viewDir: string | undefined | null): boolean {
  if (!jobSpecPath || !viewDir) return false;
  return specDirOf(jobSpecPath) === specDirOf(viewDir);
}
