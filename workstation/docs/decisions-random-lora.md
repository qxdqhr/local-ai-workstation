# 决策记录：随机 LoRA + LoRA 分类体系

日期：2026-11-17。需求方：主人。强度：拷打（四轮追问后定稿）。
状态：**待确认后执行**。

## 需求原文

> 新增随机 lora 功能
> 每次随机 2-3 个 lora，支持保存新 lora 组合，也支持直接选择 lora 组合，另外 lora 管理也要支持分类，动作 lora 等，看下现有 lora 怎么分类较好

## 一、LoRA 分类体系（8 类）

- 结论：`style` 画风 / `character` 角色 / `action` 动作姿势 / `scene` 情境 / `clothing` 服装 / `quality` 画质细化 / `slider` 形体滑块 / `other` 未分类。
- 理由：实测现有 103 条分类是混的——
  - `other`（25 条）里混着画质增强（highres-aesthetic-boost、rl-v0.1、Detailer）、构图、铅笔细节，还混着 `Breasts_Size_Slider`、`age_slider`、`MatureFemaleSlider`、`Dark_Slider` 四个滑块；
  - `concept`（16 条）里混着动作（`pole dancing`、`grabbing breasts`）和服装（`maid bikini`、`micro bikini`、`girl underwear`）；
  - 主人明确要求支持「动作 lora」分类，所以 `action` 必须独立成类。
- 重分方式：**自动初分 + 待确认**。按文件名/label 关键词初分，判不出的进 `other` 并标 `待人工确认`，在 LoRA 管理页单条修改。
- 理由：103 条逐条人工分成本太高，但完全自动又会错；自动 + 人工兜底是成本最低的准确路径。

## 二、随机抽取规则

### 1. 一次抽 2~3 个，数量可调

- 结论：默认 2，可在界面选 2 或 3。
- 理由：主人要 2~3 个且数量可调。

### 2. 全部 8 类都可被抽到，但**同类互斥**

- 结论：每类最多抽 1 个；总数 = 目标数量，抽不满就按实际数量给。
- 理由：两个 `style` 同时上会互相抵消，两个 `slider`（体重 + 胸围）会直接打架。主人选「同类互斥（每类最多 1）」。
- 例外：`other` 类不参与抽取（未分类条目质量不可控），只作展示与待确认来源。

### 3. 排除不兼容条目

- 结论：只抽 `present === true` 且 `baseModels` 兼容当前 `modelVersion`（含 `*`）的条目。沿用现有 `compatible()` 判定，不另写一套。

### 4. 强度用清单里的 `strengthHint`

- 结论：`strength_model` / `strength_clip` 直接取该条目的 `strengthHint`（缺省 0.8/0.8），不做随机抖动。
- 理由：主人选 A；可复现、不出怪值。

### 5. `trigger` 自动追加进正向提示词

- 结论：抽中条目若 `trigger` 非空，把它追加到正向提示词末尾；已存在相同词则不重复追加；不覆盖手改内容。
- 理由：主人选 A；不追加等于 LoRA 白抽。

### 6. 与「随机提示词」同时开启时：`character` 类冲突要提示

- 结论：两个功能都开时，若随机 LoRA 抽到 `character` 类，**弹提示让主人确认**（继续 / 重抽 / 关掉随机角色）。
- 理由：随机提示词可能已带 `hanami_saki`，再叠 `Yameii` 角色 LoRA 会串角色。主人选「提示确认」而非静默排除。

## 三、保存组合

- 结论：单次生成页随机结果旁给「存为 LoRA 组合」按钮；组合内容 = `name + modelVersion + loras[{name, strength_model, strength_clip, trigger, enabled}]`；重名时提示「覆盖 / 改名」，不静默覆盖。
- 理由：主人选 A；直接在选择器里可复选该组合（现有「LoRA 组合」下拉已支持）。
- 同时保留「直接选择 LoRA 组合」的现有下拉，不改变其行为。

## 四、交互

- 结论：与随机提示词完全一致——复选框「随机 LoRA」+ 数量选择（2/3）+「换一组」+ 8 类里可锁定（锁定类不换）+ 显示抽到的条目名与强度 + 勾选与锁定状态持久化（localStorage）。
- 理由：主人选「跟随机提示词完全一致」；两个开关长得一样，学习成本最低。

## 五、LoRA 管理页

- 结论：列表显示分类；支持**按分类筛选**；支持**单条修改分类**（下拉选 8 类之一）。不做批量改分类，不做自定义分类。
- 理由：主人选 A；103 条单条改足够，批量属于后续优化。

## 六、可复现

- 结论：作业记录本次抽中的 `name + strength_model/clip + 分类`，作业详情可见。
- 理由：与随机提示词一致，便于排查「为什么出这张图」。

## 待定问题

1. **`other` 类 25 条重分后还剩多少**：如果关键词判不出来，可能需要主人手工过一遍。
2. **`character` 类只有 4 条**（Yameii、Sophie、haneoka_meimi、DeepSeek 鲸鱼娘），随机抽到概率低，是否要补充角色 LoRA。
3. **组合是否带 `modelVersion` 校验**：现有 preset 已带，随机保存时沿用即可，但如果主人换了模型，组合会不可用——需要界面提示。

## 下一步（本次执行）

1. core：8 类分类体系 + 关键词自动初分脚本（103 条重分，写回 `scripts/comic/loras.json`，原字段不删）
2. core：随机 LoRA 抽取纯函数（同类互斥、兼容过滤、strenctHint、数量 2/3）
3. server：抽取接口 + 保存组合接口；作业记录来源
4. UI：单次生成页加「随机 LoRA」勾选 + 数量 + 换一组 + 类别锁定 + 条目名/强度显示 + 存为组合
5. UI：LoRA 管理页加分类列、分类筛选、单条改分类
6. 测试：抽取单测（同类互斥、兼容、数量、trigger 追加）、UI 回归、typecheck / test / test:web

## CLI 随机出图

命令行用法见 [random-cli.md](./random-cli.md)：`npm run gen:random`（日常出图）、`npm run accept:random`（验收 `--check`）。
