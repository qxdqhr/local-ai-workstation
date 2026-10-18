import { BusyError, cancelJob, projectView, runningJob, startJob, updateProject } from "@/lib/live2d";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function jsonError(err: unknown, status = 400) {
  const message = err instanceof Error ? err.message : String(err);
  const code = err instanceof BusyError ? 409 : status;
  return Response.json({ error: message }, { status: code });
}

export async function GET(_request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    const job = runningJob(project);
    return Response.json(projectView(project, job?.id ?? null));
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");
    if (action === "update") {
      const denoise = body.denoise && typeof body.denoise === "object" ? (body.denoise as Record<string, number>) : undefined;
      const view = projectView(
        updateProject(project, {
          title: body.title == null ? undefined : String(body.title),
          prompt: body.prompt == null ? undefined : String(body.prompt),
          negative: body.negative == null ? undefined : String(body.negative),
          seed: body.seed == null || body.seed === "" ? undefined : Number(body.seed),
          confirmed: body.confirmed == null ? undefined : Boolean(body.confirmed),
          denoise,
        }).name,
        runningJob(project)?.id ?? null,
      );
      return Response.json(view);
    }
    if (action === "generate" || action === "export") {
      const only = Array.isArray(body.only) ? body.only.map((item) => String(item)) : [];
      const job = startJob({
        project,
        action,
        only,
        force: Boolean(body.force),
      });
      return Response.json({ job, view: projectView(project, job.id) });
    }
    if (action === "cancel") {
      const id = String(body.jobId ?? "");
      if (!cancelJob(id)) return Response.json({ error: "没有可取消的作业" }, { status: 400 });
      return Response.json({ view: projectView(project, null) });
    }
    return Response.json({ error: "未知操作" }, { status: 400 });
  } catch (err) {
    return jsonError(err);
  }
}
