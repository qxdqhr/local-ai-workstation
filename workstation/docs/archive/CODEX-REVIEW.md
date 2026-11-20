# DSH 工作站插件代码评审

评审日期：2026-10-29。基线：当前工作区（包含未提交及未跟踪文件），HEAD `f54a8d5`，不是仅审查 HEAD。
方法：impeccable 双独立评估（A：`ui_design`；B：`ui_detector`），主评审负责架构与证据复核。仅写本报告。
所有相对路径以 `D:/Local_AI/workstation` 为根。证据表中的片段为原代码；行号对应本次读取版本。建议和验收标准不是对现状的断言。

验证记录：

- `npm run check:boundaries`：退出码 0，214 modules / 933 dependencies，无规则违规。
- `git log --oneline -80`：已读；近期提交涉及草稿恢复、请求生命周期、页面迁移，例如 `c28543a`、`265e007`、`5687108`；结论仍以当前代码为准。
- `./node_modules/.bin/tsc.cmd --noEmit --incremental false`：退出码 1，21 条诊断（源码 8、测试 13），详见 A01。
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/tabs.test.ts`：28 通过、4 失败。`tests/dialogue-drag.test.ts`：53 通过、0 失败。
- `impeccable.cmd detect --json packages/ui/src`：退出码 0，输出 `[]`，静态检测命中 0；不代表交互验收通过。
- 直接在 Node 内存调用 `apiGraph`：10 个 LoRA 时采样器 model 引用 `69`；11 个时引用 `70`，但 `70.class_type` 已是 `LoadImage`，确认 A05。未访问 GPU 或提交任务。
- 未运行完整 `npm test`：其中 `tests/owned-reap.test.ts:16,33-35` 有 `fs.mkdtempSync(...)`、`fs.writeFileSync(...)`，违反本次仅可写报告的限制。未运行构建：`packages/plugin/scripts/build.mjs:37-40` 会 `rmSync` / `mkdirSync` 构建目录。
- 未做浏览器实测：CUA 返回浏览器访问宿主不可用、DeepSeek Harness 未运行且无窗口；未启动真实宿主。无截图、无 overlay，实际主题对比度、缩放、裁切和完整键盘流程尚未验证；以下不作像素级结论。

## 一、UI 评审（impeccable）

### 应保留的基础

- 顶层分区采用访问后保留的工作台模式：`packages/ui/src/app/workstation-app.tsx:217-224` 有 `role="tabpanel"`、`hidden={state.active !== def.key}`、`state.visited[def.key]`；`:95-98` 处理 ArrowRight/ArrowLeft/Home/End。适合跨脚本、漫画、配音切换时保留工作上下文。
- 布局已有明确滚动分工：`shared/ui/page-layout.tsx:7` 的 `px-7 pt-5 pb-10` 统一列表留白，`:12` 的 `h-full min-h-0 ... overflow-hidden` 留给工作区各栏管理滚动。路径均在 `packages/ui/src/` 下。
- 颜色、组件已有统一入口：`packages/ui/src/primitives.tsx:34-40` 使用 `border-ws-brand`、`text-ws-bad` 等 token；`packages/ui/src/styles.css:14-15` 仅引 theme/utilities。`shared/ui/page-feedback.tsx:5-10` 已提供 `role="alert"` / `role="status"`。这些是继续收敛的基座。

### 具体问题

1. **U01 / P1：添加 LoRA 弹窗的搜索输入会被 effect 抢走焦点。** `primitives.tsx:229-237` 以 `onClose` 为依赖并调用 `panel.current?.focus()`；`comic/lora-config.tsx:38` 每次渲染创建新的关闭回调，搜索 `setQuery` 又会重渲染。应先修这一条输入链路，再讨论视觉润色。该弹窗也只有 Escape 监听，没有模态焦点约束或关闭后的焦点恢复。（完整片段见证据表。）
2. **U02 / P1：表单的可见标签没有成为输入框的可访问名称。** `primitives.tsx:119-124` 将 label、控件、hint/error 分开；`settings-page.tsx:128-135` 没有传 `htmlFor` 或控件 `id`。点击标签不能定位字段，名称与错误说明关联不完整。
3. **U03 / P2：内部 Tabs 的面板语义未闭合。** `primitives.tsx:202` 固定声明 `ws-tabpanel-${item.key}`，`app/models-page.tsx:38-46` 却只条件渲染组件。不能把顶层分区已有的键盘语义，等同于所有内部页签也已完成。
4. **U04 / P2：漫画列表的视觉进度没有填充。** `comic/comic-index.tsx:48-49` 的空 span 仅设置 width，没有 display、高度、填充色；轨道与卡片都使用 `bg-ws-surface`（卡片见 :35）。用户只能看文字数量。已有 `shared/ui/page-frame.tsx:6-9` 的原生 Progress 可以复用。
5. **U05 / P2：错误、加载与空态混在一起。** `settings-page.tsx:25-26` 报错后仍因 `!resource.data` 显示“读取配置…”；`comic/lora-config.tsx:50` 把尚未返回数据也显示为“还没有组合”。这会让用户误判是在等待、失败，还是需要重新创建资产。
6. **U06 / P2：LoRA 组合的来源往返入口依赖会话历史。** `comic/lora-config.tsx:21` 将返回地址写进 sessionStorage，`:48` 从它读取“返回漫画”目标；同文件 `:51` 又在公共组合编辑中嵌套 LoraConfig。应让入口明确表达“返回哪个项目”，并由当前路由携带来源；否则公共管理页中的同名按钮可能覆盖来源。此项为调用链推导，未浏览器复现。

### 视觉与信息层级的边界判断

`primitives.tsx:34,77` 将按钮和输入字号集中为 `12.5px`；`:142-144` 将卡片统一为 `px-3.5 py-3`、渐变背景、dim 标题。这证明已有共同刻度，不能据此断言字号太小、色彩难读或所有卡片层级相同。建议在宿主可用后，围绕模型管理、漫画工作区、设置三个实际页面检查 100%/200% 缩放与明暗主题，再决定字体、间距与色彩调整；本次不凭源码猜测实际观感。

## 二、架构评审（architect）

### 当前取舍与应保留部分

- **保留 core / ui / plugin 分工。** `.dependency-cruiser.cjs:13-35` 禁止 core 依赖视图/宿主，UI 禁用 Node 内建模块，core 值导入只放行纯逻辑例外。`packages/plugin/src/host/index.ts:21-49` 由适配器装配引擎与路由；无需为了此次缺陷整体换框架。
- **保留 esbuild 与宿主 React 共享方案。** `packages/plugin/scripts/build.mjs:114-123` 构建 Node ESM；`:128-152` 将客户端包成 ModuleLoader 工厂并 external React；`:163-173` 单独生成独立窗口 IIFE。三种运行环境的差异有实际入口支撑。
- **保留请求取消、失效通知与隐藏分区暂停。** `packages/ui/src/shared/api/use-domain-resource.ts:13,19-29` 处理 active、abort、serial 与 cleanup；`shared/api/request.ts:27-41` 通过 EventTarget/localStorage 传播失效。当前证据不足以支持“必须换成全局状态库”的结论。

### 已有问题与风险

- **A01 / P1：发布入口不包含类型门禁，当前类型检查实际失败。** `package.json:7-8` 直接构建，build 脚本没有调用 tsc；当前的错误不只在测试，含模式联合类型漏更新、GraphOptions 错误导入及 host 的路径变量遮蔽。esbuild 构建成功不能替代本次 tsc 结果。
- **A02 / P1：队列在异常路径会留下 activeId，后续永久跳过。** `queue.ts:56-57` 先占槽后 detached 启动；`:64-81` 的 `gpuBlocker`、`updateJob` 位于 try/finally 之前。它们一旦拒绝，`:98-101` 的释放逻辑不会执行；`:45` 会持续拒绝后续调度。不是“所有异常都会卡”，而是这个明确的异常窗口。
- **A03 / P1：插件卸载没有关闭调度器。** `queue.ts:38-40` 创建 interval，`plugin/src/host/index.ts:775-778` 只触发 `releaseManaged()`，其 `:751-754` 只停/清托管进程。队列仍可继续 tick、调用 runner 再拉服务；同时 global boot 标记与模块内 timer/controllers 分属不同生命周期（`queue.ts:9-16,34-35`）。
- **A04 / P1：不同任务系统没有共同的 GPU 作业所有权。** `comic/jobs.ts:69-74,158-162` 仅用自己的内存注册表互斥；`queue.ts:48-51` 只查持久作业表；`services.ts:328-351` 只拒绝 pinned/external 服务，`:404` 则会停掉其它 owned/unpinned 服务。源码推导：漫画生成期间触发另一个 GPU 任务，可能停掉漫画正在使用的服务；通用队列空闲时 `releaseIdle` 也只检查通用表（`:408-415`）。尚未用真实 GPU 并发验证。
- **A05 / P1：图节点 ID 分配会覆盖 LoRA。** `comic/comfy.ts:122-123` 从 60+i 编号，`:157-158` 固定写 70/71；11 个 LoRA 的 img2img 已用内存调用复现 MODEL/CLIP 引用了 LoadImage。需要分离节点身份，不能只约定“尽量避开”。
- **A06 / P1：服务端口可配置，但请求地址与打开地址仍固定。** `services.ts:47,181` 使用配置端口启动；`:34,285` 打开地址仍取旧 url，`core/src/comfy.ts:4` 与 `comic/comfy.ts:26` 默认请求 8188。修改 comfyui.port 后会产生“进程启动在新端口、请求还打旧端口”的不一致。
- **A07 / P1：漫画取消仅取消本地观察，未证明取消远端执行。** `comic/jobs.ts:119-121` abort 后立即标 cancelled；`comic/comfy.ts:383-402` 仅终止请求/轮询；相比之下 `core/src/comfy.ts:20-35` 有全局 `/interrupt`，但如果 abort 发生在其 `:37` fetch 内，会直接抛出而绕过下轮中断分支。不能把 AbortSignal 等同于 ComfyUI 作业已停，亦不能在未确认所有权时直接全局 interrupt。
- **A08 / P2：一个损坏 JSON 会使整个任务列表不可读。** `store.ts:21-25` 对全部文件直接 JSON.parse，未逐文件隔离；queue 的启动恢复和调度都读它（`queue.ts:21,48-49`）。现有 rename 写入（`store.ts:38-40`）降低半写概率，但不能处理已有损坏或人工改坏的文件。
- **A09 / P2：边界检查通过不覆盖宿主/浏览器两半及测试入口同步。** `.dependency-cruiser.cjs:13-45` 只限制 core/UI/框架依赖，没有 plugin/client→host 或 ui→plugin 禁令；`package.json:12` 的默认 test 没有 tabs.test.ts，而当前 tabs 测试仍断言已不在 SECTION_KEYS 中的 live2d（`tabs.ts:10`、`tests/tabs.test.ts:87-89`）。这是规则覆盖范围问题，不是已发现跨半运行时导入。
- **A10 / P1：产物目录被删除后的“打开目录”回退会报错。** `plugin/src/host/index.ts:263` 的局部 `path` 是字符串，`:682` 却调用 `path.dirname(abs)`。触发点恰好是产物目录不存在、需要向上回退的恢复分支；tsc 已报告 TS2339。

### 针对错误取舍的替代方案

**任务调度与生命周期（A02/A03/A04/A08）**：

| 方案 | 具体结构 | 开发/维护代价 | 自管事项与主要风险 |
|---\|---\|---\|---|
| A：保留 JSON，统一调度入口（推荐） | core 提供唯一 scheduler、GPU lease 与 async dispose；漫画保留逐格执行器，改为通过 scheduler 领取资源 | 中；不迁移现有磁盘格式 | 自管取消/释放、损坏文件隔离；进程外并发仍须禁止或加锁 |
| B：嵌入式事务存储 | 将状态转换、租约、恢复记录放入同一事务存储，runner 保持独立 | 高；需迁移、备份与宿主运行环境验收 | 自管 schema/迁移/锁；它不会自动解决远端取消 |
| C：独立本地 worker | 插件通过本地协议提交任务，worker 持有全部进程与任务生命周期 | 最高；增加安装与版本配套 | 自管 worker 更新、连接鉴权、崩溃恢复；更适合明确要求插件卸载后继续执行时 |

推荐 A：当前问题是同一进程内没有共同所有权，不需要先引入额外服务。现有 JSON 索引与漫画执行器可保留（`store.ts:35-40`、`comic/jobs.ts:190-210`）。三案按本地运行设计；不据此承诺云端模型下载在任何地区的可用性。是否要求多宿主共享一个目录、卸载后继续运行，会改变推荐，留到第五节询问。

**ComfyUI 集成（A05/A06/A07）**：

| 方案 | 做法与代价 | 风险与推荐 |
|---\|---\|---|
| A：共享 transport + 独立 graph builder（推荐） | 将地址解析、提交/等待、prompt 身份、取消统一为 core 客户端；单次/漫画保留自己的工作流入口；中等改造 | 最小范围消除两套地址与取消语义；仍需明确共享 ComfyUI 的所有权策略 |
| B：共享 transport + 带命名空间的图构建器 | 在 A 上增加节点分配器与引用校验；改造较大 | 如果继续扩展四种生成模式，减少固定编号碰撞；可作为 A 的后续步骤 |
| C：每条链路保留客户端，但强制契约测试 | 各自实现 transport，通过共同测试约束端口/取消/错误；短期改动少 | 仍需同步多份实现，不推荐作为长期终点 |

推荐先 A，并立即修复 A05 的节点分配；无需把 transport 合并与完整图 DSL 绑成一次重写。密钥仍由宿主/core 管理，不引入新云服务；取消协议的验收必须确认具体 prompt 的归属。

**状态与构建**：保留现有 hooks/esbuild；先为资源状态建立可区分 loading/error/empty 的接口并完成 U05，为发布建立 boundaries→tsc→行为测试→build 的门禁。依据是现成取消/序列保护已经存在，但调用页面和构建入口未闭合，而不是 React/esbuild 选错（见上述保留项与 A01）。

## 三、逐条证据（prove-it）

下表是问题证据索引；反引号中均为真实片段，分开的片段分别对应所列行号。

| 问题 | 证据文件:行（实际代码 fragment） | 影响 |
|---\|---\|---|
| U01 弹窗输入失焦与模态不完整 | `packages/ui/src/primitives.tsx:235-237`：`panel.current?.focus();` / `return () => document.removeEventListener('keydown', onKeyDown);` / `}, [open, onClose]);`；`comic/lora-config.tsx:38`：`onClose={()=>setAdding(false)}` / `onChange={e=>setQuery(e.target.value)}`（后者同在 UI src 下） | 父组件重渲染使 focus effect 重跑；cleanup 无焦点恢复，监听仅处理 Escape |
| U02 标签未绑定 | `packages/ui/src/primitives.tsx:119-124`：`<label htmlFor={htmlFor} className="text-ws-dim">`、`{children}`；`packages/ui/src/settings-page.tsx:131-132`：`<Field label="workstation 目录">` / `<Input value={settings.workstation} onChange={(event) => patch({ ...settings, workstation: event.target.value })} />` | label 与输入框既非包含关系，也无 for/id 对应；hint/error 未关联 |
| U03 Tabs 缺面板关联 | `packages/ui/src/primitives.tsx:202`：`aria-controls={`ws-tabpanel-${item.key}`}`；`packages/ui/src/app/models-page.tsx:40-42`：`<div className="min-h-0 flex-1 overflow-auto">` / `{modelTab === 'base' ? <ComicModels onCurrent={setModelVersion} /> : null}` | 声明的 panel ID 没有对应容器，无法建立标签—面板关系 |
| U04 进度填充缺失 | `packages/ui/src/comic/comic-index.tsx:49`：`<span style={{ width: `${project.panelCount ? (project.generated / project.panelCount) * 100 : 0}%` }} />` | 空 inline span 的 width 不能构成可见填充 |
| U05 错误/加载/空态混淆 | `packages/ui/src/settings-page.tsx:25-26`：`{resource.error ? <PageError>{resource.error}</PageError> : null}` / `!resource.data`；`packages/ui/src/comic/lora-config.tsx:50`：`{!resource.data?.length?<p>还没有组合。打开漫画 → LoRA，选择资产后另存。</p>:null}` | 未加载与失败会被误报为等待或空数据 |
| U06 返回来源可被覆盖 | `packages/ui/src/comic/lora-config.tsx:21`：`sessionStorage.setItem('ws:lora-return',window.location.hash.replace(/^#\/ws/,'')\|\|'/');`；`:48`：`shell.navigate(sessionStorage.getItem('ws:lora-return')\|\|'/comic')`；`:51`：`<LoraConfig value={selected.loras}` | 公共组合编辑复用同组件，可重写会话来源；返回文案缺具体项目 |
| A01 类型门禁缺失 | `package.json:7`：`"build:plugin": "node packages/plugin/scripts/build.mjs"`；`packages/core/src/comic/compile.ts:143`：`mode: "t2i" | "img2img";`，`:168`：`mode,`；`packages/core/src/runners.ts:27`：`type GraphOptions` 从 `"./comfy.ts"` 导入；`packages/core/src/cloud/jobs.ts:122`：`let outputs = null as Awaited<ReturnType<typeof pollPrompt>>["outputs"];` | 实跑 tsc 失败，模式与客户端类型已漂移；源码其余诊断在 runner:312/352、cloud-route:49、host/index:682 |
| A02 异常泄漏调度槽 | `packages/core/src/queue.ts:45`：`if (ticking \|\| activeId) return;`；`:56-57`：`activeId = next.id;` / `void startJob(next);`；`:64`：`const blocker = await gpuBlocker(needOf(job));`；`:76`：`await updateJob`；`:82` 才开始 `try {` | preflight 或写状态失败时不进入 finally，activeId 无法释放，detached rejection 未捕获 |
| A03 卸载未停队列 | `packages/core/src/queue.ts:38-40`：`timer = setInterval(() => { void tick(); }, 1500);`（原文分行）；`packages/plugin/src/host/index.ts:776-778`：`ctx.effect(() => () => {` / `void releaseManaged();`；`:753-754`：`await stopOwnedAll();` / `await reapOwned();` | dispose 没有停止调度或 abort 活动作业，可能卸载后重新启动服务 |
| A04 GPU 所有权分裂 | `packages/core/src/comic/jobs.ts:72`：`g.__comicJobs = { jobs: new Map(), controllers: new Map() };`；`:159`：`const busy = runningJob();`；`packages/core/src/services.ts:302`：`if (rec?.owned && !rec.pinned) await stopService(svc.id);`；`:410`：`const active = listJobs().some((job) => job.status === "queued" \|\| job.status === "running");` | 漫画和通用作业不共用活动集；服务切换/空闲释放不感知漫画的资源占有 |
| A05 图节点碰撞 | `packages/core/src/comic/comfy.ts:122-123`：`loras.forEach((lora, i) => {` / `const id = String(60 + i);`；`:157`：`graph["70"] = { class_type: "LoadImage", inputs: { image: opts.inputImage, upload: "image" } };` | 内存复现11个 LoRA：samplerModel `["70",0]`，positiveClip `["70",1]`，节点70实际为 LoadImage |
| A06 端口不一致 | `packages/core/src/services.ts:47`：`port: configured[svc.id]?.port ?? svc.port,`；`:181`：`"--port", String(svc.port)`；`packages/core/src/comfy.ts:4`：`const COMFY = "http://127.0.0.1:8188";`；`packages/core/src/comic/comfy.ts:26`：`const DEFAULT_URL = "http://127.0.0.1:8188";` | 配置新端口后启动与请求可能分离；services:34 的 url 也仍为旧端口 |
| A07 取消缺远端确认 | `packages/core/src/comic/jobs.ts:119-120`：`reg.controllers.get(id)?.abort();` / `job.status = "cancelled";`；`packages/core/src/comic/comfy.ts:383`：`if (opts?.signal?.aborted) throw new ComfyError("已取消");`；`packages/core/src/comfy.ts:37`：`fetch(`${COMFY}/history/${promptId}`, { signal })` | 本地取消状态先于远端停止确认，fetch abort 也可绕过下轮 interrupt |
| A08 损坏索引拖垮列表 | `packages/core/src/store.ts:24`：`.map((name) => JSON.parse(fs.readFileSync(path.join(jobsDir, name), "utf8")) as Job)` | 一个文件解析异常令整次 listJobs 失败，影响列表、恢复与调度 |
| A09 检查覆盖不足 | `.dependency-cruiser.cjs:13,20,27,38`：`core-not-to-view` / `view-not-to-node` / `view-to-core-type-only` / `no-next-anywhere`；`packages/ui/src/tabs.ts:10`：`['hub', 'jobs', 'script', 'comic', 'dub', 'animate', 'cloud', 'models', 'settings']`；`tests/tabs.test.ts:88`：`state = activateSectionTab(state, 'live2d');`；`package.json:12` test 命令未列 tabs | 边界检查不检查 plugin 两半；陈旧测试未进入默认测试链，实跑4失败 |
| A10 路径变量遮蔽 | `packages/plugin/src/host/index.ts:263`：`const path = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') \|\| '/';`；`:682`：`while (abs.startsWith(root + sep) && !fs.existsSync(abs)) abs = path.dirname(abs);` | 删除产物目录后回退分支调用字符串的 dirname，恢复操作失败 |

## 四、改进清单（按 P0/P1/P2）

P0 表示已证实普遍阻断或不可逆损失；P1 为应在发布前处理的功能/可靠性问题；P2 为后续一致性与健壮性修复。本次没有足够证据判定 P0。

### P0

- 无已证实项。A02 是特定异常窗口下的调度阻断，按 P1 处理；不把尚未实测的宿主崩溃或 GPU 损坏升级成事实。

### P1

1. **修发布门禁（A01）**：改 `package.json`、`packages/plugin/scripts/build.mjs`，构建前显式执行 boundaries 和无输出 tsc；修 `core/src/comic/compile.ts` 的模式类型、`core/src/runners.ts` 的 GraphOptions 来源、`core/src/cloud/jobs.ts` 的 nullable 状态、`plugin/src/host/cloud-route.ts` 的重复 ok，以及 tsc 报出的测试类型。验收：`tsc --noEmit --incremental false` 为0；故意导入不存在类型时发布检查失败；修复后恢复通过。
2. **封闭调度异常窗口（A02）**：改 `packages/core/src/queue.ts`，将 preflight、状态更新与执行包在共同 try/catch/finally，detached Promise 也必须显式接住；恢复过程返回并等待 Promise。验收：gpuBlocker 拒绝、首次 updateJob 拒绝后，当前任务显示错误或可重试，后续任务仍能启动，无 unhandled rejection。
3. **增加 scheduler.dispose（A03）**：改 `packages/core/src/queue.ts`、`packages/plugin/src/host/index.ts`，dispose 停 interval、阻止新 tick、取消/等待运行任务，再释放服务；boot 标记与运行状态归同一实例管理。验收：卸载后等待超过两轮 tick 不会再 spawn；再次加载只有一套调度器。
4. **统一 GPU lease（A04）**：改 `packages/core/src/services.ts`、`queue.ts`、`comic/jobs.ts`、`dub/engine.ts`，用同一租约记录 owner/task/phase；releaseIdle 查租约而非单一任务表。验收：漫画运行时提交念稿/试听，只排队或明确冲突，不停漫画的 ComfyUI；租约在成功、失败、取消、卸载后释放。
5. **消除节点覆盖（A05）**：改 `packages/core/src/comic/comfy.ts`，给动态 LoRA 使用独立节点前缀/分配器，引用由分配结果生成。验收：0/10/11/14 个 LoRA 的 img2img/inpaint 所有边指向正确输出类型，节点不覆盖；11个输入不再将 MODEL 指向 LoadImage。
6. **统一服务地址解析（A06）**：改 `packages/core/src/services.ts`、`comfy.ts`、`comic/comfy.ts`，地址、启动参数、探活及打开链接都从同一 service definition 生成，保留测试注入。验收：将 ComfyUI 改到18188，所有默认请求和打开链接指向18188，不访问8188。
7. **定义取消状态机（A07）**：改 `packages/core/src/comfy.ts`、`comic/comfy.ts`、`comic/jobs.ts`，保留 promptId 与归属，区分 cancelling/cancelled/执行状态未知；fetch abort 路径也进入清理。验收：分别在等待前、history请求中、下载中取消；确认目标任务停止后才终态，不中断无关 ComfyUI 作业。
8. **修打开目录回退（A10）**：改 `packages/plugin/src/host/index.ts`，将 pathname 变量改名或显式导入 dirname，向上回退每一步仍校验根目录边界。验收：输出目录存在、被删、所有候选均不存在三种场景分别打开正确位置或显示可操作错误，不抛 TypeError。
9. **修模态输入与焦点（U01）**：改 `packages/ui/src/primitives.tsx`、`comic/lora-config.tsx`，将首焦点绑定到打开转换，避免关闭回调身份触发重聚焦；统一焦点圈定和返回。验收：连续输入完整搜索词不丢焦点；Tab/Shift+Tab 留在弹窗；Esc关闭后回到触发按钮。
10. **绑定表单语义（U02）**：改 `packages/ui/src/primitives.tsx`、`settings-page.tsx` 及 `cloud/cloud-index.tsx` 的 Field 用法，建立唯一 id/htmlFor、说明及错误关联。验收：点击标签聚焦正确输入；可访问树有名称，错误时包含说明与 invalid 状态。

### P2

1. **隔离坏任务索引（A08）**：改 `packages/core/src/store.ts`，逐文件捕获解析和结构错误，返回可定位诊断，其余任务可读；不要静默覆盖坏文件。验收：放入一个截断 JSON，其余任务仍展示、仍调度，坏文件路径可查。
2. **补边界与行为门禁（A09）**：改 `.dependency-cruiser.cjs`、`package.json`、`tests/tabs.test.ts`，约束 plugin client/host、UI→plugin，更新 live2d/cloud 场景并接入默认检查。验收：在隔离测试环境故意跨半导入会失败；正确依赖通过；切区保留路由的行为测试0失败。
3. **闭合内部 Tabs（U03）**：改 `packages/ui/src/primitives.tsx`、`app/models-page.tsx`、`settings-page.tsx`，通过同一实例前缀提供 TabPanel。验收：每个 aria-controls 指向唯一面板，面板 aria-labelledby 指回标签；方向键/Home/End保持可用。
4. **复用进度组件（U04）**：改 `packages/ui/src/comic/comic-index.tsx`，复用 `shared/ui/page-frame.tsx` Progress。验收：0/50/100% 有明确可见差异，读屏获得名称与数值；不要只保留 title。
5. **分开资源状态（U05）**：改 `packages/ui/src/settings-page.tsx`、`comic/lora-config.tsx`；仅 loading 显示读取，仅成功空数组显示空态，失败显示重试。LoRA资产尚未返回时也不能因 `!asset?.present`（lora-config:33）就断言“文件缺失”。验收：延迟成功、首次500、空数组、保留旧数据刷新失败四种状态不误导。
6. **显式携带返回来源（U06）**：改 `packages/ui/src/comic/lora-config.tsx` 和模型管理路由，来源 project/run/returnTo 进入路由上下文；公共组合编辑不覆盖来源。验收：项目→组合→编辑→返回仍到原项目；直接进入组合页有明确返回目的地，文案与目标一致。

## 五、待追问的硬问题（grill）

以下是从已定位行为引出的产品/生命周期取舍，不能仅凭代码替作者作答。

- **❓ Q1｜插件卸载后，正在生成的任务究竟应继续，还是必须终止？** 当前 interval 与清理并不属于同一生命周期（`queue.ts:38-40`；`plugin/src/host/index.ts:775-778`）；你能接受哪种结果，如何向用户证明？
- **❓ Q2｜是否允许两个 DSH 实例或 CLI 同时操作同一任务目录？** 当前锁是模块 Promise 链和内存变量（`store.ts:43-58`；`queue.ts:9-12`）；如果允许，谁拥有最终写入权和 GPU 租约？
- **❓ Q3｜ComfyUI 是工作站独占，还是允许用户同时在原页面提交任务？** 一条客户端有全局 `/interrupt`，另一条只有本地 abort（`comfy.ts:20-35`；`comic/comfy.ts:383-402`）；“取消”按钮究竟承诺取消哪个 prompt，无法确认时界面该怎样说？
- **❓ Q4｜重启后漫画任务记录消失，是正式接受的数据契约吗？** 注册表只有内存 Map，并在30分钟后清除完成任务（`comic/jobs.ts:65,69-74,88-97`）；作品交付时，谁负责保留本次模型、参数、失败原因和取消证据？
- **❓ Q5｜多条制作流程抢同一 GPU 时，优先级和等待上限是什么？** 通用队列按 createdAt 取第一个，漫画直接 BusyError（`queue.ts:49-51`；`comic/jobs.ts:158-162`）；是严格先来先服务，还是允许试听插队，等待多久需要用户介入？
- **❓ Q6｜端口配置保存后的生效语义是什么？** 启动端口可配置但客户端仍固定（`services.ts:47,181`；`comfy.ts:4`）；是拒绝带活动任务的修改、只对新任务生效，还是重启服务，谁为旧任务的连接负责？
- **❓ Q7｜什么才算可发布：打包成功、类型检查通过，还是宿主中的完整制作闭环？** 当前 build 直接执行 esbuild，tabs 行为测试又未进入默认 test（`package.json:7,12`；`tests/tabs.test.ts:87-89`）；谁拥有发布阻断权，哪条失败证据必须拦住交付？
- **❓ Q8｜你是否把键盘和读屏用户纳入正式验收人群？** 当前 Dialog 宣称 aria-modal，但 label/面板/焦点关联仍有缺口（`primitives.tsx:119-124,202,229-237,252`）；哪些核心流程必须完全不用鼠标走通，验收由谁完成？