# 漫画构建 de-slop 第二轮

日期：2026-11-15。继续按用户要求使用 de-slop，沿用 DESIGN.md、PC 场景和现有 Tailwind token；固定子 tab 的头部结构保持不动。

## 本轮调整

- 项目列表改为行布局，项目标题/目录、角色与画风、生成进度、更新时间横向对齐；完整时间保留在悬停提示，项目及参数数据不变。
- 常驻主操作改用共享 Button，并成为唯一填色强调按钮；保存与生成联络表保持次级。「联络表」按钮明确为「生成联络表」，与查看联络表的页签区分。
- 变体组名称去掉主操作中的长时间戳，完整标识仍在项目摘要和分组提示中；分组卡片不再重复显示创建时间。
- 项目人设和状态文字去掉过度边框，避免 label 内的状态标签拉伸成横条。
- LoRA 配置去掉逐项卡片外框，权重、启用、触发词、移除和排序保持原功能；资产选择项统一为靠左排列的图文按钮。
- 操作子页直接显示重跑与诊断，不再先套一层重复的「操作」折叠面板，也不重复主按钮的说明。重跑与诊断各自的低频选项仍可展开，危险操作的后果说明保留。
- 成品导出使用共享的紧凑按钮，保留所有禁用条件、过期提示及打包选项；历史版本按钮统一为紧凑矩形，历史数量使用 Lucide 图标。
- ComfyUI 未启动时使用普通状态提示，真正错误仍显示独立错误区；创建风格组的说明只保留复制范围、保存前置条件和产物隔离。

## 页面覆盖与验证

优化前后均检查 44 个 PC 页面状态，宽度为 1440px、1920px：

- 项目列表、新建项目表单、创建风格组。
- 分组、设定、LoRA、人设、操作五个配置子页。
- LoRA 资产弹窗、组合差异预览、重跑选项、诊断、多选分格。
- 分格、成品图/导出、联络表、跨组矩阵。
- 单格编辑、历史版本、并排对比、真实变体组、多组矩阵。

结果：`npm run build`、类型检查及 `npm test` 全部通过；专项检查 44 个状态通过，页面无横向溢出、主操作可见、控制台错误 0、项目修改请求 0。`npm run test:comic-subtabs` 的 3 种 PC 宽度 × 3 个滚动位置通过。

专项运行方式：设置 `WS_COMIC_REVIEW=comic-refinement` 后执行 `npm run test:comic-design`。该变量仅选择截图目录。

测试只读取数据和切换页面；单格预览沿用既有渲染请求。未点击保存、替换配置、重跑、采用历史版本、删除、真实导出或启动 GPU 任务。核心代码无改动。

## 前后截图

| 页面 | 优化前 | 优化后 |
| --- | --- | --- |
| 项目列表 | [截图](../tests/review-evidence/comic-refinement/before/list-1440.png) | [截图](../tests/review-evidence/comic-refinement/after/list-1440.png) |
| LoRA 配置 | [截图](../tests/review-evidence/comic-refinement/before/left-2-1440.png) | [截图](../tests/review-evidence/comic-refinement/after/left-2-1440.png) |
| 操作子页 | [截图](../tests/review-evidence/comic-refinement/before/left-4-1440.png) | [截图](../tests/review-evidence/comic-refinement/after/left-4-1440.png) |
| 导出区域 | [截图](../tests/review-evidence/comic-refinement/before/view-1-1440.png) | [截图](../tests/review-evidence/comic-refinement/after/view-1-1440.png) |
| 历史对比 | [截图](../tests/review-evidence/comic-refinement/before/panel-compare-1440.png) | [截图](../tests/review-evidence/comic-refinement/after/panel-compare-1440.png) |

完整记录：`tests/review-evidence/comic-refinement/after/report.json`；回归日志：同目录上一级的 `regression.log`。
