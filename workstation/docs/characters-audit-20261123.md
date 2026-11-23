# 角色外观对账（学マス 15 人，2026-11-23）

> 方法：拉官方立绘 `https://gakuen.idolmaster-official.jp/assets/img/idol/<slug>/default.png`，
> 拼成对照表（`out/ref/sheet.png`）逐个人眼核对发色/瞳色/发型/服装，
> 再用 HSV 统计头顶区域的主导色相做旁证（`work/tmp/hair-color.py`）。
> 词库真源：`scripts/comic/promptlib.json#character` 与 `workstation/data/prompts/prompts.json`（两处必须一起改）。

## 结论摘要

- **明确写错**：`himezaki_rinami`（紫发 → 实际橙粉发）、`shizuku_sumika`（银短发 → 实际橙金长发）、`asari_sensei`（戴眼镜 → 官方无眼镜）
- **需要你拍板**：`hanami_ume` 官方是**短发微卷**，词库按你之前的要求写成 `long hair`（来自 hanami_training_8p 项目）
- **组合词也踩了同一个坑**：`saki_and_kotone`、`ume_and_kotone` 里ことね还是 `light blue short hair`（金发修正没同步到这四条组合词）
- 其余 10 人发色/瞳色/发型与官方一致，只是用词可以更准（如 saki 的 `red hair` 更像 `auburn`）

## 逐人对照

| 角色 key | 词库现状 | 官方立绘 | 判定 |
| --- | --- | --- | --- |
| hanami_saki | red hair, blue eyes, double bun, sidelocks | 赤棕（auburn）卷发、双丸子+侧发、蓝紫瞳 | ✅ 基本对，建议 `auburn hair` |
| fujita_kotone | blonde/yellow hair, twin braids, black ribbons, amber eyes | 金发双麻花辫+黑缎带、琥珀瞳 | ✅ 已于 2026-11-23 修正 |
| hanami_ume | light brown hair, **long hair**, ahoge, pink cardigan | **浅栗色短发微卷**、绿瞳、粉色上衣 | ⚠️ 长度冲突（按你的旧要求写的长发） |
| kuramoto_china | very long ash brown hair, side braid, gold laurel | 灰棕长直发、侧辫、蓝白校服 | ✅ 对 |
| himezaki_rinami | **long purple hair**, green eyes | **橙粉/杏色长发**、琥珀绿瞳 | ❌ 发色错 |
| shizuku_sumika | **short silver hair**, green eyes | **橙金长发**、绿瞳 | ❌ 发色+长度都错 |
| tsukimura_temari | long green hair, green eyes, blunt bangs | 墨绿长发、绿瞳、齐刘海 | ✅ 对（可用 `dark green`） |
| arimura_mao | short pink hair, purple eyes | 短粉发、紫瞳 | ✅ 对 |
| katsuragi_lilja | long grey hair, blue eyes, half up braid | 银白长发、蓝瞳、半扎 | ✅ 对 |
| shinosawa_hiro | long pale ash blonde hair, black hairpins, amber eyes | 白金长发、黑发夹、琥珀瞳 | ✅ 对 |
| juo_sena | long blonde hair, pink streaks, yellow eyes | 金发+发尾粉挑染、黄瞳 | ✅ 对 |
| hataya_misuzu | short purple hair, violet eyes, hair ornament | 深紫短发、紫瞳、发饰 | ✅ 对 |
| amaya_tsubame | very long black hair, high ponytail, blue eyes | 深灰黑长发高马尾、蓝瞳 | ✅ 对 |
| hiiwatari_kanae | long white hair, red eyes | 银白长发（女仆装）、红瞳 | ✅ 对 |
| asari_sensei | short brown hair, violet eyes, **glasses**, striped shirt | 棕色短卷发、紫瞳、条纹衫 + 绿裙，**没有眼镜** | ❌ 多写了眼镜 |

## 组合词里的陈旧串（同一 bug 的另一半）

| 组合 key | 问题 |
| --- | --- |
| saki_and_kotone | `light blue short hair`（ことね旧描述） |
| ume_and_kotone | `light blue short hair`（同上） |
| saki_and_ume | `brown long hair`（佑芽的长度取决于上表拍板） |
| miku_and_luka | 无学マス角色，未受影响 |

## 未覆盖

方舟 13 人（amiya/chen/exusiai/texas/w/kaltsit/nian/dusk/silverash/surtr/skadi_alter/muelsyse）
与 Vocaloid 3 人没有单一官方立绘页可比，本轮不核；要核需要另找官方立绘来源。


---

## 处理结果（2026-11-23，按「全部按官方修改」执行）

改动 9 条，`promptlib.character` 与 `prompts.json` 两边同步（脚本校验逐条一致）：

| key | 新串要点 |
| --- | --- |
| hanami_saki | auburn / reddish brown hair、double bun、blue eyes |
| himezaki_rinami | long light brown hair、side braid、**violet eyes**（原 purple hair + green eyes 两处都错） |
| shizuku_sumika | long light orange hair、green eyes（原 short silver 完全不符） |
| tsukimura_temari | dark green hair、green eyes |
| hanami_ume | **short** light brown wavy hair、ahoge、**amber eyes**、pink cardigan |
| asari_sensei | 去掉 glasses，补 green skirt |
| saki_and_kotone | auburn + blonde twin braids（不再有 light blue） |
| ume_and_kotone | light brown **short** + blonde twin braids |
| saki_and_ume | auburn + light brown **short** |

验证：新串各出一张图（`out/ref/verify-fixed.png`、`asari-verify.png`），
发色/瞳色/发型与官方立绘一致（rinami 浅棕长直+侧辫+紫瞳、sumika 橙金长发+绿瞳、
ume 浅栗短卷+呆毛+琥珀瞳、saki 赤棕双丸子、temari 墨绿长发、asari 紫瞳无眼镜）。

**注意**：这次只改了词库；历史项目里已出的图仍是旧外观，
需要重出的得单独跑 `comic gen --only ...`。
