/** 漫画界面共用的小组件：随机种子按钮、对白坐标编辑。 */

import type { Dialogue, DialogueDefaults } from '@ws/core/comic/types';
export type { Dialogue } from '@ws/core/comic/types';

const fontLabels: Record<NonNullable<Dialogue["font_family"]>, string> = {
  yahei: "微软雅黑", heiti: "黑体", songti: "宋体", kaiti: "楷体", fangsong: "仿宋",
};
const styleLabels: Record<NonNullable<Dialogue["bubble_style"]>, string> = {
  rounded: "圆角", ellipse: "椭圆", box: "方框", cloud: "云朵", burst: "爆发",
};
const bubbleFonts = Object.keys(fontLabels) as (keyof typeof fontLabels)[];
const bubbleStyles = Object.keys(styleLabels) as (keyof typeof styleLabels)[];

export function DialogueDefaultsFields({ value, onChange, panel = false }: {
  panel?: boolean;
  value: DialogueDefaults;
  onChange: (value: DialogueDefaults) => void;
}) {
  return (
    <fieldset className="grid gap-3 rounded border border-ws-border p-3">
      <legend>{panel ? "本格对白样式" : "对白默认样式"}</legend>
      <label>气泡样式
        <select value={value.bubble_style ?? ""} onChange={e => onChange({ ...value, bubble_style: bubbleStyles.find(style => style === e.target.value) })}>
          <option value="">{panel ? "跟随项目" : "跟随对白类型"}</option>
          {bubbleStyles.map(style => <option key={style} value={style}>{styleLabels[style]}</option>)}
        </select>
      </label>
      <label>台词字体
        <select value={value.font_family ?? ""} onChange={e => onChange({ ...value, font_family: bubbleFonts.find(font => font === e.target.value) })}>
          <option value="">{panel ? "跟随项目" : "默认字体"}</option>
          {bubbleFonts.map(font => <option key={font} value={font}>{fontLabels[font]}</option>)}
        </select>
      </label>
      <label>台词字号（px）
        <input type="number" min={6} max={160} placeholder={panel ? "跟随项目" : "自动"} value={value.font_size ?? ""}
          onChange={e => onChange({ ...value, font_size: Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : undefined })}
          onBlur={() => {
            if (value.font_size !== undefined) onChange({ ...value, font_size: Math.min(160, Math.max(6, Math.round(value.font_size))) });
          }} />
      </label>
    </fieldset>
  );
}

/**
 * 生成一个随机种子。
 *
 * 范围刻意和 runner 的 randomSeed() 对齐（1 ~ 2^48 的整数）：
 * 这样「随机按钮填进去的值」和「留空时后端自己随机的值」是同一量级，
 * 将来想复现只要把种子抄下来就行。
 */
export function randomSeed(): number {
  const buf = new Uint32Array(2);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(buf);
    // 取 48 位：两个 32 位里低 16 位 + 高 32 位一半
    const hi = buf[0] & 0xffff;
    const lo = buf[1];
    return (hi * 2 ** 32 + lo) % 2 ** 48 || 1;
  }
  return Math.floor(Math.random() * 2 ** 48) || 1;
}

export function Coord({  label,
  value,
  onChange,
}: {
  label: string;
  value: [number, number];
  onChange: (value: [number, number]) => void;
}) {
  return (
    <label className="coord">
      {label}
      <span className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          step="0.01"
          min="0"
          max="1"
          value={value[0]}
          onChange={(e) => onChange([Number(e.target.value), value[1]])}
        />
        <input
          type="number"
          step="0.01"
          min="0"
          max="1"
          value={value[1]}
          onChange={(e) => onChange([value[0], Number(e.target.value)])}
        />
      </span>
    </label>
  );
}

/** 对白列表编辑器。落版时这些气泡由 PIL 叠到成品页上。 */export function DialogueEditor({
  dialogue,
  onChange,
}: {
  dialogue: Dialogue[];
  onChange: (next: Dialogue[]) => void;
}) {
  function patch(index: number, next: Partial<Dialogue>) {
    const copy = [...dialogue];
    copy[index] = { ...copy[index], ...next };
    onChange(copy);
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <span className="text-ws-dim">对白 {dialogue.length} 条（落版时叠加）</span>
        <button
          onClick={() =>
            /*
               * 插入**空**对白，不要插入占位文字。
               *
               * 原来这里写的是 text: "台词" —— 而那是**真内容**：落版时会被画进漫画。
               * 加一条、忘了填，成品上就出现「台词」二字。
               * 插空串之后风险变成「空气泡」，再由 validate 的规则挡住落版，
               * 而不是让一句假台词混进成品。
               */
              onChange([...dialogue, { kind: "speech", at: [0.06, 0.05], size: [0.58, 0.18], text: "" }])
          }
        >
          ＋ 加对白
        </button>
      </div>
      {dialogue.map((bubble, i) => {
        const [gx, gy] = bubble.at ?? [0.06, 0.05];
        const [gw, gh] = bubble.size ?? [0.58, 0.18];
        return (
        <div key={i} className="bubble-edit">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bubble.kind ?? "speech"}
              onChange={(e) => patch(i, { kind: e.target.value as Dialogue["kind"] })}
              aria-label={`第 ${i + 1} 条对白的类型`}
            >
              <option value="speech">对话</option>
              <option value="thought">心里话</option>
              <option value="narration">旁白</option>
            </select>
            <input
              value={bubble.text}
              onChange={(e) => patch(i, { text: e.target.value })}
              placeholder="中文台词"
              aria-label={`第 ${i + 1} 条对白的中文台词`}
            />
            <button className="icon" title="删除这条" onClick={() => onChange(dialogue.filter((_, j) => j !== i))}>
              ×
            </button>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1">
              气泡样式
              <select aria-label={`第 ${i + 1} 条对白的气泡样式`} value={bubble.bubble_style ?? ""}
                onChange={e => patch(i, { bubble_style: bubbleStyles.find(style => style === e.target.value) })}>
                <option value="">继承样式</option>
                {bubbleStyles.map(style => <option key={style} value={style}>{styleLabels[style]}</option>)}
              </select>
            </label>
            <label className="grid gap-1">
              字体
              <select aria-label={`第 ${i + 1} 条对白的字体`} value={bubble.font_family ?? ""}
                onChange={e => patch(i, { font_family: bubbleFonts.find(font => font === e.target.value) })}>
                <option value="">跟随项目设置</option>
                {bubbleFonts.map(font => <option key={font} value={font}>{fontLabels[font]}</option>)}
              </select>
            </label>
            <label className="grid gap-1">
              字号（px）
              <input className="w-24" type="number" min="6" max="160" step="1" placeholder="默认"
                aria-label={`第 ${i + 1} 条对白的字号`} value={bubble.font_size ?? ""}
                onChange={e => patch(i, { font_size: Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : undefined })}
                onBlur={() => {
                  if (bubble.font_size == null) return;
                  const size = Math.min(160, Math.max(6, Math.round(bubble.font_size)));
                  if (size !== bubble.font_size) patch(i, { font_size: size });
                }} />
            </label>
            <label className="grid gap-1">
              边框粗细（px）
              <input className="w-24" type="number" min="1" max="32" step="1" placeholder="自动"
                aria-label={`第 ${i + 1} 条对白的边框粗细`} value={bubble.border_width ?? ""}
                disabled={bubble.no_fill}
                onChange={e => patch(i, { border_width: Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : undefined })}
                onBlur={() => {
                  if (bubble.border_width == null) return;
                  const width = Math.min(32, Math.max(1, Math.round(bubble.border_width)));
                  if (width !== bubble.border_width) patch(i, { border_width: width });
                }} />
            </label>
          </div>
          <div className="coords">
            <Coord label="位置 x/y" value={bubble.at ?? [0.06, 0.05]} onChange={(v) => patch(i, { at: v })} />
            <Coord label="宽高" value={bubble.size ?? [0.58, 0.18]} onChange={(v) => patch(i, { size: v })} />
            {/*
              白底与尾巴是**每一条**的开关：
                白底关掉 = 不画气泡，文字带白描边直接压在画面上（像字幕）；
                尾巴关掉 = 不画尾巴，坐标留着，勾回来还是原来那条。
              勾选框写的是正向的「有」，存进 comic.json 的是 no_fill / no_tail，
              这样老项目（两个字段都没有）自动就是「有白底、有尾巴」。
            */}
            <label className="flex flex-wrap items-center gap-2 check" title="不勾 = 不画气泡，文字带白描边直接压在画面上">
              <input
                type="checkbox"
                checked={!bubble.no_fill}
                onChange={(e) => patch(i, { no_fill: e.target.checked ? undefined : true })}
              />
              <span>白底</span>
            </label>
            <label className="flex flex-wrap items-center gap-2 check" title="不勾 = 这一条不画尾巴（坐标保留，随时勾回来）">
              <input
                type="checkbox"
                checked={!bubble.no_tail}
                onChange={(e) => patch(i, { no_tail: e.target.checked ? undefined : true })}
              />
              <span>尾巴</span>
            </label>
            {bubble.no_tail ? null : (
              <>
                {/*
                  起点没设过时显示气泡中心 —— 界面上那个圆点就在渲染器回报的底边中点上，
                  拖一下才会写进 comic.json。不显示 0,0 那种假值。
                */}
                <Coord
                  label="尾巴起点 x/y"
                  value={bubble.tail_from ?? [gx + gw / 2, gy + gh / 2]}
                  onChange={(v) => patch(i, { tail_from: v })}
                />
                <Coord label="尾巴终点 x/y" value={bubble.tail ?? [0.5, 0.5]} onChange={(v) => patch(i, { tail: v })} />
                {/*
                  尾巴粗细：占**格子宽度**的比例（600px 的格子下 0.06 = 36px 宽）。
                  留空 = 按气泡高度与尾巴长度自动算（越长越宽，免得离得远成一根针）。
                */}
                <label className="coord" title="尾巴根部宽度，占格子宽度的比例。600px 宽的格子下 0.06 = 36px。留空 = 自动">
                  尾巴粗细
                  <input
                    type="number"
                    step="0.005"
                    min="0.004"
                    max="0.5"
                    placeholder="自动"
                    value={bubble.tail_width ?? ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "") {
                        patch(i, { tail_width: undefined });
                        return;
                      }
                      const n = Number(raw);
                      if (Number.isFinite(n) && n > 0) patch(i, { tail_width: Math.min(0.5, Math.max(0.004, n)) });
                    }}
                  />
                </label>
              </>
            )}
          </div>
          {bubble.no_tail ? (
            <p className="text-ws-dim coord-hint">尾巴起点 / 终点 / 粗细在这条关掉尾巴时先藏起来，勾上「尾巴」就回来。</p>
          ) : !bubble.tail_from ? (
            <p className="text-ws-dim coord-hint">
              尾巴起点还没定过：成品会自动贴「离终点最近的那条边」，图上那个圆点就是它 —— 拖一下就固定下来。
              起点到终点那条虚线就是尾巴三角形的正中线。
            </p>
          ) : null}
        </div>
        );
      })}
      {!dialogue.length ? <p className="text-ws-dim">这一格还没有对白。</p> : null}
    </div>
  );
}

// 拖动换算的纯函数在 dialogue-drag.ts —— 那个文件不依赖 React，可以在 node 里直接测。
export { atFromCenter, clampAt, clampPoint, dragResult, normFromLocal, resizeAboutCenter, resizeBox } from "./dialogue-drag.ts";
