# 祀（Si）—《明日方舟：终末地》人设关键词

来源：官方「祀 - 干员演示」卡面（[官方微博经新浪转载](https://www.sina.cn/news/detail/5351338566225158.html)）＋ 词频统计自 safebooru `si_(arknights)` 已收录 64 张同 tag 图（取样 40 张）＋ [Techannel 的 Si 角色 LoRA 说明](https://civitai.com/models/2834394/si-arknights-endfield-animaillustrious)。

---

## 一、身份速览

| 项目 | 内容 |
|---|---|
| 姓名 | 祀（Si ／ 日文 スー），玩家外号「小葱」 |
| 作品 | 明日方舟：终末地，ver.「丹青渡」（新区域「祀的画」） |
| 设定 | **巨兽代理人**（塔卫二上极少数之一），无业，与宏山科学院长期合作，由管理员推荐加入终末地工业 |
| 职业 | 辅助 · **寒冷**。机制：笔意 / 墨魂 / 终结技提供寒冷灼热增幅 |
| 阵营 | 宏山科学院　｜　种族：非公开　｜　生日：9月15日 |
| CV | 中文 幽舞越山 ／ 日文 种崎敦美 |
| 气质 | 傲娇＋老派文人范，爱题字落款、追时尚潮流、随心所欲 |

---

## 二、中文人设关键词（按部位拆）

- **发**：浅绿／薄荷绿**超长**发，**黑色挑染**，齐刘海＋两侧鬓发（发帘），头顶小黑金发冠／角状发饰，低发髻／松垮束发
- **眼**：蓝（青蓝）色大眼，长睫毛，眼尾上挑
- **耳**：**尖耳**（精灵耳，偏长）
- **角／尾**：**东方龙角**（黑底＋金／黄纹），覆鳞**龙尾**（可缠物、能持笔）
- **体**：白肤，肢端带青绿／蓝色渐变（booru 常标 `colored_extremities` `green_hands`）
- **服装**：白色（偏灰白）**无袖短连衣裙**，**分离式袖套**（detached sleeves），露肩，黑色高领颈饰＋珠链／手串，黑金机械臂铠（带黄绿发光刃），黑色长靴＋灰白袜，**大腿绑带**，胸前／腰侧有蓝色拉链式线条
- **道具**：**毛笔／画笔、卷轴**，墨龙与墨迹特效
- **配色**：薄荷绿 ＋ 白 ＋ 墨黑 ＋ 金 ＋ 青蓝

---

## 三、英文 tag 串（三档，按需取用）

> 词频依据：40 张同 tag 图中 `green_hair` ≈29、`blue_eyes` ≈30、`pointy_ears` ≈27、`dragon_horns` ≈26、`dragon_tail` ≈20、`bare_shoulders` ≈20、`black_streaks` ≈10、`detached_sleeves` ≈9、`white_dress` ≈8。

**A. 最小可用（裸底模、tag 权重不够时用）**
```
si_(arknights), arknights:_endfield, 1girl, solo, green hair, blue eyes, pointy ears, dragon horns, dragon tail, white dress
```

**B. 标准（推荐，无 LoRA 也能出对）**
```
si_(arknights), arknights:_endfield, 1girl, solo, green hair, black streaks, very long hair, blunt bangs, sidelocks, blue eyes, pointy ears, eastern dragon horns, dragon tail, white dress, detached sleeves, bare shoulders, thigh strap, grey socks, black boots, beads, bracelet
```

**C. 完整（要墨与画的主题时加尾巴这段）**
```
... + hair ornament, colored extremities, holding paintbrush, scroll, ink splash, black ink dragon, green theme
```

**负向（必加，不是可选）**
```
wings
```
> 理由（LoRA 作者实测）：她流动的黑色墨气在模型眼里就是翅膀形状，不压就长出真翅膀。其余沿用你项目 `negative_tag` 那一套。

---

## 四、接进本地 comic 流程

### 1) `scripts/comic/promptlib.json` → `character` 加一条

```json
"si_endfield": "si_(arknights), arknights:_endfield, 1girl, solo, green hair, black streaks, very long hair, blunt bangs, blue eyes, pointy ears, eastern dragon horns, dragon tail, white dress, detached sleeves, bare shoulders, thigh strap, grey socks, black boots"
```

```json
"character_tag": "si_endfield"
```

> ⚠️ 只要在界面上填了「全篇人设段」，这条就会**整条失效**（`compile.ts` 的四层回退：`panel.persona > spec.persona > 词库 _persona > 词库 character[tag]`）。要改风格就把这条**内容**抄进人设段再改，别只写风格词。

### 2) LoRA（强烈建议，底模正好对得上）

Techannel 的 `si_endfield` 有 **Anima 1.0** 版 —— 与你的 `anima-base-v1.0` 同架构，权重 **0.9–1.0**，不需要 patch 节点。把文件放进 `models/comfyui/loras/` 后：

```json
// promptlib.json → lora.available
{
  "name": "si_endfield_anima_v1.safetensors",
  "label": "祀 Si · Endfield（Anima 1.0）",
  "kind": "character",
  "trigger": "si_endfield",
  "note": "角色 LoRA。trigger 会自动注进人设段最前面；负向必须常驻 wings。文件名以实际下载到的为准。"
}
```

```json
// projects/comic/<项目>/comic.json → loras
[{ "name": "si_endfield_anima_v1.safetensors", "strength_model": 0.95, "strength_clip": 0.95 }]
```

作者建议：`si_endfield, dragon horns, dragon tail, white dress, detached sleeves` 就是全套正典，**别堆长 tag**，会稀释 trigger。

### 3) chibi Q 版（接 `ktn_test` 那一套）

```
si_(arknights), arknights:_endfield, 1girl, solo, green hair, black streaks, very long hair, blue eyes, pointy ears, dragon horns, dragon tail, white dress, detached sleeves, chibi, super deformed, 1 head tall, big head small body, flat 2D cartoon character, cel shading, flat color, solid color blocks, round chibi face, large rounded rectangle eyes, solid teal-blue eyes, pink blush, smiling, cute
```
配套负向记得：`wings`、`weapon`（她的机械画笔容易被画成武器）。

### 4) 参考图

官方卡面已下载到 `refs/si_endfield/`（`si_1.jpg` 干员演示特写、`si_2.jpg` 履历页、`si_3.jpg` 全景演示图）。项目参考图按规定要落在 `projects/comic/<项目>/references/` 下，需要的话我把这三张挪进去并在 `comic.json` 的 `references` 里登记。

---

## 五、易错点

1. **`wings` 必须进负向** —— 墨迹读作翅膀。
2. **角与尾的颜色会漂**：官方是黑角＋金纹（booru 上 `black_horns` `yellow_horns` `green_horns` 都有），要稳就写 `black horns, gold trim`；写 `green horns` 是画师自由发挥，不是正典。
3. **`black_streaks` 别漏**：她的绿发是带黑色挑染的，只写 `green hair` 会丢特征。
4. **系列 tag 要写全**：`arknights` ＋ `arknights:_endfield`，只写前者会串到明日方舟本家（她常被和「岁」家兄弟姐妹一起画）。
5. **主设定是白裙，不是机甲**：少数作品画 `futuristic armor`，那是同人换装；正典是 `white dress / grey dress + detached sleeves`。
6. **不要用 `1girl, solo` 之外的人数词**：她是单人角色串，多写 `2girls` 会和项目的 `multiple girls, 2girls` 负向打架。
7. 括号写法：`si_(arknights)` 在 SD1.5/SDXL 的 A1111 语法里下划线才是字面量；写成 `si (arknights)` 会被当权重分组。你的 anima/Qwen 编码器按字面量走，两种都能读，但**和其他底模共用一份词库时用下划线**。
