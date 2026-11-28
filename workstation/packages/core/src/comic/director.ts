/**
 * 演出导演（P5）：让 LLM 读剧本，输出镜头表；失败就退回启发式。
 *
 * 为什么单独一层：镜头怎么动是"创作决定"，不该写死在代码里。
 * 但导演也会胡说（格 id 幻觉、把说话格给成大幅摇镜），所以：
 * 1. 提示词里把规则写死
 * 2. 输出一律过 `normalizeDirectorShots` 校验
 * 3. 任何异常都不阻塞出片，退回启发式并把原因写进日志
 */
import { callDeepSeek, readDeepSeekKey } from './hot-auto.ts';
import {
  buildDirectorPrompt,
  normalizeDirectorShots,
  planShotsHeuristic,
  type ShotPlan,
  type ShotPlanInput,
} from './shot-plan.ts';

export interface DirectorOptions {
  credentialsPath?: string;
  fetchImpl?: typeof fetch;
  /** 关掉导演，直接用启发式（默认开，但失败会降级） */
  enabled?: boolean;
  timeoutMs?: number;
}

export async function planShots(input: ShotPlanInput, opts: DirectorOptions = {}): Promise<ShotPlan> {
  const fallback = planShotsHeuristic(input);
  if (opts.enabled === false) {
    fallback.notes.push('导演已关闭，使用启发式');
    return fallback;
  }
  let key = '';
  try {
    key = readDeepSeekKey(opts.credentialsPath);
  } catch (err) {
    fallback.notes.push(`没有 DeepSeek 凭证，跳过导演：${err instanceof Error ? err.message : String(err)}`);
    return fallback;
  }
  try {
    const raw = await callDeepSeek(key, buildDirectorPrompt(input), {
      fetchImpl: opts.fetchImpl,
      timeoutMs: opts.timeoutMs ?? 60_000,
    });
    const plan = normalizeDirectorShots(raw, fallback);
    return plan;
  } catch (err) {
    fallback.notes.push(`导演调用失败，使用启发式：${err instanceof Error ? err.message : String(err)}`);
    return fallback;
  }
}
