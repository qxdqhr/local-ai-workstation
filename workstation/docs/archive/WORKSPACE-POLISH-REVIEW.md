# 工作站界面与角色提示词调整

## 当前决定

此处角色方案取代 decisions-comic-workflow.md 和 COMIC-CAST-REVIEW.md 中早期角色绑定 LoRA 的方案。

- 角色仅维护名称和可复用提示词，可存入现有提示词库，也可复制库中词条到项目。复制后独立编辑。
- 分格选择出场角色，动作继续写在剧情中。新项目仅使用风格组 LoRA；角色 LoRA 与分格缩放不再提供编辑入口。
- 旧配置保留原始数据和旧行为，通过预览并明确确认后切换统一组 LoRA，不自动迁移或重画。
- 新建脚本、漫画项目入口使用 Lucide 加号，保留可访问名称和悬停提示。
- 提示词路由统一命名为“提示词库”。

## 界面范围

脚本列表、新建和全部四步编辑页面：固定阶段导航、保存确认工具栏、平铺列表、双列提示词编辑，保留原保存和交接逻辑。

有声漫画列表、角色库与逐页编辑；动画列表及七个编辑页签；云端生成；模型管理五个页签；工作站设置六个页签；提示词库：统一中性页签、表单间距，减少嵌套卡片和重复说明。动画参数按桌面双列排列；有声成片输出区固定在右侧。保持真实错误、生成限制和任务操作。

服务 iframe 填满内容区，展示实际目标地址；刷新重建当前 iframe，切换分区保留页面。离线服务显示启动入口及真实错误。ComfyUI 实机加载地址为 http://127.0.0.1:8188，1440×960 下 iframe 内容区为 1248×907。其默认工作流缺少模型的提示属于服务自身状态，未提交生成任务。其余四个 WebUI 离线，未声称实机加载通过。

## 证据与验证

- `npm test`：通过；更新资源测试中的“工作站设置”标题预期。
- `npm run typecheck`、`npm run build`：通过。
- `tests/script-design.test.mjs`：修改前后各 18 个桌面状态，覆盖四步骤及首尾页。
- `tests/script-flow-browser.test.mjs`：临时项目实际保存、四步确认、交接生成漫画配置通过。
- `tests/character-prompts-browser.test.mjs`：临时提示词库真实保存、跨项目复制及独立编辑、旧配置预览取消与应用通过。
- `tests/comic-cast-browser.test.mjs`：新建、保存重载、公共组合快照及旧项目显式迁移通过。
- `tests/routes-design.test.mjs`：修改前 52、修改后 53 个桌面状态，无横向溢出或浏览器错误。
- `tests/runtime-tabs-browser.test.mjs`：启动中、失败、重试、iframe 地址、切换保留及离线卸载通过。
- 根据用户补充“服务已启动但 iframe 空白或页面不对”，扩展到全部五个服务：分别断言对应页面正文、实际 src、内容区尺寸、唯一可见面板、切换后各自保留实例。使用独立测试响应，不将此结果等同于五个服务实机运行。

截图位于 `tests/review-evidence/script-design/{before,after}`、`tests/review-evidence/workspace-polish/{before,after}`、`tests/review-evidence/character-prompts`。实机 ComfyUI 截图为 `tests/review-evidence/workspace-polish/comfyui-live.png`。

仅针对 PC 检查，未运行实际图片、语音或视频生成。

补充实机验证：IndexTTS 初始化完成后，iframe 正确打开 http://127.0.0.1:7860 并渲染 IndexTTS-2 音频生成界面；尺寸 1248×907，浏览器错误 0，未提交语音生成。证据：tests/review-evidence/workspace-polish/indextts-live.png。至此实机验证为 ComfyUI、IndexTTS，其他三个仍仅完成隔离页面切换测试。
