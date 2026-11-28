/**
 * 镜头表（shot plan）—— P0/P5：把「每格怎么动」从代码默认值变成剧本推出来的数据。
 *
 * 背景（2026-11-22）：在此之前 hot 管线固定 `motion=still / strength=0 / zoom=1.0`，
 * 每页静止 5~6 秒，两页之间硬切 —— 这就是「简陋」的根因。调研结论是：
 * 不碰生成模型，只把镜头运动、景深、手持、时长、转场做差异化，观感就能上一档。
 *
 * 两条来源：
 * 1. `planShotsHeuristic()`：按格序 + 关键词推（零成本，永远可用）
 * 2. `normalizeDirectorShots()`：LLM「演出导演」输出的镜头表（P5），校验后覆盖启发式
 */
import type { AnimateEase, AnimateMotion, AnimatePanelOverride } from './animate.ts';

export interface Shot {
  panelId: string;
  seconds?: number;
  motion: AnimateMotion;
  strength: number;
  zoom: number;
  dof: number;
  handheld: number;
  ease: AnimateEase;
  /** 强调格：金句 / 反转 / 动作高潮 —— 推镜更强、景深更浅 */
  emphasis?: boolean;
  /** 该格的拟声字（画面内贴字），P2 用 */
  soundWord?: string;
  /** 这一格为什么这么拍，写进日志方便复盘 */
  reason?: string;
}

export interface ShotPlan {
  shots: Shot[];
  /** 页内转场秒数（同场景交叉溶解） */
  transition: number;
  /** 跨页转场秒数（硬切=0） */
  pageTransition: number;
  source: 'heuristic' | 'director';
  notes: string[];
}

export interface ShotPlanInput {
  panels: Array<{ id: string; scene: string; page: number }>;
  /** 每格的台词语种/字数（用来判断「口播格」与「金句格」） */
  dialogue?: Record<string, { lines: number; chars: number; text?: string }>;
  title?: string;
}

/** 动作词：这类格给更强的推镜和位移 */
const ACTION_WORDS = /slap|slam|throw|run|jump|raise|shout|grab|push|swing|拍|扔|跑|跳|举|抓|推|喊|摔/i;
/** 冲击词：反转、愣住、惊讶 */
const SHOCK_WORDS = /shock|surprise|wide eyes|stare|freeze|!|！|惊|愣|瞪|呆/;
/** 安静词：沉默、别过脸、心一横 */
const QUIET_WORDS = /silent|quiet|look down|look away|sigh|沉默|低头|别过脸|叹气/i;
/** 拟声字候选（按格内动作词挑） */
const SOUND_WORDS: Array<{ test: RegExp; word: string }> = [
  { test: /slap|slam|拍|摔|砸/i, word: 'パンッ' },
  { test: /throw|扔|抛/i, word: 'ヒュッ' },
  { test: /run|jump|跑|跳/i, word: 'ダッ' },
  { test: /shock|惊|愣|!|！/i, word: 'ドン' },
  { test: /silent|沉默|quiet/i, word: 'しーん' },
  { test: /grab|抓|紧握/i, word: 'ギュッ' },
];

const BASE_MOTIONS: AnimateMotion[] = ['push', 'tilt-up', 'left', 'breathe', 'right', 'tilt-down'];

function hashUnit(seed: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (const ch of seed) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 0xffffffff;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** 画面内拟声字：按动作词挑（导出给成片层用）。 */
export function soundWordOf(scene: string): string | undefined {
  for (const entry of SOUND_WORDS) if (entry.test.test(scene)) return entry.word;
  return undefined;
}

/**
 * 启发式镜头表。
 *
 * 规则（都能讲清楚为什么）：
 * - 口播格（有台词）给 `breathe` + 轻微手持：说话时画面不能死，也不能晃到看不清字
 * - 动作格给 `push` + strength 44 + zoom 1.08：把注意力推到动作上
 * - 沉默格（没有台词）给慢推或摇镜：让观众读画面
 * - 每页最后格、以及全片最后一格：金句位，推镜 + 浅景深
 * - 相邻同页两格不用同一运镜，避免「两次一样」的廉价感
 */
export function planShotsHeuristic(input: ShotPlanInput, opts: { seconds?: number } = {}): ShotPlan {
  const notes: string[] = [];
  const byPage = new Map<number, number>();
  const shots: Shot[] = [];
  for (const [index, panel] of input.panels.entries()) {
    const scene = panel.scene ?? '';
    const dialogue = input.dialogue?.[panel.id];
    const isSpeaking = Boolean(dialogue && dialogue.lines > 0);
    const isAction = ACTION_WORDS.test(scene);
    const isShock = SHOCK_WORDS.test(scene);
    const isQuiet = QUIET_WORDS.test(scene);
    const pageIndex = byPage.get(panel.page) ?? 0;
    byPage.set(panel.page, pageIndex + 1);
    const isPageLast = pageIndex === 1;
    const isFinal = index === input.panels.length - 1;
    const emphasis = isFinal || (isPageLast && isShock) || (isAction && isSpeaking);

    // 运镜：先按基础轮换，再按语义覆盖
    let motion: AnimateMotion = BASE_MOTIONS[index % BASE_MOTIONS.length];
    let strength = 26;
    let zoom = 1.06;
    let dof = 0.35;
    let handheld = 0;
    let ease: AnimateEase = 'smooth';
    let reason = '基础轮换';

    /*
     * 语义优先，且口播格永远不给大运镜（说话时画面晃会看不清字）。
     * 顺序：动作 > 口播（冲击型/普通）> 安静 > 基础轮换。
     */
    if (isAction) {
      motion = 'push';
      strength = 44;
      zoom = 1.085;
      dof = 0.3;
      ease = 'out';
      reason = '动作格：推镜到动作';
    } else if (isSpeaking) {
      if (isShock) {
        motion = 'push';
        strength = 28;
        zoom = 1.05;
        dof = 0.35;
        handheld = 0.06;
        ease = 'out';
        reason = '口播+冲击：小幅推镜（不晃）';
      } else {
        motion = 'breathe';
        strength = 16;
        zoom = 1.035;
        dof = 0.4;
        handheld = 0.12;
        reason = '口播格：呼吸感 + 轻手持';
      }
    } else if (isQuiet) {
      motion = 'tilt-down';
      strength = 22;
      zoom = 1.05;
      dof = 0.45;
      handheld = 0.05;
      ease = 'in';
      reason = '安静格：慢摇，让观众读画面';
    }
    // 同页两格撞同一个运镜 → 换一个（语义已定的不动，避免把口播格改成摇镜）
    const prev = shots[index - 1];
    const sameMotionAsPrev = prev && prev.motion === motion && panel.page === input.panels[index - 1]?.page;
    if (sameMotionAsPrev && motion !== 'breathe') {
      motion = motion === 'push' ? 'tilt-up' : 'push';
      reason = `${reason}（避开与上一格相同）`;
    }
    if (emphasis) {
      strength = Math.max(strength, isSpeaking ? 26 : 40);
      zoom = Math.max(zoom, 1.06);
      dof = Math.min(dof, 0.5);
      reason = `${reason} + 金句位加强`;
    }

    const word = soundWordOf(scene);
    shots.push({
      panelId: panel.id,
      seconds: opts.seconds,
      motion,
      strength: Math.round(strength),
      zoom: Number(zoom.toFixed(3)),
      dof: Number(clamp(dof, 0, 1).toFixed(2)),
      handheld: Number(clamp(handheld, 0, 1).toFixed(2)),
      ease,
      ...(emphasis ? { emphasis: true } : {}),
      ...(word ? { soundWord: word } : {}),
      reason,
    });
  }

  notes.push(`启发式 ${shots.length} 格：强调 ${shots.filter((s) => s.emphasis).length} 格`);
  return { shots, transition: 0.18, pageTransition: 0, source: 'heuristic', notes };
}

/** 把镜头表摊成 runAnimate 认的 panelOverrides。 */
export function shotsToOverrides(plan: ShotPlan): Record<string, AnimatePanelOverride> {
  const map: Record<string, AnimatePanelOverride> = {};
  for (const shot of plan.shots) {
    map[shot.panelId] = {
      ...(shot.seconds ? { seconds: shot.seconds } : {}),
      motion: shot.motion,
      strength: shot.strength,
      zoom: shot.zoom,
      dof: shot.dof,
      handheld: shot.handheld,
      ease: shot.ease,
    };
  }
  return map;
}

/** 演出导演提示词（P5）：让 LLM 输出可校验的镜头表。 */
export function buildDirectorPrompt(input: ShotPlanInput): string {
  const table = input.panels
    .map((p) => `${p.id}（第${p.page}页）: ${p.scene.slice(0, 160)}`)
    .join('\n');
  return `你是动态漫画的演出导演。根据下面每一格的画面描述，给出**镜头表**：每格怎么运镜、多快、要不要强调。

作品：${input.title ?? '（无标题）'}
格表：
${table}

只输出 JSON：
{"shots":[{"panelId":"p01","motion":"push|left|right|tilt-up|tilt-down|breathe|still","strength":10~60,"zoom":1.0~1.12,"dof":0~1,"handheld":0~0.6,"ease":"smooth|linear|out|in","emphasis":true|false,"soundWord":"拟声字，可省略","reason":"一句话"}],"transition":0~0.4,"notes":["..."]}

规则：
- 说话格不要给大幅运镜（画面晃会看不清字），用 breathe + handheld ≤0.15
- 动作/冲击格才用 push + strength ≥40
- 相邻两格不要用同一个 motion
- 全片最多 5 格标 emphasis
- soundWord 只给真正有声响的格（拍桌、扔牌、跑），没有就省略`;
}

const MOTIONS = new Set<AnimateMotion>(['push', 'left', 'right', 'tilt-up', 'tilt-down', 'breathe', 'still']);
const EASES = new Set<AnimateEase>(['smooth', 'linear', 'out', 'in']);

/**
 * 校验 LLM 输出的镜头表。任何一格不可用就退回启发式（不让整片失败），
 * 但把原因记进 notes —— 「导演挂了」要能查，不能静默。
 */
export function normalizeDirectorShots(raw: unknown, fallback: ShotPlan): ShotPlan {
  const notes = [...fallback.notes];
  const body = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null;
  const list = body && Array.isArray(body.shots) ? body.shots : null;
  if (!list || !list.length) {
    notes.push('导演输出为空/格式不对，退回启发式');
    return { ...fallback, notes };
  }
  const byId = new Map(fallback.shots.map((shot) => [shot.panelId, shot]));
  const shots: Shot[] = [];
  let used = 0;
  for (const item of list) {
    const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : null;
    if (!row) continue;
    const id = String(row.panelId ?? '').trim();
    const base = byId.get(id);
    if (!base) continue; // 幻觉出来的格 id 直接丢
    const motion = typeof row.motion === 'string' && MOTIONS.has(row.motion as AnimateMotion) ? (row.motion as AnimateMotion) : base.motion;
    const ease = typeof row.ease === 'string' && EASES.has(row.ease as AnimateEase) ? (row.ease as AnimateEase) : base.ease;
    const num = (value: unknown, fallbackValue: number) => {
      const n = Number(value);
      return Number.isFinite(n) ? n : fallbackValue;
    };
    shots.push({
      panelId: id,
      seconds: base.seconds,
      motion,
      strength: clamp(Math.round(num(row.strength, base.strength)), 0, 80),
      zoom: clamp(Number(num(row.zoom, base.zoom).toFixed(3)), 1, 1.2),
      dof: clamp(Number(num(row.dof, base.dof).toFixed(2)), 0, 1),
      handheld: clamp(Number(num(row.handheld, base.handheld).toFixed(2)), 0, 1),
      ease,
      ...(row.emphasis === true ? { emphasis: true } : {}),
      ...(typeof row.soundWord === 'string' && row.soundWord.trim() ? { soundWord: row.soundWord.trim().slice(0, 8) } : {}),
      ...(typeof row.reason === 'string' ? { reason: row.reason.slice(0, 60) } : {}),
    });
    used += 1;
  }
  if (shots.length < Math.ceil(fallback.shots.length * 0.6)) {
    notes.push(`导演只给了 ${shots.length}/${fallback.shots.length} 格，退回启发式`);
    return { ...fallback, notes };
  }
  // 导演没提到的格用启发式补
  const covered = new Set(shots.map((shot) => shot.panelId));
  for (const shot of fallback.shots) if (!covered.has(shot.panelId)) shots.push(shot);
  shots.sort((a, b) => fallback.shots.findIndex((s) => s.panelId === a.panelId) - fallback.shots.findIndex((s) => s.panelId === b.panelId));
  const transition = clamp(Number(body?.transition ?? fallback.transition) || fallback.transition, 0, 0.4);
  notes.push(`导演镜头表生效 ${used} 格（其余按启发式补）`);
  return { shots, transition, pageTransition: fallback.pageTransition, source: 'director', notes };
}
