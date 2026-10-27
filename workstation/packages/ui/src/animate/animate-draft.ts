import type { AnimateConfig } from './animate-project';
import { isBgm } from '../shared/api/bgm-client';
const finite = (values: unknown[]) => values.every(v => typeof v === 'number' && Number.isFinite(v));
const motion = (value: unknown) => ['push', 'left', 'right', 'tilt-up', 'tilt-down', 'breathe', 'still'].includes(String(value));
const ease = (value: unknown) => ['smooth', 'linear', 'out', 'in'].includes(String(value));
export function isAnimateConfig(value: unknown): value is AnimateConfig {
  if (!value || typeof value !== 'object') return false;
  const v = value as AnimateConfig;
  return finite([v.seconds, v.fps, v.strength, v.zoom, v.transition, v.dof, v.handheld]) && motion(v.motion) && ease(v.ease)
    && !!v.panels && typeof v.panels === 'object' && Object.values(v.panels).every(p => p && typeof p === 'object'
      && finite([p.seconds, p.strength, p.zoom, p.dof, p.handheld].filter(n => n !== undefined))
      && (p.motion === undefined || motion(p.motion)) && (p.ease === undefined || ease(p.ease)))
    && !!v.audio && ['reuse', 'tts', 'none'].includes(v.audio.mode) && finite([v.audio.gapSeconds]) && ['trim', 'extend', 'speed'].includes(v.audio.overflow)
    && !!v.subtitle && ['dub', 'none'].includes(v.subtitle.mode) && typeof v.subtitle.showSpeaker === 'boolean' && finite([v.subtitle.fontScale, v.subtitle.bottomMargin, v.subtitle.maxWidth])
    && !!v.interp && ['none', 'blend', 'mci'].includes(v.interp.mode) && finite([v.interp.fps]) && isBgm(v.bgm);
}
