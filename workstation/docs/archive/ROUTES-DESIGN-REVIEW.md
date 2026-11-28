# 概览折叠与全路由界面检查

日期：2026-11-15。按用户要求继续应用已安装的 de-slop；设计约定已同步至根目录 `DESIGN.md`。

后续用户约定：以 PC 使用为主，不再额外做移动端适配。概览五个父节点改为始终单列，已在 1440px 和 1920px 桌面宽度验证纵向位置及键盘折叠；下方移动端记录属于本次约定前已完成的历史检查，后续设计审查默认仅检查桌面。

## 改动

- 删除概览「开始制作」「配音与资源」两组重复导航，保留工作站顶部主导航。
- 有声漫画、念稿、翻唱、单次生成、有声插帧动画改为五个独立的可折叠父节点，默认收起。展开后显示技术路线、项目入口和原有服务操作，支持鼠标和键盘。
- 单次生成展开后分别显示 ComfyUI 文生图与 IndexTTS 念稿两条路线，以及任务和产物入口，不把两个可选引擎表现成必须串行执行。
- 清除顶层路由容器强制添加的遗留样式。由各页面决定是否使用 legacy 样式，避免旧 CSS 覆盖已经使用 Tailwind 的控件。
- 漫画、脚本、有声、动画列表去掉逐项卡片外框，使用留白、分割线和已有状态区分；保留项目统计、进度、创建与导航。
- 模型管理去掉嵌套卡片边框，保留默认模型标识和状态底色；文件名增加横向间距，标题及控制区允许窄屏折行。
- 统一主页面和四类编辑器的标题、左右留白、字号层级；压缩云端、提示词、设置及单次作业的重复说明，保留必要的用途、限制及恢复提示。
- 去掉脚本编辑器重复的页签分割线、有声编辑器重复的页码标题、提示词列表行多余圆角。

核心引擎、接口、数据格式、生成参数和现有提交行为未改动。外部 ComfyUI、TTS 等第三方服务自身的网页不属于本仓库界面，没有改写它们。

## 验证

| 检查 | 结果 |
| --- | --- |
| 生产构建与类型检查 | 通过 |
| `npm test` | 完整回归通过，日志 `tests/review-evidence/routes-design/regression.log` |
| 概览浏览器测试 | 五个父节点默认关闭，鼠标/Enter 展开收起，子节点可见；重复导航不存在 |
| `npm run test:routes-design` | 150 个桌面/手机页面状态通过，控制台错误 0、页面横向溢出 0、字号不低于 12px 且各状态不超过四种 |
| `npm run test:web` | 10 个主路由、9 个读取接口、刷新恢复、亮暗主题通过，控制台错误 0 |
| `npm run test:de-slop` | 概览/设置桌面与手机截图、导航、字号与溢出检查通过 |

全路由检查覆盖 10 个主路由、漫画/脚本/配音/动画四类编辑器，以及其中可读取的子页签、设置项和配音页码。测试只点击导航、页签和折叠，不执行保存、生成、下载模型或删除操作。真实 GPU 生成未重新执行。

## 截图

| 页面 | 调整前 | 调整后 |
| --- | --- | --- |
| 桌面概览 | [截图](../tests/review-evidence/routes-design/before/overview-1440.png) | [收起](../tests/review-evidence/routes-design/after/overview-1440.png) / [展开](../tests/review-evidence/routes-design/after/overview-expanded-1440.png) |
| 手机概览 | [截图](../tests/review-evidence/routes-design/before/overview-390.png) | [截图](../tests/review-evidence/routes-design/after/overview-390.png) |
| 模型管理 | [截图](../tests/review-evidence/routes-design/before/models-tab-0-0-1440.png) | [截图](../tests/review-evidence/routes-design/after/models-tab-0-0-1440.png) |
| 提示词 | [截图](../tests/review-evidence/routes-design/before/prompts-1440.png) | [截图](../tests/review-evidence/routes-design/after/prompts-1440.png) |
| 云端生成 | [截图](../tests/review-evidence/routes-design/before/cloud-1440.png) | [截图](../tests/review-evidence/routes-design/after/cloud-1440.png) |

详细页面覆盖和字号检查见 `tests/review-evidence/routes-design/after/report.json`。优化前主检查记录 134 个状态，动画编辑器另补 16 个已加载状态；优化后一次完整检查 150 个状态。最后的文件名间距修正另对模型路由复核。
