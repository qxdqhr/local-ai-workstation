# dsh-cursor-bridge

把**本机 Cursor CLI**（`agent`）包装成一个 DSH 工具。基础版本，只做进程桥。

## 它做什么 / 不做什么

| 做 | 不做 |
|---|---|
| 检查 CLI 是否安装、是否登录 | 不解析 Cursor 内部协议 |
| 用 `agent -p` 跑一次 print 模式任务 | 不做流式输出（一次等结果） |
| 把 workspace 限制在允许的根内 | 不做会话续跑（`--resume`） |
| 默认只读，显式 `force` 才允许改文件 | 不做 ACP / MCP 集成 |
| 超时后整棵进程树杀掉 | 不做面板 UI |

## 前置

1. 安装 Cursor CLI（**Windows PowerShell**）：

```powershell
irm 'https://cursor.com/install?win32=true' | iex
agent --version
agent login
```

2. 确认 `agent status` 显示已登录。

> 基座只支持原生 `.exe`。若你的安装只有 `.cmd` 脚本，`status` 会明确告诉你。

## 安装到 DSH

```powershell
# 1) 让 profile 依赖这个目录
cd C:\Users\<你>\.dsh\profiles\desktop
npm install link:D:/Local_AI/workstation/packages/cursor-bridge

# 2) 把它加进 package.json 的 dsh.profile.bundles
#    "@local/dsh-cursor-bridge"

# 3) 重启 DSH
```

或者用管理命令（改完都要重启）：

```
plugin_manager install_bundle  target: file:D:\Local_AI\workstation\packages\cursor-bridge
```

## 用法

```
cursor_run action=status
cursor_run action=models
cursor_run action=run prompt="把 README 的错别字改掉" workspace=D:\Local_AI\workstation mode=agent force=true timeoutSec=600
```

- `mode=plan` / `mode=ask`：只读，适合先让 Cursor 分析。
- `force=true`：加 `--force --trust`，允许改文件与执行命令。
- 返回值里带 `ok`、`exitCode`、`durationMs`、`output`（截断到 20000 字符）、`stderr`；
  `--output-format json` 能解析时额外给 `result`。

## 配置

写在 `cordis.patch.yml` 的 `config:` 段（改完 remove_bundle → install_bundle → 重启）：

| 字段 | 默认 | 说明 |
|---|---|---|
| `agentPath` | 自动探测 | 显式指定 `agent.exe` |
| `defaultWorkspace` | 进程 cwd | 未传 workspace 时用它 |
| `allowRoots` | `[cwd, D:\Local_AI]` | workspace 必须落在这里面 |
| `timeoutSec` | 600 | 默认超时，可被单次调用覆盖（30–3600） |

环境变量 `CURSOR_BRIDGE_AGENT` 可以覆盖 `agentPath`；`CURSOR_API_KEY` 由 Cursor CLI 自己读。

## 已知限制

- **只支持 `.exe`**：`.cmd` 在 Windows 上没法可靠按 argv 传参（引号会被 cmd 吃掉），基座直接拒绝。
- **非流式**：一次调用等到结束；长任务请给 `timeoutSec`，或等扩展版做 stream-json。
- **无会话续跑**：每次都是新会话。
- **输出形状随版本变**：`--output-format json` 的结构由 Cursor 决定，不要依赖具体字段。
- **一次一个**：没有并发队列、没有取消接口（只能等超时或杀进程）。

## 排查

| 现象 | 处理 |
|---|---|
| `code=not_installed` | 按返回的 `hint` 安装；或用配置里的 `agentPath` 指到 `.exe` |
| `code=workspace_rejected` | workspace 不在允许根内；改 `allowRoots` 或换目录 |
| `ok=false` 且 `stderr` 有 401 | `agent login` 重新登录 |
| 超时 | 提高 `timeoutSec`；超时会 `taskkill /T` 整棵树 |
