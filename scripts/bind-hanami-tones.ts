/**
 * 给「花海家的体能训练日」每条台词绑语气（对着台词意思挑）。
 */

import { setBinding } from "../workstation/packages/core/src/dub/disk.ts";

const PROJECT = "hanami_training_8p";

const TONES: Array<[string, number, string, string]> = [
  ["p01", 0, "saki", "欣喜"],          // 佑芽，今天是训练日！
  ["p02", 0, "ume", "委屈"],           // 姐姐，我还困着呢
  ["p03", 0, "saki", "认真+决心"],     // 先从拉伸开始吧
  ["p04", 0, "ume", "决心+激动"],      // 我也能好好做到的
  ["p05", 0, "saki", "自信"],          // 接下来沿河跑吧
  ["p05", 1, "saki", "疑惑"],          // 佑芽，能跟上吗？
  ["p06", 0, "ume", "慌张"],           // 姐姐才是不行了吧
  ["p07", 0, "ume", "委屈"],           // 已经到极限了，让我歇会儿
  ["p08", 0, "saki", "欣喜"],          // 跑得不错，辛苦了
  ["p09", 0, "saki", "认真+决心"],     // 接下来做深蹲
  ["p10", 0, "ume", "决心+激动"],      // 我才不会输给姐姐！
  ["p11", 0, "ume", "活力"],           // 姐姐，我还要继续
  ["p12", 0, "saki", "惊讶"],          // 佑芽居然会说出这种话
  ["p13", 0, "saki", "自信"],          // 最后冲刺跑回家，绝对不输！
  ["p14", 0, "ume", "慌张"],           // 姐姐等等我——
  ["p15", 0, "saki", "欣喜"],          // 今天的佑芽，真的很努力
  ["p16", 0, "ume", "欣喜"],           // 嗯，明天也一起练吧
];

let ok = 0;
for (const [panel, index, speaker, tone] of TONES) {
  try {
    setBinding(PROJECT, panel, index, speaker, tone);
    ok += 1;
  } catch (error) {
    console.log("失败", panel, index, tone, error instanceof Error ? error.message : error);
  }
}
console.log(`绑定完成 ${ok}/${TONES.length}`);
