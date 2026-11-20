# 漫画构建界面优化

2026-11-15，按已安装的 de-slop 检查，仅优化 PC 界面呈现，核心逻辑与项目参数不变。

## 调整

- 工作台采用左侧 360–440px 配置栏、右侧剩余空间展示画面；应用外壳固定窗口高度，左右内容分别滚动，主操作保留在共同头部。
- 配置页签改为「分组 / 设定 / LoRA / 人设 / 操作」，保留完整无障碍名称和提示，避免窄配置栏换行。
- 配置与画面页签放在各栏独立的固定头部，内容在下方各自滚动；主操作去掉阴影，重复的卡片边框、玻璃效果和首页链接删去。
- 项目设定、人设和模型作用范围说明缩短，保留覆盖规则、保存要求和参数影响。完整采样摘要仍可通过头部提示查看。
- 分格图完整显示，卡片提示词缩为两行摘要，完整内容仍在 title 和单格编辑中；重跑及回退按钮统一使用 Lucide 图标。
- 成品图与导出区域改为平面工具区，保留过期状态、拼页前置条件和打包选项。
- 跨组矩阵按实际组数计算列宽，不再固定预留九列；图片完整呈现，避免单组场景浪费表格宽度。
- 新建项目表单采用 PC 双列、统一间距和主按钮；新建分组表单、LoRA 配置、单格编辑、历史版本和并排对比均在本轮检查范围内。

## 验证

- `npm run build`：生产编译和类型检查通过。
- `npm test`：完整既有回归通过，日志见 `tests/review-evidence/comic-design/regression.log`。
- `npm run test:comic-design`：34 个桌面状态通过，覆盖 1440px 与 1920px。页面横向溢出 0、主操作被遮挡 0、控制台错误 0、项目修改请求 0。
- `npm run test:web`：10 个主路由、9 个读取接口、刷新恢复和亮暗主题通过，确认窗口高度调整未破坏主界面。

专项测试等待工作台真实加载后才截图，覆盖列表、新建项目、创建分组、五个配置页签、四个工作视图、单格编辑、历史切换、并排对比、真实变体组和多组矩阵。

检查过程只读取数据与切换界面；单格编辑会调用既有 `POST /preview` 渲染预览，这是 CPU 预览请求，单独记录，不计为项目保存或生成请求。未点击保存、重跑、采用历史版本、删除或导出，未启动 GPU 任务。实际写入和生成行为由现有回归验证，没有消耗真实模型任务。

## 前后截图

| 页面 | 优化前 | 优化后 |
| --- | --- | --- |
| 项目设定与分格 | [截图](../tests/review-evidence/comic-design/before/left-1-1440.png) | [截图](../tests/review-evidence/comic-design/after/left-1-1440.png) |
| 新建项目 | [截图](../tests/review-evidence/comic-design/before/new-project-1440.png) | [截图](../tests/review-evidence/comic-design/after/new-project-1440.png) |
| 人设提示词 | [截图](../tests/review-evidence/comic-design/before/left-3-1440.png) | [截图](../tests/review-evidence/comic-design/after/left-3-1440.png) |
| 成品图与导出 | [截图](../tests/review-evidence/comic-design/before/view-1-1440.png) | [截图](../tests/review-evidence/comic-design/after/view-1-1440.png) |
| 跨组矩阵 | [截图](../tests/review-evidence/comic-design/before/view-3-1440.png) | [截图](../tests/review-evidence/comic-design/after/view-3-1440.png) |

其余截图与检查明细：`tests/review-evidence/comic-design/after/report.json`，包含真实变体组和单格历史对比。

## 子页签错位修复

用户截图显示页签浮在图片和分组中间，左侧还发生换行。旧结构将 sticky 页签放在滚动内容中，左右前置内容和遗留 margin 不一致；复现时左右页签相差约 153px。

修复为固定头部 + 独立 `.comic-pane-scroll`，页签不再依赖 sticky。统一头部高度、清除旧 margin，并保持不换行。回归用用户同一变体组，分别验证 1280/1440/1920px × 滚动 0/300/900px：9 个组合通过，页签顶部差值小于 2px、内容不覆盖、切换正常、控制台错误 0。

`npm run test:comic-subtabs` 已先在旧布局上失败，再在修复后通过；`npm test` 完整回归通过。证据：`tests/review-evidence/comic-subtabs/before/report.json`、`after/report.json` 与各滚动截图。
