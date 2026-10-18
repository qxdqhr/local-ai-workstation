import fs from "fs";
import path from "path";
import { PATHS } from "./paths.ts";
import type { Job } from "./types.ts";

const jobsDir = PATHS.jobsDir;

function ensure() {
  fs.mkdirSync(jobsDir, { recursive: true });
  fs.mkdirSync(PATHS.logsDir, { recursive: true });
  fs.mkdirSync(PATHS.workJobs, { recursive: true });
}

function fileOf(id: string) {
  if (!/^[\w-]+$/.test(id)) throw new Error("非法作业编号");
  return path.join(jobsDir, `${id}.json`);
}

export function listJobs(): Job[] {
  ensure();
  return fs
    .readdirSync(jobsDir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(fs.readFileSync(path.join(jobsDir, name), "utf8")) as Job)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function readJob(id: string): Job | null {
  ensure();
  const file = fileOf(id);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8")) as Job;
}

export function writeJob(job: Job) {
  ensure();
  const file = fileOf(job.id);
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
  return path.join(PATHS.workJobs, id, "log.txt");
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
