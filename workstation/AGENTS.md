# AGENTS.md — 工作站（workstation/）开发约定

> 这份文件只写**会踩坑的判断性规则**。能被工具拦住的（类型、测试、分层检查）不写在这。

## 交差前必须跑的四条

```powershell
cd D:\Local_AI\workstation
npm run typecheck          # tsc --noEmit
npm run check:boundaries   # dependency-cruiser
npm test                   # 单元+集成+3 个浏览器测试
npm run build              # Next 构建
```

改了界面再加一条：`node tests/acceptance-20261120-browser.mjs`（真浏览器点主流程，**控制台报错即失败**）。

| 规则 | 由什么拦住 |
| --- | --- |
| 后台刷新必须保留已加载的较早作业、预览和分页位置 | `node tests/recent-jobs-pagination-browser.mjs` |

## 测试夹具（esbuild stub）的两个坑

1. **stub 是按「相对路径」匹配的，会误伤同名的深层模块。**
   `queue.test.mjs` 里的 `./store` 曾经连带把 `packages/core/src/prompts/import-comic.ts` 的 `./store.ts` 也 stub 掉，
   导致「No matching export in fixture:store」。给 onResolve 加 importer 限定。
2. **被 stub 的模块新增导出时，夹具要跟着补。**
   2026-11-20 把 spawn 样板收进 `proc.runCommand()` 后，三个夹具立刻打包失败。
   夹具里补一句 `export async function runCommand(){throw new Error('不该在夹具里调用')}` 即可。

## 服务注册只有一个地方

加服务/改端口只改 `packages/core/src/types.ts` 的 `SERVICE_DEFAULTS`：
`ServiceId`、`SERVICES`、设置页默认端口全部由它推导。
**不要**再去 `services.ts` / `settings.ts` / UI 标签表里各写一份（2026-11-20 审计 AUDIT-002）。

`lifecycle` 字段说明进程怎么活：
- `child`：跟着工作站走（ComfyUI / GPT-SoVITS）
- `detached`：必须脱离父进程，否则「Ready 之后立刻退出」（词格工具）

判据：**如果 `npm start` 手动跑能常驻、而工作站拉起就一闪，先怀疑这个字段选错了。**

## 日志与数据

- 用 `core/src/log.ts` 的 `createLogger('模块名')`，不要再裸 `console.log`（级别用 `WS_LOG_LEVEL` 控）。
- 降级要留痕：`catch` 里回退默认值时写 `log.warn(...)`，否则「功能没生效」永远查不出来（AUDIT-010）。
- 清理统一走 `runMaintenance()`（`npm run prune`，或 `POST /api/maintenance/prune`）：
  **只清备份/日志/孤儿作业目录/旧导出，绝不碰 `panels/`、`pages/`、`dub/`、`animate/`。**
- 计划文件的写入口只有一个 `writePlansAtomic()`：内容没变不写、备份每天一份（当天已有则跳过）。

## 请求准入

`packages/server/src/request-gate.ts` 是唯一的准入门槛：只允许环回地址 + 同源（或旧客户端无 `Sec-Fetch-Site`）。
新增「有副作用」的接口时：
- 用 POST/PUT/DELETE，不要用 GET 去写盘（导出这类 GET 必须像 `comicExportGet` 一样，跨站时禁止顺手拼页）
- 不要绕过 `requestGate`

## 端口与进程

- 工作站本体 3000；ComfyUI 8188；GPT-SoVITS 9874；词格工具 3100。
- 通过 `POST /api/services/<id>/stop` 停止本工作站拉起的服务。外部进程交给原启动入口处理。自动清理只使用当前宿主保留的子进程记录，磁盘上的旧 PID 或端口监听者不代表所有权。

## 提交

- 中文 commit message，第一行 ≤ 70 字，正文说「为什么」而不是「改了哪些文件」。
- 别把 `data/`、`tools/`、`tests/review-evidence/`、`guindb*.db` 提进库（`.gitignore` 已覆盖）。
