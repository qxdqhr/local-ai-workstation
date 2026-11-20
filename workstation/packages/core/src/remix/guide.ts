/**
 * FMW 中国风 Remix 速查常量。
 * 来源：D:\Local_AI\docs\FMW中国风Remix流程.md
 */

export interface RemixNoteRule {
  from: string;
  action: string;
}

export interface RemixChordRule {
  title: string;
  body: string;
}

export const FMW_REMIX_GUIDE = {
  sourceDoc: 'FMW中国风Remix流程.md',
  bpm: 132,
  timeSignature: '4/4',
  key: 'Fm',
  pentatonicNotes: ['F', 'A♭', 'B♭', 'C', 'E♭'],
  melodyRules: [
    { from: 'B♮', action: '优先向上挪到 C；也可向下到 A♭。保持旋律走向与重音位置不变' },
    { from: 'D♭', action: '向上到 D 或向下到 C；若是重拍长音，优先落到 C' },
    { from: 'E♮', action: '可短暂出现，但不要停在长音或强拍；过半拍改成 F 或 E♭' },
  ] satisfies RemixNoteRule[],
  chordRules: [
    {
      title: '保留进行，只做减法',
      body: '原和弦（Fm、E♭、D♭、Cm7 等）保留节奏位置与根音，不重写整个进行。',
    },
    {
      title: '去三音',
      body: '例如 Fm 的 F–A♭–C 删掉中间的 A♭，只留 F 与 C，声音立刻变空、变东方。',
    },
    {
      title: '替换刺耳音',
      body: '和弦里若含 B♮ 或过重的 D♭，删掉或换成相邻安全音即可。',
    },
  ] satisfies RemixChordRule[],
  acceptance:
    'A/B 切换副歌 Drop 时：低频能量不掉，但色彩已经完全换成中国风。',
} as const;

export type FmwRemixGuide = typeof FMW_REMIX_GUIDE;