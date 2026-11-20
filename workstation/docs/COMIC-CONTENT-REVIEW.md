# 漫画构建子页内容优化

按 de-slop 检查左右两组子页的实际内容。保留桌面布局、固定子页签、业务参数及 API 行为。

| 子页 | 调整 | 优化前 | 优化后 |
| --- | --- | --- | --- |
| 分组 | 大封面卡片改为紧凑缩略图行；保留名称、当前组、进度、成品数和完整标识提示 | [截图](../tests/review-evidence/comic-content/before/left-0-1440.png) | [截图](../tests/review-evidence/comic-content/after/left-0-1440.png) |
| 设定 | 统一标签、输入框间距；底模和参考图区分段；长提示词按需预览，保留修改影响说明 | [截图](../tests/review-evidence/comic-content/before/left-1-1440.png) | [截图](../tests/review-evidence/comic-content/after/left-1-1440.png) |
| LoRA | 作用范围与管理入口集中，组合来源、各项强度与另存为操作分段 | [截图](../tests/review-evidence/comic-content/before/left-2-1440.png) | [截图](../tests/review-evidence/comic-content/after/left-2-1440.png) |
| 人设 | 放大编辑区，状态与字段名对齐，合并重复说明，删除未实现的插入入口 | [截图](../tests/review-evidence/comic-content/before/left-3-1440.png) | [截图](../tests/review-evidence/comic-content/after/left-3-1440.png) |
| 操作 | 重跑、诊断分段，取消嵌套底色和重复服务状态，保留启用条件、帮助和取消操作 | [截图](../tests/review-evidence/comic-content/before/left-4-1440.png) | [截图](../tests/review-evidence/comic-content/after/left-4-1440.png) |
| 分格 | 工具栏集中选择操作、已选数与进度，卡片状态改为轻量文字 | [截图](../tests/review-evidence/comic-content/before/view-0-1440.png) | [截图](../tests/review-evidence/comic-content/after/view-0-1440.png) |
| 成品图 | 导出选项纵向排列，数量对齐，去掉重复进度说明，保留过期保护 | [截图](../tests/review-evidence/comic-content/before/view-1-1440.png) | [截图](../tests/review-evidence/comic-content/after/view-1-1440.png) |
| 联络表 | 精简说明，已有联络表时就近提供更新按钮；未生成时保留空状态与前置条件 | [截图](../tests/review-evidence/comic-content/before/view-2-1440.png) | [截图](../tests/review-evidence/comic-content/after/view-2-1440.png) |
| 跨组矩阵 | 统一表头、当前列及空缺样式，显示总格数与组数，横向滚动保留完整缩略图 | [截图](../tests/review-evidence/comic-content/before/view-3-1440.png) | [截图](../tests/review-evidence/comic-content/after/view-3-1440.png) |

公共待办仅出现在分组与操作页；ComfyUI 启动与错误提示仍保留。新增与修改样式使用 Tailwind。

验证命令：`npm run typecheck`、`npm run build`、`npm test`、`WS_COMIC_REVIEW=comic-content node tests/comic-design.test.mjs after`、`npm run test:comic-subtabs`。

实际浏览器覆盖 44 个桌面状态（1440 / 1920），包括各子页、LoRA 选择、组合预览、重跑选项、诊断、多选、分格详情、历史版本和对比、变体组与矩阵；布局另覆盖 1280 / 1440 / 1920 的 9 组滚动状态。控制台错误与项目修改请求均要求为 0。

本次未触发真实 GPU 生成、导出或联络表重建；相关前置条件与回调由现有回归测试验证。没有修改核心生成逻辑或项目数据。
