# 词格工具接入（lyric-grid-tool）

- 日期：2026-11-20
- 上游：https://github.com/qxdqhr/lyric-grid-tool（TypeScript / Next 14.2.5 App Router / better-sqlite3 / tone + smplr）
- 本地落地：`D:\Local_AI\tools\lyric-grid`，数据目录 `D:\Local_AI\data\lyric-grid`

## 结论

| 项 | 决定 | 理由 |
| --- | --- | --- |
| 接入形态 | **独立子进程 + 服务型 tab（与 ComfyUI 同一套）** | 工作站是 Next 16 / React 19，工具是 Next 14 / React 18，还带原生 `better-sqlite3`；并进 monorepo 等于把两套构建链焊在一起，构建时间和版本冲突都不划算 |
| 代码来源 | **把仓库下载到本地 `tools/lyric-grid`，由工作站子进程拉起** | 用户明确要求；也避免每次启动依赖外网 |
| 访问路径 | **iframe 直接指向 `http://127.0.0.1:3100`**（与 ComfyUI 同款）；不做 `/lyric` 子路径反代 | 原计划走同源反代，实测 Next 的 `basePath` 只改静态资源、不改应用里的 `fetch('/api/...')`，子路径反而会 404。工具本身无登录态，跨端口没有 cookie 问题，直连最稳 |
| 端口 | 3100 | 不与现有服务冲突（8188 / 7860 / 7861 / 7865 / 9873 / 9874） |
| 数据 | 工具自己的 SQLite，落在 `D:\Local_AI\data\lyric-grid\lyric-grid.db` | 跟工作站其它数据同级，方便统一备份；不塞进工具源码目录，避免升级时被覆盖 |
| 与工作站模块联动 | **第一版不做** | 「最小接入」优先；音频导入先用手选本地文件，导出先落到可下载目录。双向自动回写（dub / animate 目录）留到第二轮 |
| 对上游代码的改动 | 改 2 处：`lib/db/index.ts` 支持 `LYRIC_GRID_DATA`；`package.json` 把 `better-sqlite3` 提到 `^12.4.1` | v11.10 在 Node 24 上没有预编译包，node-gyp 编译失败；v12 有现成预编译 |

## 待定

- 联动深度：以后要不要「从工作站项目里挑音频 / 导出的 LRC 自动回写 dub、animate 目录」
- 主题一致性：工具的视觉是自成一套，是否要按 `DESIGN.md` 改成工作站风格
- 升级策略：上游更新后如何对账（保留 `tools/lyric-grid` 的 git 记录 or 手工 diff）

## 落地记录（2026-11-20）

- 代码：`D:\Local_AI\tools\lyric-grid`（从 GitHub main 分支 zip 解压，`npm install` + `npm run build` 通过）
- 迁移：`npm run migrate` 已跑，DB 落在 `D:\Local_AI\data\lyric-grid\lyric-grid.db`
- 服务：SERVICES 增加 `lyricgrid`（3100，无 GPU），启动分支用 `node node_modules/next/dist/bin/next start -p 3100 -H 127.0.0.1`，`LYRIC_GRID_DATA` 指向数据目录，日志 `workstation/data/logs/lyricgrid.log`
- 侧栏出现「词格工具」tab，iframe 实测渲染正常（标题「词格协同工具」）
- 实测 stop → 3100 断开；start → 350ms ready

### 两个坑（2026-11-20 当天踩到并修掉）

1. **纯 CPU 服务被显卡拦**：`startService` 一律先申请 GPU 租约，漫画任务在跑时提示「GPU 正由 comic 占用」。
   修法：`gpu: false` 的服务跳过租约与显存占用检查（`cpuOnly(id)`）。
2. **子进程「Ready 之后立刻退出」**：用 `spawnService`（stdio 指向日志 fd、非 detached）拉起时，端口一闪就没，
   日志里只剩一串 Ready。同样的命令手工 `Start-Process` 或 detached spawn 则稳定。
   修法：词格工具单独走 **`detached: true` + `unref()`**，停止仍按端口 PID 杀。
   证据：修前 API start 返回 200 但 `curl 3100` 持续 000；修后 16 秒以上稳定 200，Playwright 里 iframe 正常渲染。
