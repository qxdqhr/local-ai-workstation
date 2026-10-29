/**
 * 一次性给「月村手球的减肥计划」每条台词绑语气。
 *
 * 语气的取值必须在该说话人 refAudio 的目录里真实存在，
 * 所以这里只用手里确认过的名字；错一个 setBinding 会直接抛。
 */

import { setBinding } from "../workstation/packages/core/src/dub/disk.ts";

const PROJECT = "temari_diet_10p";

/** 台词 → 语气（对着每句的意思挑的，不是随机） */
const TONES: Array<[string, number, string, string]> = [
  ["p01", 0, "temari", "急得不行"],        // 为什么数字会变成这样（被秤吓到）
  ["p02", 0, "temari", "别扭+不高兴"],     // 一定是坏了，秤的错（嘴硬）
  ["p03", 0, "kotone", "轻快"],             // 跟昨天一样（随口一说）
  ["p04", 0, "temari", "别扭+激动"],       // 不对，仪器在撒谎（争执）
  ["p05", 0, "temari", "自信"],             // 零食禁止，我自己扳回来（宣言）
  ["p06", 0, "saki", "自信"],               // 训练交给我（热血）
  ["p07", 0, "saki", "欣喜"],               // 超级耐力饮料，简称 SSD（得意）
  ["p08", 0, "temari", "平淡"],             // 七彩光，不能喝（冷眼）
  ["p09", 0, "temari", "愤怒+激动"],       // 你把炸衣剥了（炸毛）
  ["p10", 0, "saki", "认真+决心"],         // 这样对身体好（一本正经）
  ["p11", 0, "kotone", "惊讶"],             // 我的也没有炸衣（愣住）
  ["p12", 0, "temari", "平淡"],             // 只有制作人那份还留着（吐槽）
  ["p13", 0, "saki", "自信"],               // 这个节奏沿河跑（带节奏）
  ["p14", 0, "temari", "弱气"],             // 等一下，我喘不上气（求饶）
  ["p15", 0, "kotone", "轻快"],             // 地是斜的，数字没变（拆台）
  ["p16", 0, "saki", "欣喜"],               // 深蹲还能再来十个（兴奋）
  ["p17", 0, "kotone", "轻快"],             // 计划解散，去吃拉面（收尾）
  ["p18", 0, "temari", "委屈"],             // ……去（不甘心）
  ["p19", 0, "temari", "胆怯+迟疑"],       // 现在就要测量，还带 SSD（心虚）
  ["p19", 1, "temari", "愤怒+激动"],       // 为什么啊！（爆发）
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
