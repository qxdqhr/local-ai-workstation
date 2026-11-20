> **2026-10-22 更新：`comic-legacy.css` 已删除。** 通用/脚本/有声/排队等类已改成 Tailwind utility；
> 漫画工作台剩下的内部样式并入 `packages/ui/src/styles.css` 的 `@layer components`，不再有独立遗留文件。

# 任务：M3 Live2D 面板（host + 客户端）

> **2026-10-22：Live2D 已整体移除**（源码、路由、工具、页面、预设脚本）。本文仅作历史记录。


> 这是目前最大的一块：host 侧还没有 `/live2d` 路由，客户端也还没迁。
> 按 A → B 顺序做，A 做完先自己跑一次 build 再动 B。
> 验收只看 §6 的输出。

## 1. 目标

插件「工作站」面板加第五个页签 **Live2D**：列表（项目 + 预设）→ 点进去是项目工作台
（分层、参考图、生成、导出、作业进度），就地渲染，不换宿主整页。

## 2. 现状

- 引擎：`packages/core/src/live2d/` 已经是纯 core，导出见 `index.ts`
  （`listProjects` / `createProject` / `projectView` / `updateProject` / `startJob` / `cancelJob` /
  `getJob` / `runningJob` / `loadPresets` / `resolveMedia` / `referencePath` / `layerPath` / `BusyError`）。
- Next 路由（要照抄的语义）：`workstation/app/api/live2d/**` 共 7 个文件。
- 组件：`workstation/components/live2d-create.tsx`、`workstation/components/live2d-project.tsx`。
- 样板：`packages/ui/src/dub/`（host 路由 + 列表/视图两件套）与 `packages/ui/src/comic/`。

## 3. A 阶段：host 侧

### A1. 新建 `packages/core/src/live2d/http.ts`

逐个照抄 Next 路由的语义，命名统一：

| 函数 | 对应原路由 | 备注 |
|---|---|---|
| `live2dCollectionGet()` | `GET /api/live2d` | `projects` + `presets`（预设只回 `id/label/available/note`） |
| `live2dCollectionPost(request)` | `POST /api/live2d` | 只接受 `action=create`；参数 name/title/prompt/preset/seed |
| `live2dProjectGet(name)` | `GET /api/live2d/[name]` | `projectView(name, runningJob(name)?.id ?? null)` |
| `live2dProjectPost(request, name)` | `POST /api/live2d/[name]` | `update` / `generate` / `export` / `cancel`；**`BusyError` → 409**，其余 400 |
| `live2dMediaGet(request, name)` | `GET /api/live2d/[name]/media` | 二进制；按扩展名给 Content-Type；`download=1` 或未知类型时加 `Content-Disposition` |
| `live2dReferencePost(request, name)` | `POST .../reference` | `formData()`，PNG 头校验，写 `referencePath` |
| `live2dLayerPost(request, name)` | `POST .../layer` | `formData()`，PNG 尺寸校验 + `matteFile` 抠图 |
| `live2dJobGet(id)` | `GET /api/live2d/jobs/[id]` | 找不到 404 |
| `live2dJobCancelPost(id)` | `POST /api/live2d/jobs/[id]/cancel` | 取消失败 400 |

`reference` / `layer` 依赖 `node:fs`、`node:os`、`@ws/core/live2d/python` 的 `matteFile`——这些都只在 host 用，没问题。

### A2. 新建 `packages/plugin/src/host/live2d-route.ts`

挂这些路径（前缀 `/dsh-local/ws`）：

```
/live2d
/live2d/jobs/<id>
/live2d/jobs/<id>/cancel
/live2d/<name>
/live2d/<name>/media
/live2d/<name>/reference
/live2d/<name>/layer
```

**必须注意（这是本任务最容易踩的坑）**：`reference` 与 `layer` 是 `multipart/form-data`。
`script-route.ts` 里的 `nodeRequest()` 会把 body 读成**文本**再重建 Request，`formData()` 会直接失败。
请在本文件里写一个 `rawRequest(req)`：把 body 按 `Buffer` 分块拼接、原样作为 `body`，
并且**保留原始 `content-type`（含 boundary）**，再构造 `Request`。JSON 与二进制共用它即可。

`media` 用 `comic-route.ts` 已导出的 `writeWebResponse` 写回。

### A3. 挂载与工具

- `packages/plugin/src/host/index.ts`：`import { handleLive2d }`，在 `handleDub` 之后加一行；
- `packages/plugin/src/host/tools.ts`：新增 `ws_live2d`，action：
  `list | detail | create | update | generate | export | cancel | job`。
  **不做上传**（参考图/图层是二进制，留给面板）。
  `BusyError` 不要抛异常，返回 `{ ok: false, code: 'busy', error }`。

### A4. 冒烟

在 `packages/plugin/scripts/smoke.mjs` 里，跟在 `/dub` 那组后面加：

```js
// /live2d 返回 200，带 projects 与 presets 数组
// /live2d/jobs/nope 返回 404
```

## 4. B 阶段：客户端

1. `git mv workstation/components/live2d-create.tsx packages/ui/src/live2d/live2d-create.tsx`
2. `git mv workstation/components/live2d-project.tsx packages/ui/src/live2d/live2d-project.tsx`
3. 这两个文件只改一行 import：
   - `import { api, Link } from '@ws/ui'` → `import { api } from "../api"; import { Link } from "../shell";`
   - `import { api, useShell } from '@ws/ui'` → `import { api } from "../api"; import { useShell } from "../shell";`
   （`ProjectView` 等类型是在文件内定义的，不用动）
4. 新建 `packages/ui/src/live2d/live2d-index.tsx`：
   - `fetch(api('/live2d'))` 拿 `{ projects, presets }`
   - 列表卡点进去 `Link href={'/live2d/' + encodeURIComponent(name)}`
   - 底部放 `<Live2dCreate />`（它自己会 POST `/live2d`）
5. 新建 `packages/ui/src/live2d/live2d-view.tsx`：
   - `fetch(api('/live2d/' + encodeURIComponent(name)))` → `<Live2dProject initial={view} />`
   - 加载中/出错要文字提示
6. `packages/ui/src/index.ts` 追加导出 `Live2dIndex`、`Live2dView`
7. `packages/plugin/src/client/workstation-root.tsx`：
   - 导航加「Live2D」，`navigate('/live2d')`
   - `href === '/live2d'` → `<div className="ws-app h-full overflow-auto"><Live2dIndex /></div>`
   - `href.startsWith('/live2d/')` → `<div className="ws-app flex min-h-0 flex-1 flex-col overflow-hidden"><Live2dView name={...} /></div>`
8. `workstation/app/live2d/page.tsx` 与 `app/live2d/[name]/page.tsx` 改从 `@ws/ui` 引入组件
9. `panel.tsx` 构建戳与 `data-ws-build` 改成 `b9 · Live2D 页签`
10. 跑 `node packages/plugin/scripts/build.mjs`（不要手改 `dist/`）

## 5. 其他坑

- **不要从 `@ws/core/live2d` 桶文件取运行时函数**：它会连带 `python.ts` / `fs`，浏览器包会炸。
  客户端只需要相对 import 与本地类型。
- **`.ws-app` 只包视图**，导航条在外面（否则 `comic-legacy.css` 的 `button {}` 会盖掉 `.ws-btn`）。
- `live2d-project.tsx` 里所有 `src=` / `<a href>` / `EventSource` 必须走 `api()`。
- `BusyError` 在向导里是「已有作业在跑」，前端要能显示，不要吞掉。

## 6. 验收命令（五条）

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
| build | `[build] ok`；host 会到 300 KB 上下，client 到 370 KB 上下 |
| smoke | `[smoke] 全部通过`，且新增的 `/live2d` 两条断言为 ok |
| tsc | 只允许 `tests/dub-script.test.ts(85,39)` 那条既有错误 |
| next build | 退出码 0，路由含 `/live2d` 与 `/live2d/[name]` |
| git status | 只含本任务相关文件；**不要**提交 `projects/**`、`data/**` |

## 7. 交付格式

1. `git status --short`；
2. 四条命令的完整输出（build / smoke / tsc / next build）；
3. 偏离本文件的地方与原因；
4. 没做的部分直接说。

## 8. 不要做的事

- 不要改 `packages/core/src/{comic,script,dub}` 与既有的 host 路由文件；
- 不要手改 `dist/**`；
- 不要为了「让 build 过」把 `@ws/core/live2d` 加成 esbuild external——那会让宿主运行时缺模块；
- 不要执行 `git commit`。
