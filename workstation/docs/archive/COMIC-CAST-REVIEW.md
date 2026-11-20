# 漫画角色与 LoRA 工作流验收

按 [已确认的 grill 决策](decisions-comic-workflow.md) 实现。新界面使用 Tailwind，保留固定子页签、PC 独立滚动、已有保存与任务状态。

## 最终行为

- 角色页维护项目共享角色表：名称、外貌提示词、参考图关联、角色 LoRA、强度、触发词、启停。已有角色被其他组使用时，后端阻止删除；其他页面修改过角色资料时，拒绝覆盖旧版本。
- 每格多选出场角色；动作仍统一写在剧情里。不选角色是无人场景。卡片显示出场角色，分格详情展示已保存的实际编译结果。
- 新流程按所选角色拼外貌、触发词、公共补充、剧情、画风；角色 LoRA 只在出场分格加载。同名同配置去重，强度或触发词冲突明确报告来源，底模不兼容明确报错。
- 公共 LoRA 组合加载为独立快照；组内仅调强度和启停。增删模型、修改触发词在公共组合管理中完成。来源版本更新后先预览，再手动应用；预览明确提示会重置微调，不自动更新其他组。
- 操作页只保留任务操作，删除诊断入口及独立诊断统计。必需的生成前校验与实际错误反馈保留。
- 漫画列表返回入口位于标题右侧；ComfyUI 提示在右下角高层级悬浮，低于建组模态弹窗；建组表单使用弹窗；删除操作页重复说明。
- 修复已有分格控件保存遗漏：生成方式、参考图、遮罩、denoise 与 LoRA 缩放现在进入草稿、保存和编译链路。
- 修复漫画独立新项目反复请求不存在脚本所产生的 404；从脚本列表判断关联。

## 旧项目与数据

旧项目没有 `characterMode: cast-v1` 时保留旧编译路径，不批量改写、不自动重画。

启用步骤：**角色 → 预览角色迁移 → 启用角色管理 → 保存**。预览显示待导入的人设和单格覆盖。不能可靠拆分的多角色旧人设作为一个导入角色，由用户手工整理。取消预览不修改数据。单格旧手写覆盖明确展示；清空后才改用出场角色拼接。

共享角色表保存在项目的 `characters.json`，各组保留自己的出场选择与公共 LoRA 快照。旧组不会因共享角色表出现而自动迁移。导出时将当前共享角色表写入配置快照与清单，不改写原风格组文件。

角色参考图先在设定页登记，再在角色页关联；分格仍明确选择一个参考图，不把多张角色图自动合并输入生成模型。

## 验证与截图

| 验证 | 覆盖 |
| --- | --- |
| `npm run typecheck` / `npm run build` | 类型检查与生产构建 |
| `npm test` | 包依赖边界、核心回归、编辑控件、保存和任务 UI；新增角色核心测试已加入默认测试链 |
| `npm run test:comic-cast` | 新旧编译、双角色与按格 LoRA、无人场景、去重/冲突、覆盖、逐格参数保存、共享角色表、版本冲突、跨组删除保护、角色 LoRA 引用统计 |
| `npm run test:comic-cast-browser` | 临时项目上的真实新增/保存/重载、分格选择、实际服务端编译结果、公共快照微调与手动更新、缩放生效、迁移预览取消与启用 |
| `npm run test:comic-cast-export` | 实际 ZIP 中角色信息与清单为最新共享资料，原风格组快照不被改写 |
| 漫画页面检查 | 40 个桌面页面状态，控制台错误与项目修改请求均为 0 |
| `npm run test:comic-subtabs` / 侧栏检查 | 3 种 PC 宽度、9 组滚动位置，固定页签对齐；侧栏折叠、状态与路由保留 |

截图：[角色管理](../tests/review-evidence/comic-cast/characters.png)、[分格出场选择](../tests/review-evidence/comic-cast/panel-cast.png)、[公共快照微调](../tests/review-evidence/comic-cast/preset-adjustments.png)、[手动更新预览](../tests/review-evidence/comic-cast/preset-update-preview.png)、[迁移预览](../tests/review-evidence/comic-cast/migration-preview.png)、[任务操作](../tests/review-evidence/comic-cast/task-actions.png)。

优化前参考：[旧人设页](../tests/review-evidence/comic-content/before/left-3-1440.png)、[旧操作页](../tests/review-evidence/comic-content/before/left-4-1440.png)。

真实浏览器测试只创建 `ws_cast_test_*` 临时项目，结束后删除；不修改已有用户项目和公共组合。未启动 ComfyUI，未执行真实 GPU 出图；LoRA 是否进入正确的模型图由编译与现有图分配测试验证，画面质量不在本次验收范围。
