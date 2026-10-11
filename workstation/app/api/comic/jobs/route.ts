import { BusyError, listJobs, loadSpec, resolveView, startJob, validate } from "@/lib/comic";
import { drift } from "@/lib/comic";
import type { ComicJobAction } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 作业列表。带 ?project= 就只回该项目的（界面侧栏用）。 */
export async function GET(request: Request) {
  const project = new URL(request.url).searchParams.get("project");
  const jobs = listJobs().filter((job) => !project || job.project === project);
  return Response.json({ jobs });
}

const ASYNC_ACTIONS: ComicJobAction[] = ["generate", "compose", "contact"];

/**
 * 起一个漫画作业，或跑一个同步检查。
 *
 *   action=generate  逐格出图      -> 异步作业（多分钟，靠 stream 看进度）
 *   action=compose   拼页叠字      -> 异步作业（秒级，但统一走同一套进度模型）
 *   action=contact   出联络表      -> 异步作业
 *   action=validate  契约校验      -> 同步返回（秒级，不占 GPU）
 *   action=drift     配色漂移      -> 同步返回
 *
 * 生成前**强制跑一次 validate**：有 unfilled 的格或人设段不唯一就直接拒，
 * 免得拿占位文字去出图白烧 GPU。
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const project = String(body.project ?? "");
    const action = String(body.action ?? "") as ComicJobAction;
    // body.run 给了就操作那一组变体；作业只认 specPath，所以这里把视图解析掉
    const view = resolveView(project, body.run == null || body.run === "" ? null : String(body.run));
    const specPath = view.specPath;

    if (action === "validate") {
      return Response.json({ sync: true, validation: validate({ specPath }) });
    }
    if (action === "drift") {
      const minPct = body.minPct == null ? 5 : Number(body.minPct);
      return Response.json({ sync: true, drift: drift(specPath, { minPct }) });
    }
    if (!ASYNC_ACTIONS.includes(action)) {
      return Response.json({ error: `未知动作: ${action}` }, { status: 400 });
    }

    if (action === "generate") {
      const report = validate({ specPath });
      if (!report.ok) {
        return Response.json(
          { error: `校验未通过，先修好再出图：\n${report.errors.join("\n")}`, validation: report },
          { status: 400 },
        );
      }
    }

    const { spec } = loadSpec(specPath);
    const only = Array.isArray(body.only)
      ? (body.only as unknown[]).map((v) => String(v)).filter((id) => spec.panels.some((p) => p.id === id))
      : [];

    const { job } = startJob({
      project: view.run ? `${project} / ${view.run}` : project,
      specPath,
      action,
      only,
      force: Boolean(body.force),
      reshuffleSeed: Boolean(body.reshuffleSeed),
    });
    return Response.json({ job });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = err instanceof BusyError ? 409 : 400;
    return Response.json({ error: message }, { status });
  }
}
