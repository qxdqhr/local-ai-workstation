# 任务交接与验收

实现工作交给 Cursor，本会话负责**写任务**与**验收**。

## 流程

1. **写任务**：在 `docs/tasks/` 下新开一份 `<里程碑>-<主题>.md`，必须包含
   目标、现状、逐条改动、已知的坑、验收命令、交付格式、禁止事项。
2. **实现**：Cursor 按任务文件改代码，跑验收命令，把输出贴回来。
3. **验收**：本会话只看三样东西——
   - 验收命令的输出；
   - `git status --short`（改动范围是否符合任务书）；
   - 是否踩了任务书里点名的坑。
   然后**独立复跑**这些命令，不以对方贴的输出为准。
4. **回填**：验收通过后更新 `docs/工作站DSH插件化.md` 的 §0.1 与 §4 勾选，写一节实测记录，
   再提交（代码 + 文档分开提交）。

## 验收红线

| 现象 | 判定 |
|---|---|
| `tsc` 不是 **0 错误** | 不通过（历史遗留的 `DubRow.tone` 已在 `8926556` 清掉，现在没有例外） |
| `smoke` 有 `FAIL` | 不通过 |
| `dist/` 被手工编辑 | 不通过——必须由 `build.mjs` 产出 |
| 改了 `packages/core/**` 或 `packages/plugin/src/host/**` | 不通过（除非任务书明确要求） |
| 把 `@/lib/...`、`next/link` 重新引进 `packages/ui` | 不通过 |
| 页面报「not found」但代码评审没问题 | 先查**宿主是否比产物旧**：`dist/host.js` 的 mtime 与宿主进程启动时间 |
| `@ws/core` / `@ws/ui` 被加成 esbuild external | 不通过——宿主运行时没有这两个包，会缺模块 |
| 改了 profile 里的配置/patch 却没走 remove → install | 不通过——链接安装不会原地覆盖 |

## 宿主与产物的时序

插件的 host 半是 ESM，进程内换不掉。**host 有改动就必须重启 DSH**；
纯客户端改动走 HMR，不需要重启。

排查「页面功能没生效」时，第一步永远是比较这两个时间：

```powershell
(Get-Item D:\Local_AI\workstation\packages\plugin\dist\host.js).LastWriteTime
(Get-Process -Id <宿主 pid>).StartTime
```

`dist` 更晚 → 就是没重启，不是代码问题。

## 已交付的任务

| 任务 | 状态 |
|---|---|
| `M3-dub-panel.md`（有声漫画面板，客户端） | ✅ `c7278a3`，实时接口已验证 |
| `M3-live2d-panel.md`（Live2D 面板，host + 客户端） | ✅ `9b2bccf`，实时接口已验证 |
| `M3-hub-and-fixes.md`（概览页签 + 三处缺陷） | ✅ `ab1be11` |
| `M3-retire-next.md`（退役 Next 外壳） | ✅ `97d4984`，npm test 15 组全绿 |
| `M4-media-voices.md`（作业产物 / 角色列表 + 面板预览） | ✅ `ba9787d`，`/voices` 实时 200 |
| `M4-config-schema.md`（根目录可配） | ✅ `ba9787d`，`/ping` 的 root 可核对 |
| `M5-model-and-job-forms.md`（恢复建模 + 修类型错 + 面板提交作业） | ✅ `8926556`，tsc 0 错误 |
| `M6-models-loras-boundaries.md`（模型清单多版本 + LoRA 管理 + 边界规则） | 待实现（四个阶段） |
| `M7-cursor-bridge.md`（Cursor 桥：流式 / 会话 / 面板 / 权限） | 基座已就绪（`cursor_run` 冒烟 15/15），扩展待实现 |

## 项目现状（2026-10-19）

M0–M4 全部闭合。插件在 `@local/local-ai-workstation`，包含：

- Host：`/dsh-local/ws` 下的服务、作业、漫画、脚本、有声、Live2D、产物、角色八组路由；
  Agent 工具 `ws_service` / `ws_job` / `ws_comic` / `ws_script` / `ws_dub` / `ws_live2d`。
- Client：侧栏一个图标，面板六个页签（概览 / 漫画 / 脚本 / 有声 / Live2D / 服务）。
- 引擎：`@ws/core`，CLI `npm run comic` 与插件共用；Next 外壳已删除。
