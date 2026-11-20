# DSH 工作站插件：项目结构与运行流程

> 分析日期：2026-10-27。依据当前源码、包清单与构建脚本进行静态分析；未启动 DSH、AI 服务或执行构建。本文中的路径均相对于 `D:\Local_AI\workstation`，另有说明除外。

## 1. 项目定位与总体架构

这是运行在 DSH 中的本机 AI 工作站插件，覆盖单次生成、脚本构建、漫画出图与拼页、配音、动画、云端生成、模型管理及运行环境设置。它不是独立启动的 Next.js 网站：当前仓库没有 `app/` 或 Next 路由入口，HTTP 服务由 DSH 宿主提供。

```mermaid
flowchart TD
  DSH[DSH 插件加载器] --> HOST[plugin host/index.ts]
  DSH --> CLIENT[plugin client/index.tsx]
  CLIENT --> ROOT[WorkstationRoot]
  WINDOW[独立窗口 window.tsx] --> ROOT
  ROOT --> UI[ui 共享业务组件]
  UI --> API[HTTP /dsh-local/ws]
  API --> HOST
  HOST --> CORE[core 引擎与业务模块]
  AGENT[DSH Agent 工具] --> TOOLS[host/tools.ts]
  TOOLS --> CORE
  CORE --> DISK[配置 / 项目 / 作业 / 日志]
  CORE --> EXT[ComfyUI / 语音服务 / Python / FFmpeg / 云端]
```

三个包直接通过源码别名连接，由插件统一打包。根 `package.json` 没有声明 npm `workspaces`，所以不能把目录布局等同于已经配置好的 npm workspace。

## 2. packages 下各模块的职责

### 2.1 `packages/core`：引擎、业务规则与文件系统

包名为 `@ws/core`，使用 Node API，不依赖 UI 或 DSH 上下文。根入口 `src/index.ts` 只汇出配置、路径和环境诊断；具体业务通过子路径导入。

| 模块 / 文件 | 职责 |
| --- | --- |
| `config.ts`、`settings.ts` | 配置引导、默认值、校验、合并、保存与缓存刷新。用户配置入口是 Local_AI 根目录的 `config.json`，`LOCAL_AI_CONFIG` 可覆盖配置文件位置；DSH 配置用于引导。 |
| `paths.ts`、`env.ts` | 解析根目录、工作站、模型、解释器、工具和产物路径；探测 Python、FFmpeg 等环境。 |
| `types.ts` | 通用作业、服务等类型。 |
| `proc.ts` | 子进程执行、端口探测、进程终止、取消和服务启动等底层能力。 |
| `services.ts`、`launcher.ts` | 服务启停与启动命令、进程归属、GPU 占用冲突、空闲释放、托管进程对账。默认定义 ComfyUI、IndexTTS 页面及 worker、RVC、UVR5、GPT-SoVITS 六类服务。 |
| `create-job.ts` | 接收与校验通用作业输入，处理上传/路径，创建记录并使队列就绪。 |
| `store.ts`、`queue.ts` | JSON 作业记录、日志与串行更新；通用作业串行调度、取消、GPU 等待和中断恢复。 |
| `runners.ts`、`comfy.ts`、`review.ts` | 通用作业执行与 ComfyUI 调用；角色准备、训练及人工审核后续跑。 |
| `voices.ts`、`voices-http.ts`、`media-http.ts` | 声音资源管理及声音/通用作业媒体读取接口。 |
| `doctor.ts` | 环境诊断，供宿主接口和 CLI 调用。 |
| `comic/` | 漫画项目、提示词编译、出图、拼页、验证、候选图、批次与动画能力，详见下表。 |
| `dub/` | 有声漫画的工程读写、说话人与参考音、句子合成、试听及视频导出。 |
| `script/` | 脚本分步编辑、确认与漫画工程交接。`logic.ts` 放纯规则，`disk.ts` 负责落盘，`http.ts` 提供接口。 |
| `cloud/` | 远端 ComfyUI 通信、Wan 工作流构建、云端任务状态、视频下载及封面生成。 |
| `models/` | 模型目录清单、文件验证、下载和取消；与漫画底模/LoRA 配置共同支撑模型管理页面。 |
| `python/` | 歌词、旋律转歌声、切片、TTS worker、人声分离与角色训练等辅助程序；包含 Python 与 PowerShell 文件。 |
| `scripts/migrate-imports.mjs` | 源码迁移工具，不属于常规运行链。 |

`comic/` 的内部组织：

| 文件组 | 职责 |
| --- | --- |
| `index.ts`、`types.ts`、`spec.ts`、`paths.ts` | 公共导出、规格类型、规格/词库读写、项目和外部渲染器定位。 |
| `project.ts`、`detail.ts`、`views.ts` | 项目管理、详情聚合、当前视图与运行批次定位。 |
| `compile.ts`、`comfy.ts`、`runner.ts`、`jobs.ts` | 将漫画规格编译为生成参数，提交 ComfyUI，按格执行，登记进度与取消状态。 |
| `render.ts`、`python.ts` | 调用外部 Python 漫画渲染器，拼页、联络表和气泡适配。 |
| `validate.ts`、`drift.ts` | 规格/素材问题检查与图像漂移统计。 |
| `takes.ts`、`archive.ts` | 历史候选图、归档与当前版本切换。 |
| `png.ts`、`thumb.ts` | PNG 信息及缩略图处理。 |
| `models.ts`、`models-http.ts` | 漫画底模清单、默认模型与文件状态。 |
| `loras.ts`、`loras-import.ts`、`loras-http.ts` | LoRA 清单、预览、链接导入、后台下载和接口。 |
| `animate.ts`、`animate-audio.ts`、`animate-interp.ts`、`animate-subtitle.ts`、`bgm.ts` | 动画参数、音频复用/合成、插帧、字幕和背景音乐。 |
| `http.ts`、`cli.ts` | HTTP 业务接口与命令行入口。 |

`dub/` 中，`disk.ts` 管工程与缓存，`script.ts` 处理台词规则，`ref.ts` 管参考音，`engine.ts` 调用语音引擎，`jobs.ts` 组织试听/导出任务，`render.ts` 合成视频，`http.ts` 对外暴露接口。

注意：`core/package.json` 仍声明 `./live2d` 导出，但当前源码树没有 `src/live2d/`。这属于清单与实际文件不一致，不能据此认定存在完整 Live2D 模块。当前可见的动画入口主要在 `comic/animate*` 和通用 `runAnimate`。

### 2.2 `packages/ui`：共享 React 视图

包名为 `@ws/ui`。它承载页面、业务组件、导航适配和样式，不负责启动 HTTP 服务或直接调用 Node 进程。

| 模块 | 职责与组件组织 |
| --- | --- |
| `index.ts` | 对插件壳集中导出页面、共享组件、路由状态和运行态 hook。 |
| `api.ts` | 维护接口基址；`api('/comic/...')` 拼成宿主接口地址。默认值仍为旧的 `/api`，两个当前入口都会设为 `/dsh-local/ws`。 |
| `shell.tsx` | `ShellProvider`、`Link`、`useShell`，隔离导航和刷新能力。 |
| `tabs.ts` | 九个分区定义及纯函数 reducer，记录当前分区、各分区最后路径和访问状态。 |
| `primitives.tsx`、`image-lightbox.tsx` | 可复用基础组件和图片预览。 |
| `styles.css` | Tailwind v4 入口、主题 token、旧漫画样式和共享组件样式。 |
| `hub/` | `hub-index` 概览、`flow/flow-model` 流程与节点模型、`runtime` 服务和最近作业状态、`jobs` 作业展示、`single-job` 单次生成、`runtime-notice` 提示。 |
| `comic/` | `comic-index` 列表、`comic-new-project` 创建、`comic-workspace` 工程主容器；actions/fields/panels/pages/runs/progress/validate/matrix/queue 分担操作、输入、分格、页面、批次、进度与校验。模型页也暂放在这里。三个纯逻辑文件处理拖拽、合成指纹和视图匹配。 |
| `script/` | `script-index` 列表、`script-create` 创建、`script-view` 详情加载、`script-editor` 分步编辑。 |
| `dub/` | `dub-index` 列表、`dub-view` 详情、`dub-project` 工程编辑/试听/导出、`dub-library` 声音库。 |
| `animate/` | `animate-index` 列表、`animate-view` 详情加载、`animate-project` 运镜、音频、字幕、BGM 与生成配置。 |
| `cloud/` | `cloud-index` 集中处理远端地址、首帧、提示词、提交、状态与产物。 |
| `settings-page.tsx` | 读取、编辑、保存配置及环境诊断。 |
| `scripts/migrate-api-base.mjs` | API 基址迁移脚本，非运行入口。 |

### 2.3 `packages/plugin`：DSH 适配与打包

包名为 `@local/local-ai-workstation`，负责把 core 和 ui 接入 DSH。

| 模块 / 文件 | 职责 |
| --- | --- |
| `package.json`、`cordis.patch.yml` | 声明 DSH 引擎要求、host/client 导出、Web 客户端加载条件及 bundle 插入项。 |
| `src/host/index.ts` | 宿主入口，导出 `name/inject/Config/apply`；初始化 core 配置，注册 HTTP 前缀与工具，管理启动/卸载时的进程对账，承接通用、配置、模型和窗口接口。 |
| `src/host/actions.ts` | HTTP 与 Agent 工具共用的服务、取消和续跑等动作。 |
| `src/host/body.ts` | 请求体与原始请求适配。 |
| `src/host/comic-route.ts` | 匹配漫画路由，将 Node 请求转成 Web `Request`，把 core `Response` 写回宿主；支持 SSE 流式响应。 |
| `src/host/dub-route.ts`、`script-route.ts`、`cloud-route.ts` | 配音、脚本、云端领域路由适配。 |
| `src/host/tools.ts` | 注册 `ws_service`、`ws_job`、`ws_comic`、`ws_script`、`ws_dub`，让 Agent 调用同一引擎。 |
| `src/client/index.tsx` | DSH 浏览器入口，设 API 基址、注入样式、注册词典、侧栏图标和主面板槽位。 |
| `src/client/workstation-root.tsx` | 应用根容器：分区路由、共享运行态、模型子页签、独立窗口操作及页面布局。 |
| `src/client/panel.tsx` | 侧栏图标、翻译接口与构建标记；已不是旧业务面板主体。 |
| `src/client/window.tsx` | 独立窗口入口，自带 ReactDOM，复用 WorkstationRoot；保存窗口尺寸、发送心跳、检测构建版本并刷新。 |
| `src/client/styles.css` | 仅转引 ui 的样式入口。 |
| `scripts/build.mjs`、`scripts/smoke.mjs` | 完整构建与宿主/客户端契约冒烟检查。 |
| `locale/`、`icon.svg` | 包内语言资源与插件图标；客户端入口还内嵌了一套词典，维护时需留意重复。 |

## 3. 入口与初始化顺序

1. DSH 根据插件清单加载 `dist/host.js`，调用 host `apply(ctx, config)`。
2. host 调用 `configureCore`，提供 Local_AI 根目录和 workstation 目录引导值；按配置执行中断作业恢复与已托管进程回收。
3. 注册 `/dsh-local/ws` 前缀处理器和五个 Agent 工具。HTTP 处理器仅接受 loopback 来源，并统一转换未捕获错误。
4. DSH 浏览器模块加载器执行 `dist/client.js` 的 `factory(require)`。客户端通过宿主提供的 React 运行，`apply` 注册 locale、CSS、`sidebar.panellist` 和 `main` 槽位。
5. 主槽位渲染 `WorkstationRoot`，初始打开概览；`useWorkstationRuntime` 读取服务与最近作业。
6. 独立窗口走另一入口：host 提供 `/window` HTML 与 `/window.js`，后者调用 `createRoot` 渲染同一根组件。服务仍在 DSH 中，关闭 DSH 不等于独立窗口拥有另一个后端。

独立窗口通过 `/window/open` 请求宿主启动浏览器 app 窗口；主题颜色从 DSH 采集后传给 host，host 校验后嵌入 HTML。窗口每 2 秒心跳，host 用最近心跳尽量避免重复开窗。弹出后面板加蒙层，这是交互层面的避免同时操作，不是跨窗口数据锁；两窗口的 React 状态各自独立。

## 4. 数据流与持久化

### 4.1 典型请求链

```text
用户点击组件
  → fetch(api('/领域路径'), 请求参数)
  → DSH webServer /dsh-local/ws
  → host 入口或领域 route
  → core HTTP/业务函数
  → 文件读写、服务启停、ComfyUI/Python/FFmpeg 调用
  → JSON / 媒体 / SSE
  → 组件更新本地 state，必要时重新读取详情
```

UI 与 Agent 是两条调用入口，但共享 core 能力。`actions.ts` 复用部分写操作；不能假设全部路由和工具已经形成一份完整的统一服务层。

### 4.2 通用作业：提交、排队、执行

`POST /jobs` → `createJob` 校验并落盘 → `queueReady/boot` 启动调度 → `queue.ts` 按创建时间选 queued 作业 → 检查 GPU blocker → 标记 running → 分派 `runners.ts` → 写日志、产物及最终状态。

队列约每 1.5 秒检查一次，并用 `activeId` 防止并行执行。执行器覆盖图像、建模、TTS、动画和角色准备/训练。取消通过 AbortController 传递；人工审核后的角色构建走续跑逻辑。宿主重启时会把残留 running 作业标为失败，不代表自动恢复运行。

### 4.3 脚本 → 漫画 → 有声 / 动画

1. 脚本编辑保存 `script.json`，`script/logic.ts` 管分步规则和确认状态。
2. 交接由 `script/disk.ts` 构建漫画规格，先在临时目录校验，通过后写入工程的 `comic.json/layout.json/fixes.json`。
3. 漫画页面加载聚合详情，编辑规格与修正，执行验证、出图或拼页；编译器解析词库和模型参数，runner 按格调用 ComfyUI，渲染器通过 Python 拼页/处理气泡。
4. 当前图片在 `panels/`，历史 take 在 `.takes` 子目录；运行批次由 views/runs 相关接口管理。漫画进度可通过 SSE 进入 UI，也有按任务读取状态的接口。
5. 配音从工程台词与说话人配置组织句子，优先复用缓存 wav，否则调用语音引擎；导出把画面、音频等合成视频。
6. 动画 UI 虽有独立 `/animate` 分区，工程配置 API 实际位于 `/comic/<项目>/animate`；`animate.json` 与漫画规格并列，描述运镜、音频、字幕、插帧和 BGM。生成执行经通用动画作业链调用外部工具。

### 4.4 作业机制并非一套

| 任务类别 | 状态管理 | 重要区别 |
| --- | --- | --- |
| 通用单次作业 / 动画 | `store.ts` JSON + `queue.ts` | 持久化记录，统一串行队列，支持取消及中断标记。 |
| 漫画任务 | `comic/jobs.ts` 内存 registry | 独立运行登记、进度与取消，不直接复用通用队列。 |
| 配音试听 / 导出 | `dub/jobs.ts` 内存 registry | 本领域一次运行一个任务，缓存句子音频，结束后释放合成 API。 |
| 云端生成 | `cloud/jobs.ts` 模块内 Map | 上传首帧 → 提交 Wan 图 → 轮询远端 → 下载视频/生成封面；重启丢失内存状态，磁盘产物保留。 |
| LoRA 导入 / 模型下载 | 各自模块 | 有独立状态和查询/取消接口，不能等同于 `/jobs` 列表。 |

因此，概览中的“最近作业”不是所有领域任务的完整总账。各业务仍需通过自己的接口展示进度与历史。

### 4.5 主要文件位置

以下 `<root>` 是配置解析后的 Local_AI 根目录，`<ws>` 是 workstation 目录。

| 路径 | 内容 |
| --- | --- |
| `<root>/config.json` | 用户配置，位置可由环境变量覆盖。 |
| `<ws>/data/jobs/<id>.json` | 通用作业记录。 |
| `<ws>/data/logs/owned.json` | 托管服务进程归属记录。 |
| `<root>/projects/simple/jobs/<id>/` | 无工程的通用作业中间文件、日志和产物。 |
| `<root>/projects/comic/<项目>/` | 脚本、漫画规格、布局、修正、分格、页面及关联配音/动画文件。 |
| `<工程>/jobs/<id>/` | 指定 `projectDir` 的通用作业工作目录。 |
| `<root>/work/cloud/<id>/` | 云端视频等产物；当前仍使用 work/cloud，未统一到 projects。 |
| `<root>/models/`、`<root>/tools/` | 模型资源及外部运行工具。 |
| `<root>/scripts/comic/` | 外部 Python 漫画渲染器和提示词库，不能只复制 workstation 就认为环境完整。 |

## 5. UI 路由与组件层级

### 5.1 内存路由

这里没有 React Router 或 Next Router。`tabs.ts` 管理 `{ active, paths, visited }`，`ShellProvider.navigate` 把导航转换成 reducer action；普通站内 `Link` 拦截点击后在当前面板切换。

| UI 路径 | 分区 / 页面 |
| --- | --- |
| `/` | `HubIndex` 概览。 |
| `/jobs` | `SingleJobPage` 单次生成。 |
| `/script`、`/script/<name>` | 脚本列表、`ScriptView`。 |
| `/comic`、`/comic/<project>` | 漫画列表、`ComicWorkspace`。 |
| `/dub`、`/dub/<name>` | 配音列表、`DubView`。 |
| `/animate`、`/animate/<name>` | 动画列表、`AnimateView`。 |
| `/cloud` | `CloudIndex`。 |
| `/models` | 底模 / 权重文件 / LoRA 三个本地子页签。 |
| `/settings` | `SettingsPage`。 |

这些是 UI 的逻辑路径，不是宿主业务 API。API 统一加 `/dsh-local/ws`，例如脚本 `/script`、漫画 `/comic`、配音 `/dub`、云端 `/cloud`，以及 `/services`、`/jobs`、`/config`、`/doctor`、`/models`、`/loras`、`/catalog`、`/media`、`/voices`。

路由状态不会自动同步地址栏、浏览器 history 或 localStorage；刷新重新从概览开始。`normalizePath` 去掉 query/hash；详情名由根组件对分区路径剩余部分解码，并不是通用的嵌套路由匹配器。修饰键点击链接会交给浏览器，而这些逻辑路径未必对应可独立打开的页面，需要在后续 URL 设计中统一。

### 5.2 保活与状态归属

```text
DSH main 槽位 / WindowShell
└─ WorkstationRoot
   ├─ tabReducer：当前分区、分区内路径、已访问标记
   ├─ useWorkstationRuntime：概览与单次生成共享服务/作业快照
   ├─ ShellProvider：站内导航适配
   ├─ 顶部分区导航 / 弹出窗口操作
   └─ 每个分区的 section
      ├─ 未访问：不挂载
      ├─ 已访问且隐藏：保留组件实例
      └─ 活跃：列表或详情
         └─ 业务容器 → 编辑器/表单/预览/进度组件
```

保活保留跨分区切换时的表单和滚动位置；隐藏不会自动清理 effect，所以已经访问过的页面可能继续轮询或保持 SSE。分区内从列表切到详情仍可能卸载原页面，不能把该机制理解为任意页面的永久缓存。

`useWorkstationRuntime` 在根层持有；漫画、配音、动画、云端各自管理详情、请求、保存和任务状态。当前刷新策略分散，既有手动重读，也有定时轮询和 SSE，不能假设存在全局自动同步的数据缓存。

## 6. 构建、运行与检查命令

以下命令从仓库根执行。根脚本直接运行 `.ts`，需要支持所用 TypeScript 语法与原生执行能力的 Node；CLI 注释建议 Node 24。esbuild 的 host 输出目标为 Node 22，这不等于源码脚本最低运行版本已经验证为 Node 22。

| 命令 | 实际作用 |
| --- | --- |
| `npm install` | 安装根清单依赖；没有 workspace 自动安装语义。 |
| `npm run build:plugin` | 执行插件完整构建。 |
| `npm run build:css` | 与 build:plugin 完全相同，也会重建 JS，并非仅编译 CSS。 |
| `npm --prefix packages/plugin run build` | 调用插件自己的同一构建脚本。 |
| `npm run smoke` | 读取构建产物，模拟 host/client 注册，检查接口、工具、拒绝路径和样式注入等；需先构建。 |
| `npm run check:boundaries` | dependency-cruiser 校验依赖分层。 |
| `npm test` | 先检查边界，再顺序执行根清单明确列出的 TypeScript 测试。 |
| `npm run test:loras` | 单独执行 LoRA 导入和 UI 测试。 |
| `npx tsc --noEmit --incremental false` | 可用的类型检查方式；不是 package.json 已定义的脚本，禁用 incremental 可避免写 tsbuildinfo。 |
| `npm run comic -- doctor` | 漫画 CLI 环境诊断。 |
| `npm run comic -- validate <项目>` | 校验漫画工程。 |
| `npm run comic -- gen <项目> --dry-run` | 检查生成链参数，具体行为由 CLI 分支决定。 |
| `npm run comic -- gen <项目>` | 实际调用生成流程。 |
| `npm run comic -- compose <项目>` | 拼页；另有 contact、fit、explain、drift、all、kit 等子命令。 |
| `npm run check:bubbles -- <参数>` | 调用仓库外 `../scripts/comic/bubble_check.py`，依赖外部脚本和 Python 环境。 |

没有定义 `dev`、`start`、`watch` 或根 `build` 命令。开发路径是修改源码 → 构建插件 → 由 DSH 加载插件；独立窗口会检查 `window.js` 修改时间后刷新，但这不是完整的模块热更新，host 更新仍需要宿主重新加载。

### 6.1 构建步骤与产物

1. 清理并重建 `packages/plugin/.build` 和 `dist`。
2. Tailwind 从 client CSS 入口编译 ui 样式，禁止 preflight 通配重置，并把主题变量从 `:root/:host` 收到 `.ws-app/.ws-scope`。
3. 生成 `.build/styles.ts`，把 CSS 作为字符串嵌入 JS。
4. esbuild 显式解析 `@ws/core` / `@ws/ui` 到源码，打包 host 为 Node ESM `dist/host.js`。
5. 客户端先打为 CJS，React 等保持 external，再包成 `window.__ModuleLoader__.load({ id, factory(require) })`，输出 `dist/client.js`。
6. 独立窗口单独构建为 IIFE `dist/window.js`，把 React/ReactDOM 一起打入。
7. 检查导出、模块加载外壳、CSS 注入、挂载点和产物大小。

脚本注释提到 `--check`，但当前代码没有对应参数分支；传入后仍执行完整清理、构建与检查。构建使用 esbuild，不替代 TypeScript 完整类型检查。

### 6.2 检查边界与脚本风险

`.dependency-cruiser.cjs` 禁止 core 依赖 ui/plugin，禁止 ui 依赖 Node 内置模块；ui 对 core 原则上仅允许类型导入，`script/logic.ts` 纯函数是值导入例外。禁止一般源码引用 next/react-dom，独立窗口入口是 react-dom 的例外。

`npm test` 不是测试目录自动发现器：例如 tabs、配置、模型目录/下载及 workflow-board 等测试文件没有出现在当前默认测试串中，需按文件另行运行。`scripts/check-*`、`verify-*` 多为接口/环境验证工具，`fix-dub-demo.mjs` 等还可能写数据，应先读脚本再执行。smoke 虽主要覆盖读路径和拒绝路径，也会加载真实引擎，不能笼统称为完全无文件系统影响的单元测试。

## 7. 为什么当前 UI 结构显得杂乱，以及如何改善

### 7.1 杂乱的来源

这不是没有模块划分，而是领域划分、页面壳、状态和样式的职责尚未完全对齐。以下判断来自源码结构，未通过实际屏幕交互做视觉评测。

1. **顶层导航混合不同概念。** 九个同级页签同时放流程阶段（脚本、漫画、有声、动画）、执行方式（单次、云端）、基础设施（模型、设置）和概览。一个漫画工程跨四个分区流转，却缺少统一工程上下文，用户需要自行理解它们的关系。
2. **应用装配落在插件适配层。** `workstation-root.tsx` 同时管路由、页面布局、共享请求状态、模型子页签、主题采集和弹窗；共享 ui 包反而不拥有完整应用框架。独立窗口也因此复用 plugin 内的根组件。
3. **组件拆分后仍有过大的业务容器。** `comic-workspace.tsx` 约 110 KB、`comic-panels.tsx` 约 74 KB，动画工程约 36 KB。请求、接口类型、编辑状态、业务动作与 JSX 聚集，导致修改一个区域需要理解大量旁支逻辑。
4. **目录与用户领域不一致。** 模型和 LoRA 页面在 `comic/`，单次生成与运行态在 `hub/`，动画接口又在 comic 下；这些历史归属增加了找代码和复用组件的成本。
5. **状态与任务反馈分散。** core 有多套作业 registry，UI 有多种轮询/SSE/重读方式。概览和领域页面看到的“任务”范围不同，错误、取消、GPU blocker、保存中状态也容易各自实现。
6. **保活只有挂载策略，缺少活跃生命周期协议。** 隐藏分区保留草稿是优点，但后台 effect 继续运行；跨分区数据变化也没有统一失效通知。多窗口还各持一份本地状态，蒙层不能保证数据一致。
7. **新旧样式叠加。** 单个 `styles.css` 约 75 KB，混合旧 `.ws-app` 元素规则、语义类、Tailwind utility 和主题 token。源码明确提到 legacy `button` 规则会影响新按钮；大量组件自行决定 padding、高度和滚动容器，使布局契约难以追踪。
8. **遗留命名与注释增加噪声。** `/api` 默认值、Next 壳说明、Live2D 导出、动画页面的“有声动画/无声动态漫画”描述与旧构建标记并存。部分只是文本陈旧，但会使开发者误判当前架构。

### 7.2 建议的目标结构

```text
packages/ui/src/
  app/               # WorkstationApp、路由表、分区保活、应用布局
  shared/
    api/             # 请求封装、错误模型、接口契约
    ui/              # Button、Field、Tabs、PageHeader、EmptyState 等
    theme/           # token、基础样式与兼容层
  features/
    runtime/         # 服务、GPU 提示与任务入口
    single-job/
    script/
    comic/
    dub/
    animate/
    cloud/
    models/
    settings/
```

不必为套目录而立即移动全部文件。优先明确每个 feature 的页面、数据 hook、纯逻辑、组件和样式边界；小模块保持扁平即可。plugin 客户端只承担 DSH 槽位、宿主能力和窗口集成，应用组件通过 props/适配接口接收这些能力。

### 7.3 可逐步落地的改进顺序

1. **先统一布局和基础组件。** 定义列表页与工程工作区两类布局，明确哪个容器滚动、谁提供边距；统一按钮、表单、标签页、错误、加载、空态与进度组件。把旧样式限制在明确的兼容容器，逐块迁移，避免同时重写全部 CSS。
2. **拆开应用根与宿主能力。** 提取共享 `WorkstationApp`、路由表和模型管理页；主题采集、弹窗、返回会话通过适配接口提供。只保留一个分区定义源，避免新增页面要同步修改多个 switch。
3. **拆大容器的状态与动作。** 从漫画工程中先提取 `useComicProject`、任务订阅、保存/生成动作和编辑 reducer，再按分格、页面、批次、队列形成组件。组件只接收所需状态和回调，避免把整个工程对象层层传递。
4. **集中请求与同步策略。** 为各领域建立带类型的 API client、统一错误解析、请求取消和缓存失效约定。将分区 active 状态传给数据 hook，隐藏时暂停不必要的轮询，返回时刷新；草稿单独保存，不靠永久挂载作为唯一保障。
5. **给工程建立连贯导航。** 可保留现有入口以降低迁移成本，同时增加“当前工程”头部与脚本 → 漫画 → 配音 → 动画步骤导航；把模型、运行环境、设置作为辅助资源入口。云端和单次生成保留为明确的独立工具，减少导航概念混杂。
6. **逐步统一任务展示契约。** 先规范 task 的 id、领域、状态、阶段、进度、错误、取消能力和产物链接，聚合成统一任务视图；不必先把所有执行器强塞进同一个队列。持久化和 GPU 调度应另外设计，避免把展示统一误当成并发控制已经统一。
7. **明确 URL 与草稿恢复。** 选择 hash 或宿主支持的 URL 方案，支持项目直达、前进后退和刷新恢复，并正确处理编码、query、未知路径及新标签页打开。窗口重建时可恢复工程和草稿，跨窗口更新增加版本检查或明确提示。
8. **清理架构残留并补关键回归。** 校准包 exports、注释和词典来源；优先验证跨分区保稿、同项目切换、隐藏轮询、刷新恢复、模型变更后失效和多窗口覆盖等真实行为。不要仅用快照或镜像实现的测试替代交互验证。

## 8. 阅读源码的推荐顺序

`package.json` → `packages/plugin/package.json` → `plugin/src/host/index.ts` 与 `client/index.tsx` → `client/workstation-root.tsx` → `ui/src/tabs.ts / shell.tsx / api.ts` → 目标领域的 UI 容器 → host 领域 route → core 的 HTTP、业务、存储与执行器 → `plugin/scripts/build.mjs`。

这样可以先建立入口与边界，再沿一次真实操作追踪数据，而不是从庞大的漫画工作区或样式文件开始猜测全局结构。