# 文档索引

`D:\Local_AI\docs\` 下所有文档的入口。按用途分组，标了最后更新时间——越旧越可能已经和代码脱节。

> 想看「代码怎么跑」先读根目录 [README.md](../README.md)；这里放的是设计与流程文档。
>
> **2026-11-20 清理**：已被实现取代的调研稿、早期流程与已完成任务卡移到了 [`archive/`](archive/)。
> 它们保留原文（带当时的判断），但**不要再当现行文档读**；现行结论看 `decisions-*.md`。

---

## 一、工作站 / DSH 插件化

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [decisions-workstation-plugin.md](decisions-workstation-plugin.md) | 10-21 | 决策记录，每条决策的理由 |
| [decisions-workstation-window.md](decisions-workstation-window.md) | 10-22 | 独立工作站窗口：单例、弹窗、自动切会话、刷新边界 |
| [有声插帧动画工作路线.md](有声插帧动画工作路线.md) | 10-21 | 有声动画链路（运镜 → 配音 → 字幕 → 补帧 → BGM） |
| [工作站DSH插件化.md](archive/工作站DSH插件化.md) | 10-19 | 📦 总体方案（已归档，现行见 decisions） |
| [预览版收敛清单.md](archive/预览版收敛清单.md) | 10-22 | 📦 开源预览版检查单（已归档） |
| [配置收敛方案.md](archive/配置收敛方案.md) | 10-22 | 📦 单一 config.json 方案（已落地，归档） |

### 任务卡（已归档到 `docs/archive/tasks/`）

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [archive/tasks/README.md](archive/tasks/README.md) | 10-19 | 任务卡怎么读、状态约定 |
| [archive/tasks/M3-dub-panel.md](archive/tasks/M3-dub-panel.md) | 10-18 | 有声漫画面板（已实现） |
| [archive/tasks/M3-hub-and-fixes.md](archive/tasks/M3-hub-and-fixes.md) | 10-18 | 工作站首页与修复项（已实现） |
| [archive/tasks/M3-live2d-panel.md](archive/tasks/M3-live2d-panel.md) | 10-18 | Live2D 面板（已移除） |
| [archive/tasks/M3-retire-next.md](archive/tasks/M3-retire-next.md) | 10-19 | 退役 Next 壳（已实现） |
| [archive/tasks/M4-config-schema.md](archive/tasks/M4-config-schema.md) | 10-19 | 配置 schema（已实现） |
| [archive/tasks/M4-media-voices.md](archive/tasks/M4-media-voices.md) | 10-19 | 媒体与音色（已实现） |
| [archive/tasks/M5-model-and-job-forms.md](archive/tasks/M5-model-and-job-forms.md) | 10-19 | 建模与作业表单（已实现） |
| [archive/tasks/M6-models-loras-boundaries.md](archive/tasks/M6-models-loras-boundaries.md) | 10-19 | 模型与 LoRA 边界（已实现） |

## 二、内容生产流程

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [FMW中国风Remix流程.md](FMW中国风Remix流程.md) | 11-11 | Remix 流程（现行） |
| [LORA自动收集计划.md](LORA自动收集计划.md) | 10-28 | LoRA 自动收集（现行） |
| [WAN-ANIMATE-CLOUD-RUNBOOK.md](WAN-ANIMATE-CLOUD-RUNBOOK.md) | 10-27 | 云 GPU 跑 Wan Animate 的步骤 |
| [角色漫画生成流程.md](archive/角色漫画生成流程.md) | 10-13 | 📦 最长的一篇（90 KB），已被工作站流水线取代 |
| [有声漫画构建.md](archive/有声漫画构建.md) | 10-13 | 📦 配音绑定/静帧渲染（已被「漫画配音」模块取代） |
| [漫画脚本.md](archive/漫画脚本.md) | 10-13 | 📦 脚本规格（现行见 `decisions-comic-workflow.md`） |
| [AI工作站构建.md](archive/AI工作站构建.md) | 10-09 | 📦 环境与工具链搭建记录 |

## 三、角色能力

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [plan-hanami-saki-fan-song.md](plan-hanami-saki-fan-song.md) | 11-06 | 花海咲同人曲计划（现行） |
| [yue2-studio-install.md](yue2-studio-install.md) | 11-05 | YuE2 Studio 安装记录（现行） |
| [角色IndexTTS念稿流程.md](archive/角色IndexTTS念稿流程.md) | 09-29 | 📦 参考音 → 念稿（已被「单次生成 · 念稿」取代） |
| [角色AI翻唱流程.md](archive/角色AI翻唱流程.md) | 09-29 | 📦 UVR 分轨 → RVC 换声 → 叠伴奏 |
| [人声旋律转Vocaloid工程计划.md](archive/人声旋律转Vocaloid工程计划.md) | 10-19 | 📦 计划稿，未落地 |

## 四、调研 / 选型（全部归档，结论已体现在 decisions）

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [archive/A-2.5D运镜调研.md](archive/A-2.5D运镜调研.md) | 10-20 | 📦 本地 2.5D 视差运镜：原理、实测、踩坑 |
| [archive/C-云GPU视频方案调研.md](archive/C-云GPU视频方案调研.md) | 10-20 | 📦 Wan2.2 I2V 上云：平台对比、步骤、成本 |
| [archive/Viggle调研与本地替代方案.md](archive/Viggle调研与本地替代方案.md) | 10-21 | 📦 动作迁移三条路 |
| [archive/D-云GPU-Viggle方案.md](archive/D-云GPU-Viggle方案.md) | 10-21 | 📦 租 32G 卡跑 Viggle-Animate |
| [archive/E-Wan3接入方案.md](archive/E-Wan3接入方案.md) | 10-22 | 📦 Wan3 无开源权重，只能走 API |
| [archive/云端视频计划总览.md](archive/云端视频计划总览.md) | 10-22 | 📦 云端视频路线总览 |
| [archive/3D白模转2D动画方案.md](archive/3D白模转2D动画方案.md) | 10-26 | 📦 白模 → 2D |

## 五、提示词与设定

| 文档 | 更新 | 说明 |
| --- | --- | --- |
| [comfyui_chibi_endfield_prompt.md](comfyui_chibi_endfield_prompt.md) | 10-11 | Q 版终末地风格提示词 |
| [si_endfield_人设关键词.md](si_endfield_人设关键词.md) | 10-11 | 学马仕人设关键词表 |
| [decisions-promptlib.md](decisions-promptlib.md) | 10-30 | 提示词库决策（角色真源） |

## 六、其它归档

- [archive/生图三模式方案.md](archive/生图三模式方案.md)、[archive/astrbot-platform-plan.md](archive/astrbot-platform-plan.md)、
  [archive/LORA管理UI优化任务.md](archive/LORA管理UI优化任务.md)、[archive/PROMPTLIB-IMPL.md](archive/PROMPTLIB-IMPL.md)
- 工作站侧的历史评审/计划在 `workstation/docs/archive/`（PROJECT_FLOW、CODEX-REVIEW、UI-PLAN、COMIC-*-REVIEW、NEXTJS-MIGRATION-* 等）

---

## 维护约定

- **新增文档**：放进 `docs/`，并在这个索引里加一行（分组 + 日期 + 一句话）。
- **改了行为**：顺手更新对应文档，别让它和代码打架。
- **过期的**：移到 `docs/archive/`（保留原文，链接标 📦），在索引里注明「已被什么取代」。
- 日期只写到月日，年份统一 2026。
