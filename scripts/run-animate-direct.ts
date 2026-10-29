/**
 * 绕过队列直接跑一次 animate。
 *
 * 队列的 worker 卡在 activeId 上了（前面那个被取消的 image 作业没释放），
 * 这里手动构造 Job 记录后直接调 runAnimate —— 产出目录、日志、store 里的状态
 * 和正常作业一模一样，只是不走排队。
 */

import path from "node:path";
import { configureCore } from "../workstation/packages/core/src/config.ts";
import { newJobId, writeJob, readJob } from "../workstation/packages/core/src/store.ts";
import { runAnimate } from "../workstation/packages/core/src/runners.ts";
import type { Job } from "../workstation/packages/core/src/types.ts";

configureCore({ root: path.join("D:", "Local_AI") });

const PROJECT = "temari_diet_10p";
const PROJECT_DIR = path.join("D:", "Local_AI", "projects", "comic", PROJECT);
const SPEC = path.join(PROJECT_DIR, "comic.json");
const panels = Array.from({ length: 19 }, (_, i) => `p${String(i + 1).padStart(2, "0")}`);

const id = newJobId();
const now = new Date().toISOString();
const job: Job = {
  id,
  type: "animate",
  status: "running",
  title: `动画 ${PROJECT}（拉进镜头）`,
  createdAt: now,
  updatedAt: now,
  input: {
    project: PROJECT,
    run: null,
    specPath: SPEC,
    projectDir: PROJECT_DIR,
    panels,
    seconds: 3.2,
    fps: 30,
    strength: 0,      // 关掉视差位移：只缩放，不横移
    zoom: 1.1,        // 缓慢拉近
    transition: 0.55,
    motion: "push",
    ease: "smooth",
    dof: 0,           // 关掉景深：不再出现「人物被切开」
    handheld: 0,
    panelOverrides: {},
    audio: { mode: "reuse", gapSeconds: 0.22, overflow: "extend" },
    subtitle: { mode: "none", showSpeaker: true, fontScale: 1, bottomMargin: 24, maxWidth: 0.9 },
    interp: { mode: "blend", fps: 60 },
    bgm: {
      mode: "file",
      file: "sud_music_general_bgm_adv_comical-001.mp3",
      volume: 0.26,
      loop: true,
      fadeIn: 1,
      fadeOut: 2,
      duck: true,
    },
  },
};

writeJob(job);
console.log("JOB", id);
const controller = new AbortController();
try {
  await runAnimate(readJob(id) ?? job, controller.signal);
  console.log("DONE", id);
} catch (error) {
  console.error("FAILED", error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
