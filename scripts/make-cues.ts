/**
 * 用引擎自己的音频计划算字幕时间轴（不重渲视频）。
 *
 * 直接调 preparePanelAudios：它读已有 wav、算每句在格内的起止与格时长，
 * 再交给 absoluteSubtitleCues 汇总成绝对时间轴，保证和烧录版完全一致。
 */

import fs from "node:fs";
import path from "node:path";
import { preparePanelAudios, absoluteSubtitleCues } from "../workstation/packages/core/src/comic/animate-audio.ts";

const PROJECT = "temari_diet_10p";
const PROJECT_DIR = path.join("D:", "Local_AI", "projects", "comic", PROJECT);
const JOB_OUT = path.join(PROJECT_DIR, "jobs", "20261023-234805-26pm", "output");
const AUDIO_DIR = path.join(JOB_OUT, "audio");

const panels = Array.from({ length: 19 }, (_, i) => `p${String(i + 1).padStart(2, "0")}`);
const clips = panels.map((id) => path.join(JOB_OUT, "clips", `${id}.mp4`));
const videoSeconds = panels.map(() => 3.2);

const prepared = await preparePanelAudios({
  project: PROJECT,
  panelIds: panels,
  videoSeconds,
  videoClips: clips,
  audio: { mode: "reuse", gapSeconds: 0.22, overflow: "extend" },
  workDir: AUDIO_DIR,
  log: (msg) => console.log("[audio]", msg),
});

const cues = absoluteSubtitleCues(prepared.plans, prepared.durations, 0.55);
const out = cues.map((cue) => ({
  start: Number(cue.absStart.toFixed(3)),
  end: Number(cue.absEnd.toFixed(3)),
  speaker: cue.speakerName ?? "",
  zh: cue.zh ?? "",
  text: cue.text ?? "",
}));
fs.mkdirSync(path.join(JOB_OUT, "subs"), { recursive: true });
fs.writeFileSync(path.join(JOB_OUT, "subs", "cues.json"), JSON.stringify(out, null, 1), "utf-8");
console.log("cues", out.length, "总时长", prepared.durations.reduce((a, b) => a + b, 0) - 0.55 * (panels.length - 1));
console.log(out.slice(0, 3));
