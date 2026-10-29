# 文档索引

`D:\Local_AI\docs\` 下所有文档的入口。按用途分组，标了最后更新时间——越旧越可能已经和代码脱节。

> 想看「代码怎么跑」先读根目录 [README.md](../README.md)；这里放的是设计与流程文档。

---

## 一、工作站 / DSH 插件化

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [工作站DSH插件化.md](工作站DSH插件化.md) | 10-19 | 总体方案：Host/Client 两半、路由、工具、里程碑 |
| [decisions-workstation-plugin.md](decisions-workstation-plugin.md) | 10-21 | 决策记录，每条决策的理由 |
| [decisions-workstation-window.md](decisions-workstation-window.md) | 10-22 | 独立工作站窗口：单例、弹窗、自动切会话、刷新边界 |
| [预览版收敛清单.md](预览版收敛清单.md) | 10-22 | Windows 开源预览版：配置、模型下载、安装、许可与验收 |
| [配置收敛方案.md](配置收敛方案.md) | 10-22 | 单一 config.json、读取顺序、改造清单与迁移切片 |
| [有声插帧动画工作路线.md](有声插帧动画工作路线.md) | 10-21 | 有声动画链路（运镜 → 配音 → 字幕 → 补帧 → BGM） |

### 任务卡（`docs/tasks/`）

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [tasks/README.md](tasks/README.md) | 10-19 | 任务卡怎么读、状态约定 |
| [tasks/M3-dub-panel.md](tasks/M3-dub-panel.md) | 10-18 | 有声漫画面板 |
| [tasks/M3-hub-and-fixes.md](tasks/M3-hub-and-fixes.md) | 10-18 | 工作站首页与修复项 |
| [tasks/M3-live2d-panel.md](tasks/M3-live2d-panel.md) | 10-18 | Live2D 面板（已移除） |
| [tasks/M3-retire-next.md](tasks/M3-retire-next.md) | 10-19 | 退役 Next 壳 |
| [tasks/M4-config-schema.md](tasks/M4-config-schema.md) | 10-19 | 配置 schema |
| [tasks/M4-media-voices.md](tasks/M4-media-voices.md) | 10-19 | 媒体与音色 |
| [tasks/M5-model-and-job-forms.md](tasks/M5-model-and-job-forms.md) | 10-19 | 建模与作业表单 |
| [tasks/M6-models-loras-boundaries.md](tasks/M6-models-loras-boundaries.md) | 10-19 | 模型与 LoRA 边界 |

## 二、内容生产流程

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [角色漫画生成流程.md](角色漫画生成流程.md) | 10-13 | 最长的一篇（90 KB）：分镜 → 出图 → 气泡 → 拼页 |
| [有声漫画构建.md](有声漫画构建.md) | 10-13 | 配音绑定、静帧渲染、成片合成 |
| [漫画脚本.md](漫画脚本.md) | 10-13 | 脚本规格：主题、大纲、剧情、每格提示词 |
| [AI工作站构建.md](AI工作站构建.md) | 10-09 | 环境与工具链的搭建记录 |

## 三、角色能力

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [角色IndexTTS念稿流程.md](角色IndexTTS念稿流程.md) | 09-29 | 参考音 → 念稿 |
| [角色AI翻唱流程.md](角色AI翻唱流程.md) | 09-29 | UVR 分轨 → RVC 换声 → 叠伴奏 |
| [人声旋律转Vocaloid工程计划.md](人声旋律转Vocaloid工程计划.md) | 10-19 | 计划稿，尚未落地 |

## 四、调研 / 选型

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [A-2.5D运镜调研.md](A-2.5D运镜调研.md) | 10-20 | 本地 2.5D 视差运镜：原理、实测、踩坑 |
| [C-云GPU视频方案调研.md](C-云GPU视频方案调研.md) | 10-20 | Wan2.2 I2V 上云：平台对比、步骤、成本 |
| [Viggle调研与本地替代方案.md](Viggle调研与本地替代方案.md) | 10-21 | 动作迁移：Viggle 不能本地部署，API 与 Wan Animate 两条路 |
| [D-云GPU-Viggle方案.md](D-云GPU-Viggle方案.md) | 10-21 | C 方案的 Viggle 版：租 32G 卡跑 Viggle-Animate |
| [E-Wan3接入方案.md](E-Wan3接入方案.md) | 10-22 | Wan3 无开源权重，只能走 API；自建仍用 Wan2.2 |

## 五、提示词与设定

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [comfyui_chibi_endfield_prompt.md](comfyui_chibi_endfield_prompt.md) | 10-11 | Q 版终末地风格提示词 |
| [si_endfield_人设关键词.md](si_endfield_人设关键词.md) | 10-11 | 学马仕人设关键词表 |

---

## 维护约定

- **新增文档**：放进 `docs/`，并在这个索引里加一行（分组 + 日期 + 一句话）。
- **改了行为**：顺手更新对应文档，别让它和代码打架。
- **过期的**：不删，在表格「说明」里标 `（已过期）`，留个来路。
- 日期只写到月日，年份统一 2026。
