# LoRA 管理界面重做任务（交给 Codex 执行）

> 目标：把「模型管理 → LoRA」这一页从「只能看 + 单条下载」补成**完整增删改查**，并把混乱的信息层级理清。
> 仓库：`D:\Local_AI\workstation`（DSH 插件，React + Tailwind token + primitives）
> 写于 2026-10-28。执行者：Codex。验收人：DSH。

---

## 一、现状（读代码得出，不是猜的）

| 位置 | 作用 |
| --- | --- |
| `packages/ui/src/app/models-page.tsx` | 模型页三个 tab：底模 / 权重文件 / **LoRA**；LoRA 传 `current`（当前底模版本） |
| `packages/ui/src/comic/comic-loras.tsx` | 231 行；`LoraCard` + 网格列表 + 搜索/状态/类型筛选 + 刷新 |
| `packages/ui/src/comic/lora-import.tsx` | 63 行；只支持**粘贴 Civitai 链接**导入 |
| `packages/ui/src/shared/api/lora-catalog-client.ts` | 11 行；只有一个 `list()` |
| 后端 `/loras` | 只读列表（含 name/label/kind/baseModels/trigger/present/preview/downloadUrl/note/usedBy/catalogued/strengthHint） |

**当前能做的**：查看列表、搜索、按「已下载/未下载/兼容当前底模」筛选、按类型筛选、刷新、点预览图放大、对**未下载且有 downloadUrl** 的条目点「校验并下载」、打开来源链接。

**当前不能做的（用户抱怨的「增删改查不全」）**：

1. **增**：只能从 Civitai 链接导入；不能登记本地已有文件、不能手工新建条目、不能补 trigger/说明。
2. **删**：完全没有。误导入的文件只能去资源管理器删，列表里永远留着脏数据。
3. **改**：完全没有。`label`、`kind`、`trigger`、`baseModels`、`strengthHint`、`note` 全都没法改；分类靠猜（`KIND_LABEL` 只有 style/character/other 三档，滑块/细节类都归到 other）。
4. **查**：只有搜索 + 三个筛选；**没有排序**（当前按「有预览图优先」硬排，用户想按名称/下载量/更新时间排不了）；没有分页；没有「只看不兼容」；筛选条件刷新后丢失。
5. **批量**：不能多选、不能批量删除/改类型/导出清单。

**UI 混乱的具体点**：

- 卡片信息堆叠：标题、文件名、两个 Pill 行、触发词、底模 Pill 行、建议强度、note、项目列表、下载区，**一张卡 9 块信息平铺**，扫视成本高。
- 「兼容/不兼容」用 `Pill state` 表达，和「已下载/未下载」混在同一视觉层级，分不清哪个是**状态**哪个是**能力**。
- 筛选区三个控件（搜索、状态、类型）+ 刷新按钮**挤在一行**，窄屏会换行错位。
- 空态只有一句「还没有登记 LoRA」，没有引导（该去哪下、怎么导入）。
- 导入区（`LoraImport`）常驻在卡片网格上方，占一整块，但不是主操作。
- 预览图大小固定 176px 高，**没有懒加载失败的占位设计**（只有「暂无预览图」一行字）。
- 分类文案硬编码中文，没有 i18n 挂钩（仓库其它地方已有 locale 机制）。
- 「未登记」`Pill` 与「未下载」语义接近，容易误解。

---

## 二、目标形态

一句话：**列表负责扫视与批量，抽屉负责编辑单条**。

```
┌ 工具栏：搜索 │ 排序 ▾ │ 类型 ▾ │ 状态 ▾ │ 兼容 ▾ │ [新建] [批量] [刷新]
├ 统计条：共 N · 本机 M · 兼容当前底模 K · 缺预览 J
├ 列表/网格（可切换）：勾选框 + 缩略图 + 名称 + 类型 + 底模 + 状态徽标 + 行内操作（编辑/删除/下载）
└ 右侧抽屉：编辑 label/kind/trigger/baseModels/strength/note/预览图，底部 [保存][删除]
```

---

## 三、需求细项

### R1 数据层（后端）

新增 `packages/core` + host 路由：

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/loras` | 保持现有返回结构，**补字段**：`createdAt`、`updatedAt`、`sizeBytes`、`source` |
| POST | `/loras` | 新建条目：`{name, label?, kind?, trigger?, baseModels?, strengthHint?, note?, downloadUrl?}`；`name` 必须对应本机真实文件或给出 `downloadUrl` |
| PATCH | `/loras/:name` | 部分更新上面任意字段 |
| DELETE | `/loras/:name?purge=bool` | 删除登记；`purge=true` 时**同时删本机权重文件**（二次确认） |
| POST | `/loras/:name/preview` | 上传/替换预览图（multipart） |
| POST | `/loras/import-local` | 登记本机已存在但未登记的 `.safetensors`（扫描 `work/loras` 与 `models/comfyui/loras`） |

要求：
- 写操作要落到 `work/loras-index.json`（`scripts/comic/loras.json` 对 DSH shell 只读，但**插件 host 有写权限**，可二选一，需注释说明选择）
- 所有写操作做**原子替换**（写临时文件再 rename），失败不留半截文件
- `DELETE purge=true` 必须先把文件移到 `work/loras/_trash/<时间戳>/` 而不是直接删，便于回滚
- 返回统一 `{ ok: true, data }` 或 `{ ok: false, error }`

### R2 工具栏与筛选

- 搜索：名称 / 文件名 / 触发词 / 底模（保持）
- **排序**：名称、类型、下载量（新增 `downloads` 字段，缺省 0）、最近更新；升/降序
- 类型：style / character / detail / slider / other（**新增 detail 与 slider 两档**）
- 状态：全部 / 已下载 / 未下载 / 缺预览
- 兼容：全部 / 仅兼容当前底模 / 仅不兼容
- 筛选与排序**写进 URL query 或 localStorage**，刷新后保留
- 工具栏在窄屏折成两行，不挤在一起

### R3 卡片 / 列表

- 两种视图：网格（默认）与紧凑列表，可切换并记忆
- 卡片信息分层：
  - **主区**：缩略图 + 名称（`label` 优先）+ 文件名（等宽小字）
  - **徽标区**：`已下载/未下载` 与 `兼容/不兼容` 用**不同形状**区分（状态用实心 Pill，能力用描边 Pill）
  - **折叠区**：触发词、建议强度、note、usedBy 收进「详情」折叠，默认收起
- 行内操作：`编辑`、`删除`、`下载`（条件显示）
- 多选：卡片左上勾选框；选中后底部浮出批量条（批量改类型 / 批量删除 / 导出 JSON）

### R4 编辑抽屉

- 右侧滑出（桌面 420px，窄屏全屏）
- 字段：名称（只读，文件主键）、显示名、类型、触发词、适用底模（多选，支持 `*`）、建议 strength（model/clip 两个数字）、备注、预览图（上传/删除）
- 底部：`保存`、`删除登记`、`删除登记并删除文件`（危险操作红色，二次确认弹窗写明文件名与大小）
- 保存后局部刷新该条，不整页重载

### R5 新建与本地导入

- 「新建」打开同一个抽屉，但名称为空的文本输入 + 提示「文件名需与 loras 目录下实际文件一致」
- "扫描本机未登记文件" 按钮：列出 `work/loras`、`models/comfyui/loras` 里存在但索引里没有的 `.safetensors`，一键批量登记（自动填 name/label=文件名）
- 保留现有 Civitai 链接导入入口，但收进「新建」抽屉的一个 tab

### R6 视觉与一致性

- 只用既有 token（`ws-*`）与 `primitives`（Button/Card/Input/Select/Pill/Tabs），**不要引入新 UI 库**
- 徽标不要超过 3 种颜色；危险操作用现有 danger 语义
- 空态给引导文案 + 一个主按钮
- 文案走现有 locale 机制（新增 key 即可，不要硬编码中文）
- 键盘可达：抽屉 Esc 关闭、Tab 顺序正确、删除需二次确认

---

## 四、验收标准

1. `node packages/plugin/scripts/build.mjs` 通过
2. `node packages/plugin/scripts/smoke.mjs` 全绿（新接口要有 smoke 覆盖：POST/PATCH/DELETE 各一条 + 越权/非法名 400）
3. `npm test` 全绿
4. 手测清单：
   - 改一条的 `label`/`kind`/`trigger` → 刷新还在
   - 删登记（不删文件）→ 列表消失、文件还在
   - 删登记 + 删文件 → 文件进 `_trash`
   - 新建本地登记 → 能出现在列表且标「已下载」
   - 批量改类型 → 一次生效
   - 排序/筛选/视图切换 → 刷新后还记得
   - 窄屏（<640px）不溢出、不重叠
5. 不破坏现有「校验并下载」流程；不动漫画/单图生成逻辑

---

## 五、约束

- 不改 `packages/core/src/comic/*` 的生成逻辑
- 不改 DSH 宿主、不重启 DSH（构建后由 DSH 自己安排）
- 提交前跑 `npm run check:boundaries`（204 模块 0 违规是基线）
- 索引文件写入要加文件锁或串行队列，避免并发写坏

---

## 六、交给 Codex 的执行方式

```
cd D:\Local_AI\workstation
codex exec --model 6.1sol -C . "按 docs/LORA管理UI优化任务.md 执行"
```

若 `6.1sol` 在该账号不可用，退回默认模型，并在报告里注明实际用的模型。
