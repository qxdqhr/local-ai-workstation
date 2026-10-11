import { createJob } from "@/lib/create-job";
import { queueReady } from "@/lib/queue";
import { listJobs, readLogTail } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  queueReady();
  const jobs = listJobs().map((job) => ({ ...job, log: readLogTail(job.id, 20) }));
  return Response.json({ jobs });
}

export async function POST(request: Request) {
  try {
    const job = await createJob(request);
    return Response.json({ job });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
