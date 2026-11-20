# de-slop 界面优化记录

## 第一轮（2026-11-15）

日期：2026-11-15。

### 来源与安装

使用 [nagi-studio/skills 的 de-slop](https://github.com/nagi-studio/skills/tree/main/skills/rookie/de-slop)。这是以截图检查、删减装饰和重复信息为主的界面审查 skill。已通过 Codex skill-installer 安装至 `C:/Users/95166/.codex/skills/de-slop`，本轮读取使用，下次对话可自动识别。

按用户选择引入 Lucide React 1.73.0，替换概览、图片预览关闭及旧插件弹出按钮的手绘 SVG。采用具名图标导入，沿用同一套线条风格。项目约定写入根目录 `DESIGN.md`。

### 按清单修改

- 删除概览重复的引导说明及描述页面布局方式的尾注；保留八个制作入口、统计、状态、功能限制和服务操作。
- 概览步骤改成平面路线，去掉逐节点卡片边框、阴影和品牌色底。保留表达制作顺序的连接线。
- 共享 Card 删除渐变与阴影，嵌套 Card 不再套第二层边框、底色和圆角；状态文字不再普遍套药丸边框。
- 收敛 Tailwind 与遗留 CSS 的字号，使用现有 12/14/16/22px 四级，最小 12px；保留原字体和主题 token。
- 删除装饰毛玻璃，保留任务进度、加载、焦点与状态反馈；画布引导、透明背景棋盘等功能图形保留。
- 本轮只修改前端呈现及图标依赖，核心生成、队列、存储和服务端接口未改动。

### 验证

| 检查 | 结果 |
| --- | --- |
| `npm run build` | 生产构建成功 |
| `npm run typecheck` | 通过 |
| `npm test` | 完整回归通过，退出码 0；日志见 `tests/review-evidence/de-slop/regression.log` |
| `npm run test:de-slop` | 桌面 1440px、手机 390px 的概览和设置页通过；导航可用、页面无横向溢出、控制台错误 0 |
| `npm run test:web` | 10 个主分区、9 个读取接口、刷新恢复、跨源写保护、亮暗主题通过；控制台错误 0 |

截图实测：概览优化前 6 种字号（最小 11px），优化后 4 种（最小 12px）；设置页优化前 6 种，优化后 3 种。

| 页面 | 优化前 | 优化后 |
| --- | --- | --- |
| 桌面概览 | [截图](../tests/review-evidence/de-slop/before/概览-1440.png) | [截图](../tests/review-evidence/de-slop/after/概览-1440.png) |
| 手机概览 | [截图](../tests/review-evidence/de-slop/before/概览-390.png) | [截图](../tests/review-evidence/de-slop/after/概览-390.png) |
| 桌面设置 | [截图](../tests/review-evidence/de-slop/before/工作站设置-1440.png) | [截图](../tests/review-evidence/de-slop/after/工作站设置-1440.png) |
| 手机设置 | [截图](../tests/review-evidence/de-slop/before/工作站设置-390.png) | [截图](../tests/review-evidence/de-slop/after/工作站设置-390.png) |

---

## 第二轮（2026-11-16）

覆盖除概览、工作站设置外的全部主分区；漫画工作台优先，动捕/Remix 重点去新分区 AI 味。

### 分区改动摘要

| 分区 | 命中清单项 |
| --- | --- |
| 漫画构建 | 删除测试（新建表单流程说明）、药丸（状态描边 → 次级文字色）、卡片（新建表单去重复边框） |
| 有声漫画 | 删除测试（标题计数眉标、角色库副标题、参考音就绪重复提示）、药丸（台词状态 → 文字色） |
| 脚本构建 | 删除测试（标题计数、新建说明小字） |
| 动画生成 | 删除测试（标题计数眉标） |
| 模型管理 | 沿用第一轮模型页中性页签，无额外装饰 |
| 提示词库 | 删除测试（标题下跨项目说明） |
| 动捕 | 删除测试（标题眉标）、卡片（Card → section）、药丸（Pill 与文字重复） |
| Remix | 删除测试（眉标、「工作台」冗余）、卡片（Card → section）、药丸 |
| 单次生成 | 卡片/阴影（作业项去卡片阴影改分割线） |
| 云端生成 | 删除测试（标题下布局说明）、药丸（任务状态） |

### 仍保留的装饰及理由

- 漫画分格/任务**状态彩色文字**（非药丸）：表达可念/缺图/进行中等操作限制，删掉会丢信息。
- 动捕/Remix **音阶速查与安装检查列表**：业务参考内容，不是布局说明。
- 有声漫画项目页「修改台词后需重新确认说话人」：交接限制，非重复标题。
- 图片灯箱关闭钮 `rounded-full`：图标按钮触控区，非状态药丸。
- Card 组件标题旁 **7px 状态点**（settings 诊断）：表达服务在线/离线，无语义重复。

### 前后对比（1440px）

| 分区 | 优化前 | 优化后 |
| --- | --- | --- |
| 漫画构建 | [before](../tests/review-evidence/de-slop/round2/before/comic-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/comic-1440.png) |
| 有声漫画 | [before](../tests/review-evidence/de-slop/round2/before/dub-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/dub-1440.png) |
| 脚本构建 | [before](../tests/review-evidence/de-slop/round2/before/script-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/script-1440.png) |
| 动画生成 | [before](../tests/review-evidence/de-slop/round2/before/animate-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/animate-1440.png) |
| 模型管理 | [before](../tests/review-evidence/de-slop/round2/before/models-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/models-1440.png) |
| 提示词库 | [before](../tests/review-evidence/de-slop/round2/before/prompts-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/prompts-1440.png) |
| 动捕 | [before](../tests/review-evidence/de-slop/round2/before/mocap-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/mocap-1440.png) |
| Remix | [before](../tests/review-evidence/de-slop/round2/before/remix-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/remix-1440.png) |
| 单次生成 | [before](../tests/review-evidence/de-slop/round2/before/jobs-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/jobs-1440.png) |
| 云端生成 | [before](../tests/review-evidence/de-slop/round2/before/cloud-1440.png) | [after](../tests/review-evidence/de-slop/round2/after/cloud-1440.png) |

约定追加至根目录 `DESIGN.md` 末尾三条（列表眉标、状态药丸、工具分区 section）。

---

## 第二轮补做（2026-11-16，round2b）

上一轮仅删标题计数眉标，未按八条清单逐区审查；动捕改前截图为加载态。本轮逐分区过清单，截图脚本 `tests/de-slop-round2b-browser.test.mjs` 等待内容渲染后再截。

### 逐分区清单（八条：删 / 渐变 / 图标 / 卡片 / 字号 / 圆角 / 文案 / 动画）

| 分区 | 删 | 渐变 | 图标 | 卡片 | 字号 | 圆角 | 文案 | 动画 | 改动处数 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 漫画 | 成品页说明、建组说明 | — | ▸→Chevron | 新建/作业/遗留去嵌套 Card；LoRA 项去圆角卡 | 已≤4 | 内层对齐 | — | — | 9 |
| 有声漫画 | — | — | — | 分页去圆角 Card | 已≤4 | — | 权重空态收短 | — | 3 |
| 脚本 | 角色顺序眉标 | — | — | — | 已≤4 | — | — | — | 1 |
| 动画 | — | — | — | 分格/参数去 Card 套 Card | 已≤4 | — | — | — | 2 |
| 模型 | 底模作用范围、VAE 说明、kind 重复 | — | — | 底模/VAE/权重 Card→section | 已≤4 | — | — | — | 4 |
| 提示词库 | 导入/备份/复制说明、重复状态 | — | — | 列表去双层圆角 | 已≤4 | — | 空态收短 | — | 6 |
| 动捕 | **显存行与 message 重复** | — | — | 已是 section | 已≤4 | — | — | — | 1 |
| Remix | — | — | — | 已是 section | 已≤4 | — | — | — | 0（已净） |
| 单次生成 | 页眉说明、空态长文、Comfy 说明 | — | — | 作业/提交/直出去 Card | 已≤4 | — | 按钮已是动作 | — | 8 |
| 云端 | 产物空态长文 | — | — | 三 Card→section | 已≤4 | — | — | — | 4 |

**不需要改（有截图依据）**：Remix 三 section 已是平铺；动画/脚本列表页列表行本身无药丸无阴影；漫画工作台主操作条与分格图为业务必需（round2b before 截图 `comic-1440.png` 可见）。

**空态说明**：动画列表、脚本列表若本地无项目，对比仅覆盖空态（截图脚本会等待「还没有…」文案，非加载态）。

### 前后对比（1440px，内容态）

| 分区 | 优化前 | 优化后 |
| --- | --- | --- |
| 漫画构建 | [before](../tests/review-evidence/de-slop/round2b/before/comic-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/comic-1440.png) |
| 有声漫画 | [before](../tests/review-evidence/de-slop/round2b/before/dub-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/dub-1440.png) |
| 脚本构建 | [before](../tests/review-evidence/de-slop/round2b/before/script-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/script-1440.png) |
| 动画生成 | [before](../tests/review-evidence/de-slop/round2b/before/animate-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/animate-1440.png) |
| 模型管理 | [before](../tests/review-evidence/de-slop/round2b/before/models-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/models-1440.png) |
| 提示词库 | [before](../tests/review-evidence/de-slop/round2b/before/prompts-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/prompts-1440.png) |
| 动捕 | [before](../tests/review-evidence/de-slop/round2b/before/mocap-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/mocap-1440.png) |
| Remix | [before](../tests/review-evidence/de-slop/round2b/before/remix-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/remix-1440.png) |
| 单次生成 | [before](../tests/review-evidence/de-slop/round2b/before/jobs-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/jobs-1440.png) |
| 云端生成 | [before](../tests/review-evidence/de-slop/round2b/before/cloud-1440.png) | [after](../tests/review-evidence/de-slop/round2b/after/cloud-1440.png) |