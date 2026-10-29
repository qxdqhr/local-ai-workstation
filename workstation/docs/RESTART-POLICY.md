# 重启 DSH 的唯一正确方式

## 结论

要重启 DSH（DeepSeek Harness 桌面版），**只能走工作站插件的接口**：

```
POST http://127.0.0.1:<插件端口>/dsh-local/ws/restart
```

或者点界面里「重启 DSH」那个按钮。

## 绝对不要做的事

不要在会话里手写这样的命令：

```powershell
Get-Process -Name "DeepSeek Harness" | Stop-Process -Force
Start-Process "D:\Local_AI\agent\DSH-Desktop\DeepSeek Harness.exe"
```

**为什么**：这类命令是由 DSH 自己的工具层执行的，进程属于 DSH 的进程树。
`Stop-Process -Force` 把主进程杀掉时，跑这条命令的子进程也被一起带走，
后面的 `Start-Process` 永远执行不到 —— 结果就是「关了不回来」。

2026-10-27 14:26 已经这么翻过一次车，会话记录断在 tool/call 那一行，没有返回值。

## 插件内部是怎么做的

1. `packages/plugin/src/host/index.ts` 的 `POST /restart` 只做一件事：spawn `scripts/launch-restart.ps1`。
2. `launch-restart.ps1` 用 `Win32_Process.Create`（WMI）起一个 **不属于 DSH 进程树** 的 pwsh 进程。
   - 必须用 pwsh 7：Windows PowerShell 5.1 在 WMI 上下文里会「拒绝访问」。
3. `restart-dsh.ps1` 在外部进程里干活：先 `CloseMainWindow`，等 10 秒，还活着才强杀，然后最多重试 3 次启动。

日志：`D:\Local_AI\scripts\restart-dsh.log`

## 如果 DSH 已经死透了

外部拉起的办法（AstrBot 侧已配好可复用）：

```powershell
$act = New-ScheduledTaskAction -Execute "D:\Local_AI\agent\DSH-Desktop\DeepSeek Harness.exe" -WorkingDirectory "D:\Local_AI\agent\DSH-Desktop"
$pr  = New-ScheduledTaskPrincipal -UserId "DESKTOP-NLT1BM9\95166" -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName "DSHStartOnce" -Action $act -Principal $pr -Force
Start-ScheduledTask -TaskName "DSHStartOnce"
```

关键点：`-LogonType Interactive` 才能把窗口落到用户桌面会话（Session 1）；
从系统会话（Session 0）直接 Start-Process 是看不见的。

## 给 Agent 的硬规则

- 想让 DSH 重启，就调 `/restart`，然后什么都不用做。
- 不要写任何包含 `Stop-Process -Name "DeepSeek Harness"` 的脚本。
- 如果插件 /restart 不可用，用上面「外部拉起」的计划任务方式，并且不要在同一个脚本里既杀又起。
