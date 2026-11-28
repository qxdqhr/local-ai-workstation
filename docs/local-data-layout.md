# 源码与本地数据

Windows 上可将源码检出到任意目录。启动前在 PowerShell 指定已有的数据根目录。

```powershell
$env:LOCAL_AI_HOME = 'D:\Local_AI'
Set-Location D:\Local_AI_Code
.\start_desktop.cmd
```

同一会话也可执行 `.\start_workstation.cmd` 启动网页端。旧的源码与数据共用一个根目录的方式仍然可用。

`LOCAL_AI_HOME` 下保留 `config.json`、`projects/`、`models/`、`tools/`、`media/`、`out/` 和 `workstation/data/`。旧版 LoRA 配置和提示词库仍从数据根下的 `scripts/comic/` 读取。漫画渲染器和服务启动脚本从源码目录加载。需要指定另一份本机配置时可设置 `LOCAL_AI_CONFIG`。

提交前用 `git diff --cached --name-only` 检查暂存文件。旧仓库已经跟踪的项目文件不会随忽略规则自动解除跟踪。日常提交使用独立源码工作区。
