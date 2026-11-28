import fs from 'node:fs';
import path from 'node:path';
import { localAiRoot } from '../config.ts';
import { type LoraKind, isLoraKind } from './lora-kinds.ts';

export interface LoraCatalogItem {
  label?: string;
  kind?: string;
  kindPending?: boolean;
  trigger?: string;
  note?: string;
  [key: string]: unknown;
}

export interface ClassifyStats {
  counts: Record<LoraKind, number>;
  otherRemaining: number;
  changed: number;
}

type Probe = { name: string; label: string; note: string; trigger: string };

function probeText({ name, label, note, trigger }: Probe): string {
  return [name, label, note, trigger].join(' ').toLowerCase();
}

/** 按文件名 + label 关键词推断分类；判不出 → `other` + `kindPending`。 */
export function classifyLoraKind(item: Probe, _previous?: string): { kind: LoraKind; kindPending?: boolean } {
  const text = probeText(item);

  if (
    /\bslider\b|breasts.?size|thighs?\s*slider|waist\s*slider|hips?\s*slider|abs\s*slider|lip[s-]?(thickness)?\s*slider|maturefemaleslider|age[_\s-]?slider|dark[_\s-]?slider|delolifier|anima_base_slider/.test(
      text,
    ) ||
    /胸围|滑块/.test(item.label + item.note)
  ) {
    return { kind: 'slider' };
  }

  if (
    /\bhighres\b|aesthetic[-\s]?boost|\brl[-_]v|detailer|hyperdetailed|hyper.?detailed|colored\s*pencil|addmicrodetails|composition|masterpiece|ultrareal|context\s*detailer|quality|画质|高完成|细节|细化|构图|完成度/.test(
      text,
    )
  ) {
    return { kind: 'quality' };
  }

  if (
    /\bcharacter[_-]|yameii\b|sophie|haneoka_meimi|whale\s*girl|deepseek.*whale|鲸鱼|怪盗圣少女|角色\s*lora/.test(text) ||
    (/\bcharacter\b/.test(text) && !/style|画风/.test(item.label))
  ) {
    return { kind: 'character' };
  }

  if (
    /pole\s*danc|grabbing\s*breast|fellatio|masturbat|folded\s*pose|manguri|shibari|posing[-\s]?dynamic|fingering|sex\s*machine|fucked\s*sensless|ポール|乳もみ|まんぐり|縛り|オナニー|フェラ|动作|姿势/.test(
      text,
    )
  ) {
    return { kind: 'action' };
  }

  if (
    /\bbikini\b|underwear|maid\s*bikini|torn\s*clothes|harness|ハーネス|下着|ビキニ|服装|服/.test(text) &&
    !/style|画风/.test(item.label)
  ) {
    return { kind: 'clothing' };
  }

  if (
    /\btentacle|cum[_\s-]?beam|breeding\s*facility|humanonahole|equine|onahole|dildo\s*under|lactation|granblue\b|concept\b|情境|主题/.test(
      text,
    ) &&
    !/_style|style\s*lora|画风/.test(text)
  ) {
    return { kind: 'scene' };
  }

  if (
    /\bstyle\b|画风|artist\s*style|_style|style_|art\s*style|anime\s*style|semi-realistic\s*niji|screencap/.test(text) ||
    /style\s*collection|style\s*pack/.test(text)
  ) {
    return { kind: 'style' };
  }

  return { kind: 'other', kindPending: true };
}

function lorasPath(): string {
  return path.join(localAiRoot(), 'scripts', 'comic', 'loras.json');
}

export function runLoraClassify(options: { file?: string; dryRun?: boolean } = {}): ClassifyStats {
  const file = options.file ?? lorasPath();
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as { items?: Record<string, LoraCatalogItem> };
  const items = raw.items ?? {};
  const counts = Object.fromEntries(
    ['style', 'character', 'action', 'scene', 'clothing', 'quality', 'slider', 'other'].map((k) => [k, 0]),
  ) as Record<LoraKind, number>;
  let changed = 0;

  for (const [name, entry] of Object.entries(items)) {
    const probe: Probe = {
      name,
      label: entry.label ?? '',
      note: entry.note ?? '',
      trigger: entry.trigger ?? '',
    };
    const next = classifyLoraKind(probe, entry.kind);
    const prevKind = entry.kind;
    const prevPending = entry.kindPending === true;

    if (prevKind !== next.kind || prevPending !== !!next.kindPending) changed += 1;

    entry.kind = next.kind;
    if (next.kindPending) entry.kindPending = true;
    else delete entry.kindPending;

    counts[next.kind] += 1;
  }

  if (!options.dryRun) {
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(raw, null, 2) + '\n');
    fs.renameSync(tmp, file);
  }

  return { counts, otherRemaining: counts.other, changed };
}