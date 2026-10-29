# LoRA 组合与漫画生成分组

模型管理 → LoRA 组合管理公共配方；漫画 → LoRA 选择组合、检索资产、调整 Model/CLIP 强度、顺序、启用状态和触发词。另存组合不改变其他项目。

漫画 → 生成分组 → 按 LoRA 组合建组。以当前已保存的组为来源，复制剧情、对白、布局、画面描述和种子，替换 LoRA 快照。保留旧 styles 建组接口以兼容 CLI；界面不再按风格词建组。旧组和产物不迁移、不自动生成。

组合保存在 scripts/comic/lora-presets.json。组合 id、revision 记录在 comic.json 的 loraPreset；具体参数、触发词和启用状态保存在 loras。公共组合更新不影响旧快照；界面显示来源更新，用户预览变化并应用。组合更新使用 revision 和文件锁防止跨窗口覆盖。

LoRA 资产清单 usedBy 包含组合引用，组合页列出项目与 run 引用。兼容检查沿用现有 baseModels 约定；* 仍表示通用，不意味着经过实际出图验证。

首次使用需要重启 DSH 加载 Host 接口。验证命令：npm run test:lora-presets、npm run check:boundaries、npm run smoke、npm run build:plugin。
