import type { AnimateFinishConfig, VideoTitleCard, WordStyle } from '@ws/core/schedule/hot-compose';
import { Input, Select } from '../primitives';

function CardFields({ label, card, onChange }: {
  label: string;
  card: VideoTitleCard;
  onChange: (card: VideoTitleCard) => void;
}) {
  const set = <K extends keyof VideoTitleCard>(key: K, value: VideoTitleCard[K]) => onChange({ ...card, [key]: value });
  return (
    <fieldset className="grid gap-3 rounded border border-ws-border p-3 [&>label]:grid [&>label]:gap-1">
      <legend>{label}</legend>
      <label><span><input type="checkbox" checked={card.enabled} onChange={e => set('enabled', e.target.checked)} /> 启用{label}</span></label>
      <label>文字
        <textarea rows={3} maxLength={500} value={card.text} placeholder={label === '片头' ? '默认显示项目标题' : '默认显示「完」'}
          onChange={e => set('text', e.target.value)} />
      </label>
      <label>时长（秒）<Input type="number" min={0.3} max={15} step={0.1} value={card.seconds} onChange={e => set('seconds', Number(e.target.value))} /></label>
      <label>字号（px）<Input type="number" min={12} max={240} value={card.fontSize} onChange={e => set('fontSize', Number(e.target.value))} /></label>
      <label>文字颜色<Input type="color" value={card.color} onChange={e => set('color', e.target.value)} /></label>
      <label>背景颜色<Input type="color" value={card.background} onChange={e => set('background', e.target.value)} /></label>
      <label>水平对齐
        <Select value={card.horizontal} onChange={e => set('horizontal', e.target.value as VideoTitleCard['horizontal'])}>
          <option value="left">靠左</option><option value="center">居中</option><option value="right">靠右</option>
        </Select>
      </label>
      <label>垂直位置
        <Select value={card.vertical} onChange={e => set('vertical', e.target.value as VideoTitleCard['vertical'])}>
          <option value="top">上方</option><option value="center">居中</option><option value="bottom">下方</option>
        </Select>
      </label>
    </fieldset>
  );
}

export function AnimateCards({ value, onChange }: { value: AnimateFinishConfig; onChange: (value: AnimateFinishConfig) => void }) {
  const defaults: VideoTitleCard = {
    enabled: false, text: '', seconds: 2, fontSize: 56, color: '#202020', background: '#ffffff',
    horizontal: 'center', vertical: 'center',
  };
  return <div className="grid gap-4 md:grid-cols-2">
    <CardFields label="片头" card={value.intro ?? defaults} onChange={intro => onChange({ ...value, intro })} />
    <CardFields label="片尾" card={value.outro ?? { ...defaults, seconds: 1.5 }} onChange={outro => onChange({ ...value, outro })} />
  </div>;
}

export function AnimateEffects({ value, onChange }: { value: AnimateFinishConfig; onChange: (value: AnimateFinishConfig) => void }) {
  const words = value.words ?? {};
  const set = <K extends keyof WordStyle>(key: K, next: WordStyle[K]) => onChange({ ...value, words: { ...words, [key]: next } });
  return <div className="grid max-w-[680px] gap-3 [&>label]:grid [&>label]:gap-1">
    <label><span><input type="checkbox" checked={value.sfx ?? false} onChange={e => onChange({ ...value, sfx: e.target.checked })} /> 自动添加翻页及场景音效</span></label>
    <label><span><input type="checkbox" checked={words.on ?? false} onChange={e => set('on', e.target.checked)} /> 根据分格剧情添加拟声字</span></label>
    {words.on ? <>
      <label>位置<Select value={words.position ?? 'auto'} onChange={e => set('position', e.target.value as WordStyle['position'])}>
        <option value="auto">自动错开</option><option value="tl">左上</option><option value="tr">右上</option>
        <option value="bl">左下</option><option value="br">右下</option><option value="center">中央</option>
      </Select></label>
      <label>文字颜色<Input type="color" value={words.color ?? '#ffffff'} onChange={e => set('color', e.target.value)} /></label>
      <label>描边颜色<Input type="color" value={words.outline ?? '#111111'} onChange={e => set('outline', e.target.value)} /></label>
      <label>字号（画布宽度 %）<Input type="number" min={3} max={40} value={Math.round((words.scaleRatio ?? 0.19) * 100)} onChange={e => set('scaleRatio', Number(e.target.value) / 100)} /></label>
      <label>描边（字号 %）<Input type="number" min={0} max={30} value={Math.round((words.outlineWidth ?? 0.09) * 100)} onChange={e => set('outlineWidth', Number(e.target.value) / 100)} /></label>
      <label>倾斜角度<Input type="number" min={-45} max={45} value={words.rotate ?? 0} onChange={e => set('rotate', Number(e.target.value))} /></label>
      <label>停留上限（秒）<Input type="number" min={0.2} max={4} step={0.1} value={words.holdSeconds ?? 1.2} onChange={e => set('holdSeconds', Number(e.target.value))} /></label>
      <label>入场方式<Select value={words.enter ?? 'fade'} onChange={e => set('enter', e.target.value as WordStyle['enter'])}>
        <option value="fade">淡入</option><option value="pop">弹出</option><option value="none">直接出现</option>
      </Select></label>
    </> : null}
  </div>;
}
