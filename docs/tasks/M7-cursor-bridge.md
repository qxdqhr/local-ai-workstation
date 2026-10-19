# 任务：Cursor 桥插件——从基座到可用面板

> 基座已经在了：`workstation/packages/cursor-bridge`（工具 `cursor_run`，冒烟 15/15 通过）。
> 这一份是**扩展说明 + 交付要求**，按 1 → 4 做，每步都能独立验收。

## 0. 现状（不要重写）

```
workstation/packages/cursor-bridge/
  package.json        # dsh.bundle.patch，无依赖
  cordis.patch.yml    # 插入一行插件
  lib/index.js        # apply / cursorTool / probe / runAgent / checkWorkspace
  test/smoke.mjs      # 15 条断言
  README.md           # 安装、用法、配置、限制
```

工具契约（照抄，别改语义）：

| action | 返回 |
|---|---|
| `status` | `{ installed, binary, version, auth }`，没装时带 `hint` |
| `models` | `{ ok, models }` |
| `run` | `{ ok, exitCode, durationMs, output, stderr, result? }` |

安全基线（**必须保持**）：

- workspace 必须在 `allowRoots` 内，越界返回 `code: 'workspace_rejected'`；
- 默认不加 `--force`，只有 `force === true` 才加；
- 超时用 `taskkill /T /F` 杀整棵树；
- 参数校验**先于**环境检查（否则「没装 CLI」会掩盖「prompt 写漏了」）。

本机当前状态：**Cursor CLI 尚未安装**（`agent` 与 `cursor-agent` 都不在 PATH）。
所以验收的前两条不依赖安装，第 3、4 条需要先装 CLI 并 `agent login`。

## 1. 流式输出（把等待变成进度）

目标：长任务时能看到 Cursor 正在干什么，而不是干等 10 分钟。

- `runAgent` 增加 `stream: true` 分支：命令改成
  `agent -p <prompt> --output-format stream-json --stream-partial-output ...`；
- 逐行解析 stdout（每行一个 JSON），把 `text delta` 与 `tool call` 两类事件挑出来；
- 通过 `ctx.webServer.register` 暴露 `GET /dsh-local/cursor/stream?id=<jobId>`（SSE），
  心跳 15s，客户端断开时清理；
- 作业记录写到 `workstation/data/cursor/<jobId>.json`（状态、开始时间、结束时间、退出码、末 50 条事件）；
- 工具侧新增 `cursor_run action=job id=<jobId>` 查状态，`action=cancel id=<jobId>` 杀树。

**验收**：不装 CLI 时，`cancel` 与 `job` 对不存在 id 返回结构化错误；装了之后，跑一个
`prompt="列出本目录的文件"` 的 `plan` 任务，SSE 能收到 ≥2 条事件且最终状态为 `done`。

## 2. 会话续跑

- `run` 记录 `chatId`（`--output-format json` 的返回里带，或 `agent ls` 取最新）；
- 新增 `action=continue chatId=<id> prompt=...`，映射到 `--resume <id>`；
- 作业记录里保存 chatId，面板上能「继续上一轮」。

**验收**：连续两轮 `continue`，第二轮能引用第一轮改过的文件（用一个临时目录验证，别在仓库里改）。

## 3. 面板页签

在 workstation 插件的面板里加第七个页签「Cursor」：

- 输入框（prompt）、workspace 选择（从 `/dsh-local/cursor/workspaces` 拉允许根下的目录，
  最多两层）、mode 单选、model 下拉（来自 `cursor_run models`）、force 开关（**默认关**，
  打开时要显示「将允许 Cursor 改文件」）；
- 提交后按钮变「运行中」，下方滚动显示 SSE 事件；
- 完成显示退出码、耗时、结果摘要；失败显示 `stderr` 尾部。

**验收**：不装 CLI 时页签显示安装指引（不要白屏）；装了之后能在面板里跑完一次
`mode=plan prompt="总结 README 的三条限制"`，并把输出留在页面上。

## 4. 权限与边界

- `force` 需要在 UI 上二次确认（用 `@ws/ui` 的确认弹层，或直接复用现有 primitive）；
- 一次只允许一个 `force` 任务在跑（其余排队或直接拒绝），避免两个 Cursor 改同一棵树；
- `allowRoots` 默认值保持 `[cwd, D:\Local_AI]`，**不要**默认放开整盘；
- 所有涉及路径的返回值用绝对路径，方便 Agent 直接拿去读文件。

## 5. 验收命令

```powershell
cd D:\Local_AI\workstation\packages\cursor-bridge
node test/smoke.mjs                    # 基座：15/15

cd D:\Local_AI\workstation
npx tsc --noEmit --incremental false   # 0 错误
node packages/plugin/scripts/build.mjs # 面板改动后
node packages/plugin/scripts/smoke.mjs
npm test
```

装了 CLI 之后再手工验三条：

```powershell
# 1) 探测
cursor_run action=status
# 2) 只读任务
cursor_run action=run mode=plan prompt="用三句话说明这个仓库的目录结构" workspace=D:\Local_AI\workstation
# 3) 流式事件（扩展 1 做完后）
cursor_run action=job id=<上一步返回的 id>
```

## 6. 交付格式

1. `git status --short`；
2. 上面五条命令的输出；
3. 装了 CLI 的三条手工验证结果（没装就写「未安装，未验证」，不要编）；
4. 偏离与未完成项。

## 7. 不要做的事

- 不要改基座的三条安全基线（workspace 白名单、默认只读、树杀超时）；
- 不要把 `agent` 的调用改成 `shell: true`（引号会被 cmd 吃掉，prompt 里有空格就废）；
- 不要在 `cursor-bridge` 里 import `@ws/core` 或 `@ws/ui`（它应该是零依赖的独立插件）；
- 不要提交 `workstation/data/cursor/**` 的作业记录（写进 `.gitignore`）；
- 不要执行 `git commit`。
