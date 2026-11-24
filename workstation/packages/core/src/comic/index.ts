/**
 * 漫画模块的公开 API。
 *
 * 页面与插件只需要 import 这里，不要去碰内部文件——
 * 这样将来换绘图层（比如改成 node-canvas）不会波及页面代码。
 *
 * ⚠️ 本文件**不能**被命令行（node 直接执行）import：
 *    jobs.ts 会连带绘图层，node 直接执行解析不了。
 *    所以 cli.ts 一直是从具体模块（compile.ts / spec.ts / runner.ts …）逐个引的，
 *    那些模块只依赖 node 内置模块。
 *    要加新的 CLI 能力时，请从具体模块引，别从这里引。
 *
 * 四类能力：
 *   compile/validate  —— 定义与一致性契约（纯 CPU，秒级）
 *   runner            —— 逐格出图（占 GPU，进作业队列）
 *   render            —— 拼页与联络表（纯 CPU，调 Python）
 *   drift             —— 配色漂移度量（纯 CPU，自己解码 PNG）
 *
 * 只有运行在宿主里的调用方才 import 本文件。
 */

export * from "./types.ts";
export {
  compilePrompt,
  compileAll,
  findDuplicates,
  resolvePersona,
  segmentsOf,
  resolveSeed,
  resolveGeneration,
  SEGMENT_ORDER,
} from "./compile.ts";
export type { DuplicateGroup, SegmentName, ResolvedGeneration } from "./compile.ts";
export { resolveLoras } from "./compile.ts";
export type { ResolvedLora } from "./types.ts";
export { validate, formatReport, splitIssue } from "./validate.ts";
export { drift, formatDrift, hairHue, circularStats, rgbToHsv, DRIFT_THRESHOLD_DEG } from "./drift.ts";
export { runComic, readRunLog, missingPanels } from "./runner.ts";
export { composePages, contactSheet, exportZip, fitDialogue, pagesStale, previewPanel, RenderError } from "./render.ts";
export type { ExportResult, PreviewResult, PreviewShot, RenderResult, StaleInfo } from "./render.ts";
export { comfyAlive, ComfyError } from "./comfy.ts";
export { listTakes, promoteTake, removeTake, assertTakeId, parseStamp, seedFromName } from "./takes.ts";
export type { Take } from "./takes.ts";
export { decodePng, PngError } from "./png.ts";
export { resolvePython, pythonStatus, PythonError } from "./python.ts";
export {
  COMIC_PATHS,
  FONT_CANDIDATES,
  localAiRoot,
  comicProjectDir,
  panelsDir,
  pagesDir,
  panelFile,
  resolveSpecPath,
  specDir,
} from "./paths.ts";
export {
  loadPromptLib,
  loadSpec,
  loadFixes,
  saveFixes,
  loadFixesAbout,
  loadLayout,
  SpecError,
} from "./spec.ts";
export {
  assertRunId,
  countSpecDir,
  createRuns,
  deleteRun,
  listRuns,
  resolveView,
} from "./views.ts";
export type { ComicView, CreateRunsInput, RunSummary } from "./views.ts";
export {
  DEFAULT_LAYOUT,
  assertProjectDir,
  assertSafeName,
  createProject,
  deleteProject,
  listProjects,
  saveSpec,
  writeFixes,
  writeLayoutFile,
  writeSpecFile,
} from "./project.ts";
export type { CreateInput, ProjectSummary } from "./project.ts";
export {
  BusyError,
  cancelJob,
  getJob,
  listJobs,
  runningJob,
  startJob,
} from "./jobs.ts";
export type { ComicJob, ComicJobAction, ComicJobEvent, ComicJobStatus } from "./jobs.ts";
export {
  DEFAULT_ANIMATE,
  DEFAULT_AUDIO,
  DEFAULT_SUBTITLE,
  EASE_MODES,
  MOTION_MODES,
  animatePath,
  loadAnimateConfig,
  normalizeAnimateConfig,
  normalizeAudioConfig,
  normalizeEase,
  normalizeMotion,
  normalizeSubtitleConfig,
  saveAnimateConfig,
} from "./animate.ts";
export type {
  AnimateAudioConfig,
  AnimateAudioMode,
  AnimateAudioOverflow,
  AnimateConfig,
  AnimateEase,
  AnimateMotion,
  AnimatePanelOverride,
  AnimateSubtitleConfig,
  AnimateSubtitleMode,
} from "./animate.ts";
export { absoluteSubtitleCues, panelAudioSummary, probeDuration } from "./animate-audio.ts";
export { burnAnimateSubtitles, extractFrame } from "./animate-subtitle.ts";
export { DEFAULT_INTERP, interpVideo } from "./animate-interp.ts";
export type { AnimateInterpConfig, AnimateInterpMode } from "./animate-interp.ts";
export { DEFAULT_BGM, bgmDir, listBgmFiles, mixBgm, normalizeBgm, resolveBgmFile } from "./bgm.ts";
export type { BgmConfig, BgmFile, BgmMode } from "./bgm.ts";

/** 拼页几何（2026-11-24）：版式表与格子计算，界面用来画版式缩略图。 */
export { PAGE_LAYOUTS, layoutsForCount, computePageCells, panelCanvasFor } from './page-geometry.ts';
export type { PageLayoutDef, PageCell } from './page-geometry.ts';
