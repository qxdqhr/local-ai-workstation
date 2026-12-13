# 自动角色出格

在漫画构建的「排版」里为单角色分格勾选「角色出格」，然后用原来的生成或重出按钮。工作站生成无人物背景和独立角色图，两层齐备后保存。重新拼页时，程序只内收背景的一条边，角色坐标、原格在页面上的占位和相邻分格保持原状。取消勾选后重新拼页，即可恢复普通分格。

优先使用原生透明角色。普通出图模型可用本机已有的 `models/triposg/RMBG-1.4` 提取透明度，保留角色的原始 RGB，另一种回退方式是对纯色底抠色。若仍无法提取，可以把 ComfyUI 官方千问 2.1 去背景工作流导出为 API JSON，在唯一的 `LoadImage` 节点将 `image` 设为 `__BREAKOUT_INPUT__`，保留一个保存真实 Alpha PNG 的 `SaveImage` 输出，再在工作站启动环境设置 `LOCAL_AI_QWEN_BREAKOUT_WORKFLOW` 为该文件的本地绝对路径。只有前面的方式失败才会运行这个工作流。需要先在本机安装对应的 ComfyUI 节点和模型。

如果角色贴边处已经被生成模型截断，或者各边均无法安全内收，拼页会保留普通分格，并在拼页日志中显示原因。两层文件位于本地项目目录，能独立于源码仓库保存。

[ComfyUI 官方千问 2.1 去背景工作流](https://github.com/Comfy-Org/docs/blob/main/tutorials/image/qwen/qwen-image-2-1.mdx#image_qwen_image_2_1_background_removal)
