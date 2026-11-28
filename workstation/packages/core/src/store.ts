import fs from "fs";
import path from "path";
import { PATHS, jobDir } from "./paths.ts";
import type { Job } from "./types.ts";

function jobsDir() {
  return PATHS.jobsDir;
}

function ensure() {
  fs.mkdirSync(jobsDir(), { recursive: true });
  fs.mkdirSync(PATHS.logsDir, { recursive: true });
  fs.mkdirSync(PATHS.workJobs, { recursive: true });
}

function fileOf(id: string) {
  if (!/^[\w-]+$/.test(id)) throw new Error("非法作业编号");
  return path.join(jobsDir(), `${id}.json`);
}

export interface JobIndexDiagnostic { file: string; message: string }

function parseJob(file: string): Job {
  try {
    const job = JSON.parse(fs.readFileSync(file, "utf8"));
    const object = (value: unknown) => value !== null && typeof value === 'object' && !Array.isArray(value);
    if (!object(job) || typeof job.id !== 'string' || path.basename(file) !== `${job.id}.json`
      || !['image', 'model', 'tts', 'character', 'animate'].includes(job.type)
      || !['queued', 'running', 'cancelling', 'unknown', 'awaiting_review', 'succeeded', 'failed', 'cancelled'].includes(job.status)
      || typeof job.title !== 'string' || !object(job.input)
      || !['createdAt', 'updatedAt'].every(key => typeof job[key] === 'string' && Number.isFinite(Date.parse(job[key])))
      || (job.output !== undefined && !object(job.output))
      || (job.phase !== undefined && !['prepare', 'review', 'train'].includes(job.phase))) {
      throw new Error('无效的任务结构');
    }
    return job as Job;
  } catch (error) {
    throw new Error(`任务索引损坏：${file}：${error instanceof Error ? error.message : String(error)}`);
  }
}

/** 坏文件保持原样，诊断包含绝对路径；健康记录继续供调度使用。 */
export function scanJobs(): { jobs: Job[]; diagnostics: JobIndexDiagnostic[] } {
  ensure();
  const jobs: Job[] = [];
  const diagnostics: JobIndexDiagnostic[] = [];
  for (const name of fs.readdirSync(jobsDir()).filter(name => name.endsWith('.json'))) {
    const file = path.join(jobsDir(), name);
    try { jobs.push(parseJob(file)); }
    catch (error) { diagnostics.push({ file, message: error instanceof Error ? error.message : String(error) }); }
  }
  jobs.sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
  return { jobs, diagnostics };
}

export function listJobs(): Job[] {
  const result = scanJobs();
  for (const diagnostic of result.diagnostics) console.error('[workstation store]', diagnostic.message);
  return result.jobs;
}

export function readJob(id: string): Job | null {
  ensure();
  const file = fileOf(id);
  if (!fs.existsSync(file)) return null;
  return parseJob(file);
}

export function writeJob(job: Job) {
  ensure();
  const file = fileOf(job.id);
  if (fs.existsSync(file)) parseJob(file); // Do not silently replace a corrupt record.
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(job, null, 2), "utf8");
  fs.renameSync(tmp, file);
}

let chain: Promise<unknown> = Promise.resolve();

export function updateJob(id: string, change: (job: Job) => Job): Promise<Job> {
  const run = chain.then(() => {
    const current = readJob(id);
    if (!current) throw new Error("作业不存在");
    const next = change(current);
    next.updatedAt = new Date().toISOString();
    writeJob(next);
    return next;
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function logPath(id: string) {
  // 日志跟着作业目录走：有工程的作业在 projects/comic/<项目>/jobs/<id>/ 下
  const job = readJob(id);
  const dir = job ? jobDir(job) : path.join(PATHS.workJobs, id);
  return path.join(dir, "log.txt");
}

export function appendLog(id: string, text: string) {
  const file = logPath(id);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, text.endsWith("\n") ? text : `${text}\n`, "utf8");
}

export function readLogTail(id: string, maxLines = 120): string {
  const file = logPath(id);
  if (!fs.existsSync(file)) return "";
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);
  return lines.slice(-maxLines).join("\n");
}

export function newJobId() {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+$/, "").replace("T", "-");
  const rand = Math.random().toString(36).slice(2, 6);
  return `${stamp}-${rand}`;
}

/** 只删除已结束作业的索引，保留工程、日志和产物。 */
export function deleteJobRecord(id: string): boolean {
  const job = readJob(id);
  if (!job) return false;
  if (!['succeeded', 'failed', 'cancelled'].includes(job.status)) throw new Error('进行中的作业不能删除，请先取消');
  fs.unlinkSync(fileOf(id));
  return true;
}

/**
 * 删除作业记录，并把它生成的产物一起删掉。
 *
 * 为什么单独一个函数而不是给上面加开关：这条路径**不可恢复**
 * （图删了就没了），语义必须和「只删索引」明确分开，调用方显式选。
 *
 * 只删 `output/`：日志与 `input/`（上传的参考图/遮罩）留着，
 * 出了事还能回溯；连工程一起清是工程目录那边的事。
 */
export function deleteJobWithOutputs(id: string): boolean {
  const job = readJob(id);
  if (!job) return false;
  if (!['succeeded', 'failed', 'cancelled'].includes(job.status)) throw new Error('进行中的作业不能删除，请先取消');
  const outDir = path.join(jobDir(job), 'output');
  if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
  fs.unlinkSync(fileOf(id));
  return true;
}
