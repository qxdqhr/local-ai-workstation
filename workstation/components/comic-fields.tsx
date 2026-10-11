/** 漫画界面共用的小组件：随机种子按钮、对白坐标编辑。 */

export interface Dialogue {
  kind?: "speech" | "thought" | "narration";
  at?: [number, number];
  size?: [number, number];
  tail?: [number, number];
  text: string;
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
      <span className="row">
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
    <div className="stack">
      <div className="row between">
        <span className="muted">对白 {dialogue.length} 条（落版时叠加）</span>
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
      {dialogue.map((bubble, i) => (
        <div key={i} className="bubble-edit">
          <div className="row">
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
          <div className="coords">
            <Coord label="位置 x/y" value={bubble.at ?? [0.06, 0.05]} onChange={(v) => patch(i, { at: v })} />
            <Coord label="宽高" value={bubble.size ?? [0.58, 0.18]} onChange={(v) => patch(i, { size: v })} />
            <Coord label="尾巴 x/y" value={bubble.tail ?? [0.5, 0.5]} onChange={(v) => patch(i, { tail: v })} />
          </div>
        </div>
      ))}
      {!dialogue.length ? <p className="muted">这一格还没有对白。</p> : null}
    </div>
  );
}

// 拖动换算的纯函数在 dialogue-drag.ts —— 那个文件不依赖 React，可以在 node 里直接测。
export { clampAt, clampPoint, dragResult, normFromLocal } from "./dialogue-drag.ts";
