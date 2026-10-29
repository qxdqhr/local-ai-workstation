> **2026-10-22 更新：`comic-legacy.css` 已删除。** 通用/脚本/有声/排队等类已改成 Tailwind utility；
> 漫画工作台剩下的内部样式并入 `packages/ui/src/styles.css` 的 `@layer components`，不再有独立遗留文件。

# 任务：M3 概览页签 + 三处缺陷

> 这一轮不新增工具，只补一块 UI 和三个已知问题。按 1 → 4 顺序做。
> 验收仍是 §5 的五条命令。

## 1. 概览页签（M3 清单里的「首页 hub 统计卡」）

**做什么**：面板第一个页签改成「概览」，把原来 Next 首页的五张统计卡搬进来，
数据全部来自已有接口，不新增 host 路由。

- 新建 `packages/ui/src/hub/hub-index.tsx`，客户端组件，并行拉四个接口：
  - `GET /comic` → 项目数、已出图格数、成品页数
  - `GET /script` → 稿数、已交接数
  - `GET /dub` → 说话人数、缺参考音的角色数
  - `GET /live2d` → 项目数、已导出数
  - `GET /services` → 在听的服务数
- 渲染五张卡（漫画 / 脚本 / 有声 / Live2D / 服务），每张卡用 `Link` 跳到对应页签
  （`/comic`、`/script`、`/dub`、`/live2d`、`/`）。
- 用 `@ws/ui` 的 `Card` / `Pill` / `Button` 与 Tailwind utility 实现，**不要用 legacy 类**
  （`.card`、`.proj-grid` 那些只在 `.ws-app` 里有样式，概览页签不打算套 `.ws-app`）。
- 单个接口失败不要整页报错：哪张卡读不到就显示「读取失败」，其余照常。
- `workstation-root.tsx`：导航第一个按钮改成「概览」，`href === '/'` 渲染 `HubIndex`；
  原来的服务台（`Panel`）保留，入口按钮改名「服务」，路径仍为 `/services`（见第 4 条）。
  **默认打开页签 = 概览**。

## 2. 漫画作业自动拉起 ComfyUI

**问题**：`ws_comic gen` 在 ComfyUI 没启动时直接失败（「先去服务监听把它启动」），
而 `ws_job` 那条路会自动起。规格 §2 要求「提交作业自动拉起所需进程」。

**改哪**：`packages/core/src/comic/runner.ts`（或 `jobs.ts` 里出图前的检查点）。

**怎么改**：
- 出图/拼页前先 `comfyAlive()`；没在听就 `ensureService('comfyui')`（来自 `../services.ts`）。
- `ensureService` 抛 `GpuBusyError` 时**原样上抛**，让现有错误映射把它变成 `code: gpu_busy` 与 `blocker`。
- 拼接（compose）不需要 ComfyUI，别顺手加上。

**验收**：全部服务停掉后，`ws_comic gen <项目> --only p01 --force` 能自己把 ComfyUI 拉起来并出图；
若 ComfyUI 被「打开原页面」钉住，则返回 `gpu_busy` 而不是超时。

## 3. 面板里的 404 文案

**问题**：宿主没加载某条路由时，接口返回 `{ error: 'not found' }`，面板把它显示成
「读不到 XX」，看起来像数据坏了。

**改哪**：`packages/ui/src/{comic,script,dub,live2d}/*-index.tsx` 与 `*-view.tsx` 里的 fetch 错误处理。

**怎么改**：抽一个共用函数放到 `packages/ui/src/api.ts`：

```ts
export function routeMissingMessage(body: unknown): string | null
// body.error === 'not found' 时返回「宿主还没加载这条路由，重启 DSH 后再试」，否则 null
```

各处在 `!response.ok` 时先问它，命中就优先显示这句。

## 4. 服务台的 token 作用域

**问题**：`panel.tsx` 根节点没有 `.ws-app`，却在用 `bg-ws-bg` / `text-ws-text` / `.ws-btn`。
这些类依赖 `@theme` 变量，而构建脚本把 `:root` 改写成了 `.ws-app`，所以在服务台里变量未定义。
现在靠继承和 `currentColor` 兜住，肉眼看不出，但属于隐患。

**怎么改**（推荐方案，改动最小）：
- `packages/plugin/scripts/build.mjs` 与 `packages/ui/scripts/build-css.mjs` 里那处改写，
  从 `@layer theme{.ws-app{` 改成 `@layer theme{.ws-app,.ws-scope{`；
- `panel.tsx` 根节点 class 加 `ws-scope`；
- `workstation-root.tsx` 里 `Panel` 的路由改为 `/services`（概览占了 `/`），导航按钮文案「服务」。

**不要**给服务台套 `.ws-app`：legacy 样式是 `.ws-app { a{} button{} … }` 的嵌套写法，
套上之后 `button { background: #3a3324 }` 会重新盖掉 `.ws-btn`——这正是 §16 修掉的那个问题。

## 5. 验收命令（五条）

在 `D:\Local_AI\workstation` 下：

```powershell
node packages/plugin/scripts/build.mjs
node packages/plugin/scripts/smoke.mjs
npx tsc --noEmit --incremental false
$env:NEXT_TELEMETRY_DISABLED='1'; npx next build
git status --short
```

期望：

| 命令 | 期望 |
|---|---|
| build | `[build] ok`；CSS 产物里应能搜到 `.ws-app,.ws-scope` |
| smoke | `[smoke] 全部通过` |
| tsc | 只允许 `tests/dub-script.test.ts(85,39)` 那条既有错误 |
| next build | 退出码 0 |
| git status | 只含本任务相关文件；不要提交 `projects/**`、`data/**` |

另外手工确认一条（不需要启动 DSH）：`packages/plugin/dist/client.js` 里搜得到 `ws-scope`。

## 6. 交付格式

1. `git status --short`；
2. 五条命令的完整输出；
3. 偏离本文件的地方与原因；
4. 没做的部分直接说。

## 7. 不要做的事

- 不要删 `comic-legacy.css`，也不要给服务台套 `.ws-app`；
- 不要动 `packages/core/src/{dub,live2d,script}`；
- 不要手改 `dist/**`；
- 不要执行 `git commit`。
