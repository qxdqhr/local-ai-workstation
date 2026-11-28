# 工作站独立窗口 · 决策记录

> 历史方案：独立 Web 入口已替代默认 DSH 窗口流程，见 [迁移计划](../workstation/docs/NEXTJS-MIGRATION-PLAN.md)。

> 日期：2026-10-22
> 触发：改工作站代码时，需要在 DSH 会话和工作站页面之间来回切。

## 已确定

| # | 结论 | 理由 |
|---|---|---|
| W-01 | 由宿主拉起**浏览器 app 窗口**（`chrome/edge --app`），不是 Electron 新窗口 | 绕过 DSH/浏览器对 `window.open` 的拦截；仍是独立窗口，共享同一套 loopback API |
| W-02 | 一个全局单例；再点“弹出”只聚焦已有窗口 | 符合“只拉出去一个”的直觉，避免多个窗口抢状态 |
| W-03 | 弹窗只放工作站 + 一条细顶栏，不放 DSH 壳 | 才像独立工具；细顶栏负责刷新/返回 |
| W-04 | 触发放在工作站顶栏右侧“弹出”按钮 | 离工作站最近；不需要记快捷键 |
| W-05 | 双屏优先；普通窗口，不默认置顶 | 置顶在单屏容易烦人；尺寸/位置记忆即可 |
| W-06 | 弹出成功后，DSH 主窗口自动切回会话 | 直接解决“来回切”的痛点 |
| W-07 | 关闭弹窗只关视图，不停服务/作业 | 窗口是视图，不是服务生命周期 |
| W-08 | “返回 DSH”只聚焦原窗口；原窗口没了就隐藏 | 不保存 DSH 的随机端口，避免过期地址 |
| W-09 | 开发时用**构建后自动刷新**，不追求 React 真 HMR | 独立窗口没有 DSH ModuleLoader；先保证改完能看到新界面 |
| W-10 | 独立窗口内容通过 `/dsh-local/ws/window` 提供 | 同一 origin、同一 API；不复制 DSH 壳 |
| W-11 | 弹窗被拦截时给“在新标签打开 / 复制地址”兜底 | 不要求用户改浏览器设置；Electron 拒绝新窗口时也能手动打开 |
| W-12 | `POST /window/open` 由宿主启动 Chrome/Edge app 模式；没有浏览器则用默认浏览器 | 浏览器弹窗拦截对宿主不可见；app 模式没有地址栏，最像独立工作站 |
| W-13 | 独立窗口每 2 秒发一次心跳；6 秒内有心跳则只提示“已在运行” | 近似单例；宿主无法可靠聚焦另一个进程的浏览器窗口 |
| W-14 | 从 DSH 的 `.ws-scope` 读 `--dsw-alias-*` 实际颜色，注入独立窗口 | 复用 DSH 主题，而不是维护第二套配色；关键 token 缺一个就整份回退，避免半黑半白 |
| W-15 | 弹出成功后 DSH 工作站内容盖蒙层 | 提醒用户去独立窗口操作，避免两边同时改同一份状态 |

## 共享边界（不是两套 UI）

- **页面/组件只有一套**：独立窗口的入口 `window.tsx` 只渲染同一个 `WorkstationRoot`；概览、漫画、脚本、有声、Live2D、模型、作业、设置都来自 `@ws/ui`。
- **主题只有一套**：`styles.css` 的 token 与组件类共用；独立窗口只是把 DSH 的 `--dsw-alias-*` 实际颜色注入进来，缺 token 才用兜底。
- **构建有两个产物**：`client.js` 给 DSH ModuleLoader，`window.js` 给独立浏览器；这是入口/运行环境的区别，不是组件复制。
- 只有“窗口壳”是独立的：细顶栏、单例/心跳、`/window` 路由。改页面不需要动这些。

## 实现落点

- `packages/plugin/src/client/window.tsx`：独立窗口入口；自带 React、样式、细顶栏。
- `packages/plugin/src/client/workstation-root.tsx`：顶栏“弹出”按钮，调用宿主 `/window/open`；被拒绝时给新标签/复制地址兜底。
- `packages/plugin/src/client/index.tsx`：重新注入 `layout`，弹窗成功后 `selectPanel('conversation')`。
- `packages/plugin/src/host/index.ts`：`/window`、`/window.js`、`/window-version`、`/window/open`、`/window-heartbeat`。
- `scripts/build.mjs`：额外构建 `dist/window.js`（React 打包进去，不走 ModuleLoader）。

## 已知边界

- DSH 主进程/服务重启时，弹窗会短暂 404/断 API；恢复后自动刷新（轮询 `window-version`）。
- 自动刷新会丢表单/滚动状态；这是 W-09 的代价。
- 浏览器可能拦截弹窗；拦截时显示提示，不切会话。
- 如果浏览器不重用同名窗口，可能仍能开出第二个；首版用窗口名做单例，不做跨浏览器进程锁。
- 弹窗不是独立服务；DSH 关掉后它没有可用的 API。

## 未定

- 以后是否做 Electron 原生窗口（可保留状态、独立生命周期）。
- 是否需要多显示器位置记忆扩展到每台显示器。
- 是否要做真正的 HMR（需要额外 dev server 或 DSH 窗口容器）。
