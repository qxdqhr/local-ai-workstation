# 决策：出片默认挂公用 LoRA + 四项配套优化（2026-11-21）

## 问题

「热点 / 自定义主题」这条自动出片路径，从 2026-10 起就没挂过任何 LoRA：

- `hot-auto.applyHotProjectCanvas()` 只写 `canvas` + `negative`，从不写 `loras`
- `promptlib.json` 的 `lora` 段只有一句 `_note`，`model.lora` 是空的
- 于是 `compile.resolveLoras()` 解析出 0 条 → 每张图都是裸底模

手动在界面里选过「LoRA 组合」的项目是有 LoRA 的（旧项目里能看到 `loras`），
所以「有的片子好、有的片子平」一直没被归因到这条路径上。

实测同一格（同 seed、同 scene，只差 LoRA）：挂了四件套的那张在发丝分层、脸部立体、
制服质感、背景窗光上明显更强。

## 决定

**自动出片默认挂一组「整片公用」的 LoRA**，按项目种子从 `scripts/comic/lora-presets.json` 里挑，
写进 `comic.json` 的 `loras` + `loraPreset`，`compile` 时挂到每一格并注入触发词。

理由：

1. 一致性优先。逐格随机 LoRA 会让风格在 32 格里乱跳，读者第一眼就看出来。
2. 可回退。组合是快照（`loras` + `loraPreset.id`），想换就改一处、重跑受影响格。
3. 覆盖面。修的是唯一一条「用户给题目就出片」的路径，而不是某个项目。

## 四项配套优化

| # | 优化 | 做法 | 触发点 |
| --- | --- | --- | --- |
| 2 | 组合按场景标签挑 | 组合加 `tags`（`classroom`/`night`/`dramatic`…），挑的时候拿剧本标题+主题按同义词匹配；没命中就退回全部可用组 | `lora-pick.tagHits` |
| 3 | 风格段与 LoRA 联动 | 挂了平涂类 LoRA 就去掉 `cel shading`；挂了厚涂类再去掉 `flat anime lineart` / `clean bold outlines` | `compile.adjustStyleForLoras` |
| 4 | 角色专用 LoRA | `promptlib.lora.characters[角色key]` 登记后自动合进公共组合；文件缺失/底模不兼容静默跳过 | `hot-auto.applyHotProjectCanvas` |
| 5 | 漂移自动重跑 | `gen --drift-retry` 跑完整批后算一次 drift，离群最远的格（发像素≥2%）换种子重跑，再复检 | `cli.cmdGen` + `drift-retry.planDriftRetries` |

## 安全阀

- **随机挑时跳过体型/年龄滑块类组合**（`sagging-*`、名字含 breast/age/muscle 等）。
  这类组合会把整片身材带跑，整片公用必须是「风格不变、只加质量」的组合。
  用户手动指定时仍允许——他就是要这个效果。
- **指定不可用的组合直接报错**，不静默降级。否则「以为挂了其实没挂」正是这次的原始故障。
- 三重体检：底模一致 / 文件在盘 / `compatibleWith`。

## 验证

```
typecheck 0 / boundaries 0 / npm test 0（新增 test:lora 4 条 + test:drift 4 条）
A/B：hot-1121-161174 p32 同 seed 重跑，挂 LoRA 版本细节与光影明显更强
```

## 遗留

- 学园偶像角色目前没有对应的 character LoRA（磁盘上的 4 条是 Yameii / Sophie / 圣少女 / 鲸鱼娘），
  第 4 项的机制通了但没有素材可用。等有 Anima 版角色 LoRA 时，登记进 `promptlib.lora.characters` 即生效。
- `drift` 只看发色色相，服装与画风的漂移还判不出来。要更进一步得做 CLIP 相似度，成本明显更高。
