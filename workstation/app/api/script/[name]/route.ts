import { confirmStep, loadScript, saveDraft } from "@/lib/script";
import { ScriptError, type ScriptStep } from "@/lib/script/logic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const STEPS = new Set<ScriptStep>(["theme", "outline", "plot", "prompts"]);

export async function GET(_request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    return Response.json(loadScript(decodeURIComponent(name)));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = err instanceof ScriptError ? 404 : 500;
    return Response.json({ error: message }, { status });
  }
}

export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name: raw } = await ctx.params;
  const name = decodeURIComponent(raw);
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");
    if (action === "save") {
      const script = saveDraft(name, body.draft);
      return Response.json({ script, handedOff: loadScript(name).handedOff });
    }
    if (action === "confirm") {
      const step = String(body.step ?? "") as ScriptStep;
      if (!STEPS.has(step)) throw new ScriptError("未知的确认步骤");
      const script = confirmStep(name, step, body.draft);
      return Response.json({ script, handedOff: loadScript(name).handedOff });
    }
    throw new ScriptError("未知操作");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = err instanceof ScriptError ? 400 : 500;
    const saved = err instanceof ScriptError && err.saved;
    let script = null;
    let handedOff = false;
    if (saved) {
      try {
        const loaded = loadScript(name);
        script = loaded.script;
        handedOff = loaded.handedOff;
      } catch {
        script = null;
      }
    }
    return Response.json({ error: message, script, handedOff }, { status });
  }
}
