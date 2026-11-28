> **2026-10-22 更新：`comic-legacy.css` 已删除。** 通用/脚本/有声/排队等类已改成 Tailwind utility；
> 漫画工作台剩下的内部样式并入 `packages/ui/src/styles.css` 的 `@layer components`，不再有独立遗留文件。

# 任务：M3 有声漫画面板（客户端）

> 交给实现的 agent：按本文件做完，跑完 §5 的四条命令，把结果贴回来。
> 负责验收的 agent 只认 §5 的输出与 §6 的交付格式，不读你的中间过程。

## 1. 目标

在 DSH 插件的「工作站」面板里加第四个页签 **有声**，把现有 `/dub` 的两个页面
（列表 / 某个项目的配音工作台）就地渲染，不换宿主整页。

**完成的标准**：面板里点「有声」能看到说话人、权重与可配音项目；点进一个项目能看到
每格每条的绑定、能试听、能导出；`build` / `smoke` / `tsc` / `next build` 四条命令的结果符合 §5。

## 2. 现状（已经就绪，不要重做）

Host 侧已经完成并提交（`a0607e6`）：

- `packages/core/src/dub/http.ts`：`/dub` 列表与说话人增删、`/dub/<name>` 视图与绑定、
  `/dub/<name>/preview`、`/dub/<name>/export`、`/dub/<name>/media`、`/dub/jobs/<id>`。
- `packages/plugin/src/host/dub-route.ts`：挂在 `/dsh-local/ws/dub/*`。
- 工具 `ws_dub`：`list | detail | bind | unbind | preview | export | job`。

**不要改 host 侧任何文件。** 这次只做客户端与 Next 页面。

现有组件（这次要搬）：

```
workstation/components/dub-library.tsx    # 说话人 / 权重 / 项目列表
workstation/components/dub-project.tsx    # 配音工作台（绑定、试听、导出）
workstation/app/dub/page.tsx              # Next 列表页（服务端读盘）
workstation/app/dub/[name]/page.tsx       # Next 项目页（服务端读盘）
```

参考已经做过的两个样板：`packages/ui/src/comic/`（列表 `comic-index.tsx` + 工作台 `comic-workspace.tsx`）
与 `packages/ui/src/script/`（`script-index.tsx` + `script-view.tsx`）。**照它们的结构做，不要发明新结构。**

## 3. 要做的事

1. `git mv workstation/components/dub-library.tsx packages/ui/src/dub/dub-library.tsx`
2. `git mv workstation/components/dub-project.tsx packages/ui/src/dub/dub-project.tsx`
3. 改这两个文件的 import：
   - `import { api } from '@ws/ui'` → `import { api } from "../api"`
   - `import type { ... } from "@/lib/dub/types"` → `from "@ws/core/dub/types"`
   - 若用到 `useShell` / `Link`，同样改成 `../shell`
4. 新建 `packages/ui/src/dub/dub-index.tsx`（客户端列表）：
   - `fetch(api('/dub'))` 拿 `{ summary, speakers, weights, projects }`
   - 渲染：`<DubLibrary speakers={data.speakers} weights={data.weights} refMissing={data.summary.refMissing} />`
     （`DubLibrary` 的确切 props 是 `{ speakers, weights, refMissing }`）
   - 项目卡点进去走 `Link href={'/dub/' + encodeURIComponent(name)}`
5. 新建 `packages/ui/src/dub/dub-view.tsx`（客户端项目壳）：
   - `fetch(api('/dub/' + encodeURIComponent(name)))` 拿 `DubProjectView`
   - `<DubProject initial={view} />`（它的 props 只有 `{ initial }`）
   - 加载中/出错要有文字提示，不要白屏
6. `packages/ui/src/index.ts` 追加导出：`DubIndex`、`DubView`、（如果外部要用）`DubLibrary`、`DubProject`
7. `packages/plugin/src/client/workstation-root.tsx`：
   - 导航加第三个按钮「有声」，`onClick={() => navigate('/dub')}`
   - `href === '/dub'` → `<div className="ws-app h-full overflow-auto"><DubIndex /></div>`
   - `href.startsWith('/dub/')` → `<div className="ws-app flex min-h-0 flex-1 flex-col overflow-hidden"><DubView name={...} /></div>`
8. `workstation/app/dub/page.tsx` 与 `workstation/app/dub/[name]/page.tsx` 改从 `@ws/ui` 引入组件
9. `packages/plugin/src/client/panel.tsx` 的 `BUILD_STAMP` 改成 `b8 · 有声页签`，
   同时把根节点 `data-ws-build` 改成 `b8`
10. 跑 `node packages/plugin/scripts/build.mjs`（**不要手改 `dist/`**）

## 4. 三个必踩的坑

**4.1 别从 `@ws/core/dub` 的桶文件取东西。**
`packages/core/src/dub/index.ts` 会连带 `disk.ts`，里面有 `node:fs`。客户端包是 browser 平台，
esbuild 会直接失败（`Could not resolve "node:fs"`）。类型走 `@ws/core/dub/types`，函数走具体子模块。

**4.2 `.ws-app` 只能包住 dub 的视图，不能包住整个面板。**
`comic-legacy.css` 里有一条 `button { background: #3a3324 }`，它会把 Tailwind 的 `.ws-btn` 盖掉。
面板顶部的导航条必须在 `.ws-app` 外面（看 `workstation-root.tsx` 现有写法）。

**4.3 媒体地址必须经过 `api()`。**
`dub-project.tsx` 里有 `<video src>`、`<audio src>` 与 `new EventSource(...)`。
全部改成 `api('/dub/<name>/media?file=...')` 这类形态。插件里 `apiBase` 是 `/dsh-local/ws`，
写死 `/api/...` 会 404。

## 5. 验收命令（四条，缺一不可）

在 `D:\Local_AI\workstation` 下依次执行，把**完整输出**贴回来：

```powershell
node packages/plugin/scripts/build.mjs
node packages/plugin/scripts/smoke.mjs
npx tsc --noEmit --incremental false
$env:NEXT_TELEMETRY_DISABLED='1'; npx next build
```

期望：

| 命令 | 期望 |
|---|---|
| build | `[build] ok`，三行体积；`client.js` 会从 317 KB 左右涨到 330 KB 上下 |
| smoke | `[smoke] 全部通过` |
| tsc | **只有** `tests/dub-script.test.ts(85,39)` 那条 `DubRow.tone` 的既有错误；多一条都算失败 |
| next build | 退出码 0，路由表里有 `/dub` 与 `/dub/[name]` |

## 6. 交付格式

1. 改了哪些文件（`git status --short` 的输出）；
2. 四条命令的完整输出；
3. 任何偏离本文件的地方，以及为什么；
4. 没做完的部分（如果有）——直接说没做，不要用「应该可以」代替。

## 7. 不要做的事

- 不要改 `packages/core/**` 与 `packages/plugin/src/host/**`（host 已完成）；
- 不要手动编辑 `packages/plugin/dist/**`；
- 不要删除或改名 `comic-legacy.css`；
- 不要把 `@/lib/...` 或 `next/link` 再引进 `packages/ui` 的组件里；
- 不要执行 `git commit`，除非任务方另有说明。
