import { compatibleWith } from './loras.ts';
import { type LoraKind, LORA_PICK_KINDS } from './lora-kinds.ts';
import { LORA_HINT_DEFAULT, resolveLoraStrength, type LoraStrengthSource } from './lora-strength-policy.ts';

export interface RandomLoraCandidate {
  name: string;
  kind?: string;
  trigger?: string;
  present: boolean;
  baseModels: string[];
  strengthHint?: { model: number; clip: number };
}

export interface RandomLoraPickMeta {
  name: string;
  kind: LoraKind;
  strength_model: number;
  strength_clip: number;
  strengthSource: LoraStrengthSource;
  trigger: string;
}

export type RandomLoraPickLocks = Partial<Record<LoraKind, boolean>>;

export type RandomLoraPickCurrent = Partial<Record<LoraKind, RandomLoraPickMeta>>;

export interface RandomLoraPickResult {
  loras: RandomLoraPickMeta[];
  triggers: string[];
  picks: Partial<Record<LoraKind, RandomLoraPickMeta>>;
  empty: boolean;
}

type Rng = () => number;

const VISUAL_KINDS = ['style', 'quality'] as const satisfies readonly LoraKind[];

const DEFAULT_STRENGTH = { model: LORA_HINT_DEFAULT, clip: LORA_HINT_DEFAULT };

function eligible(catalog: RandomLoraCandidate[], modelVersion: string): RandomLoraCandidate[] {
  return catalog.filter(
    (e) => e.present && compatibleWith(e.baseModels, modelVersion) && e.kind && e.kind !== 'other',
  );
}

function pickOne<T>(items: T[], rng: Rng): T | undefined {
  if (!items.length) return undefined;
  return items[Math.floor(rng() * items.length)];
}

function meta(entry: RandomLoraCandidate): RandomLoraPickMeta {
  const kind = entry.kind as LoraKind;
  const hint = entry.strengthHint ?? DEFAULT_STRENGTH;
  const { strength_model, strength_clip, strengthSource } = resolveLoraStrength(kind, hint);
  return {
    name: entry.name,
    kind,
    strength_model,
    strength_clip,
    strengthSource,
    trigger: (entry.trigger ?? '').trim(),
  };
}

function resolveLocked(
  kind: LoraKind,
  locks: RandomLoraPickLocks | undefined,
  current: RandomLoraPickCurrent | undefined,
  pool: RandomLoraCandidate[],
): RandomLoraPickMeta | undefined {
  if (!locks?.[kind] || !current?.[kind]) return undefined;
  const kept = current[kind]!;
  const still = pool.find((e) => e.name === kept.name && e.kind === kind);
  return still ? meta(still) : kept;
}

function pickKind(
  kind: LoraKind,
  pool: RandomLoraCandidate[],
  locks: RandomLoraPickLocks | undefined,
  current: RandomLoraPickCurrent | undefined,
  rng: Rng,
): RandomLoraPickMeta | undefined {
  const kept = resolveLocked(kind, locks, current, pool);
  if (kept) return kept;
  const candidates = pool.filter((e) => e.kind === kind);
  const entry = pickOne(candidates, rng);
  return entry ? meta(entry) : undefined;
}

function shuffledKinds(rng: Rng): LoraKind[] {
  const kinds = [...LORA_PICK_KINDS];
  for (let i = kinds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!];
  }
  return kinds;
}

function hasVisualKind(picks: Partial<Record<LoraKind, RandomLoraPickMeta>>): boolean {
  return VISUAL_KINDS.some((kind) => picks[kind]);
}

function visualKindsBlocked(
  excluded: Set<LoraKind>,
  locks: RandomLoraPickLocks | undefined,
  picks: Partial<Record<LoraKind, RandomLoraPickMeta>>,
): boolean {
  return VISUAL_KINDS.every((kind) => excluded.has(kind) || locks?.[kind] || picks[kind]);
}

function ensureVisualKind(
  pool: RandomLoraCandidate[],
  excluded: Set<LoraKind>,
  locks: RandomLoraPickLocks | undefined,
  current: RandomLoraPickCurrent | undefined,
  rng: Rng,
  picks: Partial<Record<LoraKind, RandomLoraPickMeta>>,
  usedKinds: Set<LoraKind>,
) {
  if (hasVisualKind(picks) || visualKindsBlocked(excluded, locks, picks)) return;
  const order = [...VISUAL_KINDS];
  const start = Math.floor(rng() * order.length);
  for (let i = 0; i < order.length; i += 1) {
    const kind = order[(start + i) % order.length]!;
    if (excluded.has(kind) || usedKinds.has(kind)) continue;
    const picked = pickKind(kind, pool, locks, current, rng);
    if (!picked) continue;
    picks[kind] = picked;
    usedKinds.add(kind);
    break;
  }
}

/** 随机抽 2~3 个 LoRA，同类互斥，`other` 不参与；优先保证至少一个 style/quality。 */
export function pickRandomLoras(
  catalog: RandomLoraCandidate[],
  options: {
    count?: 2 | 3;
    modelVersion: string;
    locks?: RandomLoraPickLocks;
    current?: RandomLoraPickCurrent;
    excludeKinds?: LoraKind[];
    rng?: Rng;
  },
): RandomLoraPickResult {
  const rng = options.rng ?? Math.random;
  const target = options.count ?? 2;
  const pool = eligible(catalog, options.modelVersion);
  const excluded = new Set(options.excludeKinds ?? []);

  const picks: Partial<Record<LoraKind, RandomLoraPickMeta>> = {};
  const usedKinds = new Set<LoraKind>();

  for (const kind of LORA_PICK_KINDS) {
    if (excluded.has(kind)) continue;
    const locked = resolveLocked(kind, options.locks, options.current, pool);
    if (locked) {
      picks[kind] = locked;
      usedKinds.add(kind);
    }
  }

  ensureVisualKind(pool, excluded, options.locks, options.current, rng, picks, usedKinds);

  for (const kind of shuffledKinds(rng)) {
    if (excluded.has(kind) || usedKinds.has(kind)) continue;
    if (Object.keys(picks).length >= target) break;
    const picked = pickKind(kind, pool, options.locks, options.current, rng);
    if (!picked) continue;
    picks[kind] = picked;
    usedKinds.add(kind);
  }

  const loras = Object.values(picks);
  const triggers = [...new Set(loras.map((l) => l.trigger.trim()).filter(Boolean))];

  return {
    loras,
    triggers,
    picks,
    empty: !loras.length,
  };
}

/** 把 trigger 追加到正向提示词末尾，已存在则不重复。 */
export function appendLoraTriggers(positive: string, triggers: string[]): string {
  let out = positive.trim();
  for (const trigger of triggers) {
    const token = trigger.trim();
    if (!token) continue;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?:^|[\\s,])${escaped}(?:$|[\\s,])`, 'i').test(out)) continue;
    out = out ? `${out}, ${token}` : token;
  }
  return out;
}