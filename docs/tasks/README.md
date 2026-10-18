# 任务交接与验收

从 2026-10-18 起，实现工作交给 Cursor，本会话只负责**写任务**与**验收**。

## 流程

1. **写任务**：在 `docs/tasks/` 下新开一份 `<里程碑>-<主题>.md`，必须包含
   目标、现状、逐条改动、已知的坑、验收命令、交付格式、禁止事项。
2. **实现**：Cursor 按任务文件改代码，跑验收命令，把输出贴回来。
3. **验收**：本会话只看三样东西——
   - 四条命令的输出（build / smoke / tsc / next build）；
   - `git status --short`（改动的范围是否符合任务书）；
   - 是否踩了任务书里点名的坑。
   然后**独立复跑**这四条命令，不以对方贴的输出为准。
4. **回填**：验收通过后更新 `docs/工作站DSH插件化.md` 的 §0.1 与 §4 勾选，写一节实测记录，
   再提交（代码 + 文档分开提交）。

## 验收红线

| 现象 | 判定 |
|---|---|
| `tsc` 多出任何一条错误 | 不通过（`tests/dub-script.test.ts` 的 `DubRow.tone` 是已知既有错误，可忽略） |
| `smoke` 有 `FAIL` | 不通过 |
| `dist/` 被手工编辑 | 不通过——必须由 `build.mjs` 产出 |
| 改了 `packages/core/**` 或 `packages/plugin/src/host/**` | 不通过（除非任务书明确要求） |
| 把 `@/lib/...`、`next/link` 重新引进 `packages/ui` | 不通过 |
| 页面报「not found」但代码评审没问题 | 先查**宿主是否比产物旧**：`dist/host.js` 的 mtime 与宿主进程启动时间 |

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
| `M3-dub-panel.md`（有声漫画面板，客户端） | ✅ 已验收（`c7278a3`），实时接口已验证 |
| `M3-live2d-panel.md`（Live2D 面板，host + 客户端） | ✅ 已验收（`9b2bccf`），实时接口已验证 |
| `M3-hub-and-fixes.md`（概览页签 + 三处缺陷） | ✅ 已验收（`ab1be11`） |
| `M3-retire-next.md`（退役 Next 外壳） | ✅ 已验收（`97d4984`），npm test 全绿 |
| `M4-media-voices.md`（作业产物 / 角色列表路由 + 面板预览） | 待实现（**先做这份**） |
| `M4-config-schema.md`（根目录做成 Config 可配） | 待实现（排在 media/voices 之后） |
