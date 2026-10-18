/**
 * 漫画模块的公开 API。
 *
 * Next.js 侧只需要 import 这里，不要去碰内部文件——
 * 这样将来换绘图层（比如改成 node-canvas）不会波及页面代码。
 *
 * ⚠️ 本文件**不能**被命令行（node 直接执行）import：
 *    jobs.ts 里用了 `@/lib/comic` 这种 Next.js 路径别名，node 解析不了。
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
 * 只有 Next.js 内部（API 路由）才 import 本文件。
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
  LOCAL_AI_ROOT,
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
