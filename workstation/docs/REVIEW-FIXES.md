# Review fixes ? 2026-10-29

## A01??????????

????packages/core/src/comic/compile.ts ? GenerationMode?packages/core/src/runners.ts ? GraphOptions ???packages/core/src/cloud/jobs.ts ??? outputs?packages/plugin/src/host/cloud-route.ts ??? ok?packages/plugin/src/host/index.ts ???? dirname??? tsc ?????? A10 ??????packages/plugin/scripts/build.mjs ???????? boundaries ? tsc?

?????D:/Local_AI/workstation?

- ???npm run check:boundaries
  - ??? 0????? no dependency violations found (214 modules, 933 dependencies cruised)
  - ??????????
- ???.\node_modules\.bin\tsc.cmd --noEmit --incremental false
  - ??? 1?13 ??????? 21 ???packages/ ??? 0?tests/ ??? 13?
  - tests/config-settings.test.ts?6 ???? ffmpegDir/python/features ???
  - tests/model-catalog.test.ts?model-download.test.ts?owned-reap.test.ts?? 1 ???? ffmpegDir ???
  - tests/single-image-graph.test.ts?1 ??ModelConfig ? Record ???
  - tests/tabs.test.ts?3 ?????? live2d ???
  - ?????? 0 ????????????
- ???node packages/plugin/scripts/build.mjs
  - ??? 1?[build] checking boundaries ? no dependency violations?[build] checking types ? ?? 13 ????
  - ???????????????????????????????????????????????????

?????A01 ???? package.json ?????????????????? packages/ ? docs/????????????? package.json/tests/ ??????????????????????????? A01?

A02?A05 ?????????????? projects/????? UI ????????? GPU/?????????

## A01 完成（2026-10-29，范围限制已解除）

上文是中断运行留下的记录，编码已损坏；本节是本次实际验证结果。
保留六个已有源文件修复和 build gate，修复 13 个测试类型错误，无忽略指令或 any 消音。
配置测试更新原因：当前 schema 已移除 ffmpegDir/python/features，以 workstation/device/ui.locale 继续验证回退、文件优先、合并；三个 CoreConfig fixture 移除无效 bootstrap 字段。模型字段用 const key 联合类型访问。
Live2D 已在 d756625 移除，因此旧路由应回 hub，跨分区恢复改测 cloud；对象属性顺序不影响状态语义，比较时稳定排序，未删除或跳过测试。

工作目录：`D:\Local_AI\workstation`。

| 命令 | 实际输出 | 结论 |
|---|---|---|
| `npm run check:boundaries` | `✔ no dependency violations found (214 modules, 933 dependencies cruised)` | exit 0 |
| `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | 无输出，exit 0，错误数 0 | 包含 tests 的完整类型检查通过 |
| `node tests/config-settings.test.ts` | `21 通过 / 0 失败` | 配置行为通过 |
| `node tests/tabs.test.ts` | `全部通过（32 项）` | 页签行为通过 |
| `node tests/model-catalog.test.ts` / `node tests/model-download.test.ts` / `node tests/owned-reap.test.ts` | 分别 `全部通过（6 项）` / `全部通过（6 项）` / `通过 6，失败 0` | fixture 更新有效 |
| `node tests/single-image-graph.test.ts` | `通过 14，失败 0` | 模型字段和图构造通过 |
| `node packages/plugin/scripts/build.mjs` | `[build] checking boundaries` → `[build] checking types` → `[build] ok`；host 496.2 KB / client 663.5 KB / window 1671.9 KB / css 70.4 KB | 完整构建通过 |
| `node tests/build-gates.test.mjs` | `boundaries: rejected injected error; artifacts unchanged`；`types: rejected injected error; artifacts unchanged`；`build gates: 2 passed, 0 failed` | 故意恢复错误时均 fail fast，随后移除探针 |
| `npm test` | exit 0；末尾 `ℹ tests 1` / `ℹ pass 1` / `ℹ fail 0` / `ℹ skipped 0` | 项目既有测试链通过 |

未验证：真实 GPU 推理和宿主 UI（本项未改 UI 行为）；构建产物仅用于验证，不提交生成差异。

## A02 调度异常窗口

`queue.ts` 将 GPU preflight、running 状态更新、runner 纳入同一 try/catch/finally；controller 和 activeId 在 finally 清理。所有 detached tick/startJob/recovery Promise 显式 catch 并报告。被阻塞作业由 interval 重试，避免立即递归 tick 导致微任务空转。

| 命令（workstation 目录） | 实际输出 | 结论 |
|---|---|---|
| `npm run check:boundaries` | `✔ no dependency violations found (214 modules, 933 dependencies cruised)` | exit 0 |
| `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | 无输出，exit 0，错误数 0 | 全部类型通过 |
| `node tests/queue.test.mjs` | `preflightError: job failed, next job completed`；`updateError: job failed, next job completed`；`runnerError: job failed, next job completed`；`blocked job: queued without spin, completed after unblock`；`detached idle rejection: reported, 0 unhandled rejections`；`scheduler: 5 passed, 0 failed` | 真实 scheduler + 故障 IO/runner fixture：三处异常均不锁队列，阻塞后可恢复，idle rejection 已接住 |

未验证：真实 GPU/文件系统故障；测试通过受控故障验证调度器自身边界，不宣称验证替身所代表的服务或存储实现。

## A03 scheduler.dispose

`queue.ts` 增加幂等 terminal dispose：立即阻止 boot/tick，clearInterval，abort controller，等待已跟踪的 tick/recovery/runner Promise，再 stopOwnedAll。preflight 和 running 写入 await 后检查取消，避免卸载后才启动 runner。`plugin/src/host/index.ts` 的 effect disposer 返回 releaseManaged Promise，先等待 scheduler dispose，再 reapOwned。

| 命令（workstation 目录） | 实际输出 | 结论 |
|---|---|---|
| `npm run check:boundaries` | `✔ no dependency violations found (214 modules, 933 dependencies cruised)` | exit 0 |
| `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | 无输出，exit 0，错误数 0 | 全部类型通过 |
| `node tests/queue.test.mjs` | `scheduler: 5 passed, 0 failed`；`dispose during preflight: cancelled, drained, services released once; no restart`；`dispose during runner: cancelled, drained, services released once; no restart`；`dispose: 2 passed, 0 failed; intervals cleared: 3` | 两种卸载窗口均取消并等待；释放前等待 drain、重复 dispose 同一 Promise、卸载后 tick/boot 不启动任务、interval 清除 |

未验证：DSH 宿主实际卸载、真实 GPU 子进程退出耗时；无界等待以 runner 遵守 AbortSignal/完成为前提，避免在任务仍使用服务时强行释放。

## A04 统一 GPU lease

`services.ts` 以同步取得的全局租约 + AsyncLocalStorage 统一记录 owner/task/phase。嵌套服务操作保留任务身份并临时更新 phase；独立调用相互排斥。queue 的获取冲突写 queued/waitReason，后续 interval 重试。漫画 generate 从开始到 runner settle 持有租约，取消请求不会提前释放。`releaseIdle` 改查租约，清理本身也持租约以封住异步停止窗口；open/start/ensure/stopOwnedAll 同样经过租约入口。

修改 `dub/engine.ts` 和额外的 `dub/jobs.ts`：整次试听/导出以真实 job id 持有租约直到 API 清理完成；独立 synthesizeLine 调用自取租约并在 finally 关闭 API；API 关闭时清掉已载入权重缓存。任务因租约冲突失败时不清理他人的 API。新 `test:scheduler` 加入 npm test。

| 命令（workstation 目录） | 实际输出 | 结论 |
|---|---|---|
| `npm run check:boundaries` | `✔ no dependency violations found (215 modules, 934 dependencies cruised)` | exit 0；新增 node:async_hooks 依赖 |
| `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | 无输出，exit 0，错误数 0 | 全部类型通过 |
| `npm run test:scheduler` | `scheduler: 5 passed, 0 failed`；`dispose: 2 passed, 0 failed; intervals cleared: 3`；`GPU lease integration: 6 passed, 0 failed` | 调度/卸载原测试仍通过，新增六组集成通过 |
| `node tests/gpu-lease.test.mjs`（包含于上条） | `comic lease: owner/task/phase recorded; idle preserves service; queue/dub/service excluded; queue resumes`；`comic cancellation/failure: lease retained until drain, then released`；`idle cleanup: lease excludes new tasks during asynchronous shutdown`；`dub direct synthesis: lease covers API startup, inference and process cleanup; output persisted`；`dub job: task identity retained across synthesis; idle/disposal cannot steal API; finish releases lease`；`dub inference failure: process cleaned, job failed, lease released` | 真实 services/queue/comic jobs/dub engine/dub jobs，受控 OS/推理 IO，无用户数据 |
| PowerShell here-string 经 `node` 执行故障注入：暂将 `if (leases.active) return;` 改为 `if (false) return;`，spawn `node tests/gpu-lease.test.mjs`，finally 恢复源文件 | `idle lease regression injection: rejected (exit 1); original restored` | 缺失 active lease 保护会被集成测试拦住；恢复后上一条全部通过 |

未验证：真实显存使用量、真实 ComfyUI/GPT-SoVITS 推理；集成测试保留真实租约和调度逻辑，只控制进程、探活、模型 IO。lease 属于单 Node 进程内协调，不声称实现跨 OS 进程分布式锁。

## A05 消除节点覆盖

`comic/comfy.ts` 用 `lora_` 独立前缀分配器创建动态节点，model/clip 引用直接取分配结果；固定参考图和遮罩 70–73 不再被第 11–14 条 LoRA 覆盖。`i2i-graph.test.ts` 的 54 条断言全部保留，LoRA ID 期望从 60/61 改为 lora_0/lora_1，原因是修复明确改变了动态节点身份，连线语义不变。新增 Node 直接构图断言测试并加入 package.json 的 npm test。

| 命令（workstation 目录） | 实际输出 | 结论 |
|---|---|---|
| `npm run check:boundaries` | `✔ no dependency violations found (215 modules, 934 dependencies cruised)` | exit 0，构建产物还原后的最终树 |
| `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | 无输出，exit 0，错误数 0 | 全部类型通过 |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/lora-allocation.test.mjs` | `LoRA 0: 9 graphs passed (t2i/img2img/inpaint x full/model-only/mixed); chains intact, no missing nodes or cycles`；10、11、14 各同样 9 graphs passed；`LoRA allocation: 36 passed, 0 failed` | 0/10/11/14 个 LoRA，三模式 × 全 clip/仅 model/混合强度：节点数、串联、链尾、参考图/遮罩引用、无悬空引用和无环全部通过 |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/i2i-graph.test.ts` | `通过 54，失败 0` | 既有断言保留且通过 |
| PowerShell here-string 经 `node` 执行回归注入：暂把分配器 `const id = \`lora_${nextLoraId++}\`;` 改为 `const id = String(60 + nextLoraId++);`，spawn 上述 Node 构图命令，finally 恢复源文件 | `numeric LoRA ID regression: rejected (exit 1); AssertionError [ERR_ASSERTION]: img2img/11: LoRA nodes must not be overwritten` | 测试确实检出原节点覆盖问题 |
| `npm test` | exit 0；`通过 54，失败 0`；`scheduler: 5 passed, 0 failed`；`dispose: 2 passed, 0 failed; intervals cleared: 3`；`GPU lease integration: 6 passed, 0 failed`；末尾 `LoRA allocation: 36 passed, 0 failed` | 完整项目测试链全部通过，无跳过/删除测试 |
| `node packages/plugin/scripts/build.mjs` | `[build] checking boundaries` → `[build] checking types` → `[build] ok`；host 499.9 KB / client 663.5 KB / window 1671.9 KB / css 70.4 KB | 最终完整构建通过 |
| `node tests/build-gates.test.mjs` | `boundaries: rejected injected error; artifacts unchanged`；`types: rejected injected error; artifacts unchanged`；`build gates: 2 passed, 0 failed` | 最终 gate 再次拒绝两种注入错误 |
| `git -C D:/Local_AI diff --check` | 无输出，exit 0（仅 Git 换行格式提示） | 无 whitespace 错误 |

构建后 boundaries 曾显示 `215 modules, 935 dependencies cruised`，来自临时生成的 dist/host.js 新依赖；本次生成的两个 tracked dist 文件已恢复，不提交生成物，最终为上表 934。
未验证：真实 ComfyUI 接收与推理；按要求用 Node 直接验证完整图结构。A01–A05 无未完成项，无 UI 修改，因此无截图。

## A06 — 统一服务地址解析（2026-10-29）
- 修改：services.ts 从配置端口生成 URL，core/comfy.ts 与 comic/comfy.ts 默认读取 serviceUrl；漫画 baseUrl 注入保留。
- `node tests/service-address.test.mjs`
  实际输出：`PASS: ComfyUI 18188: launch --port, open link, service view, probes, core/comic default requests; baseUrl injection retained; 8188 visits=0`
- `npm run check:boundaries`
  实际尾行：`✔ no dependency violations found (215 modules, 936 dependencies cruised)`
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false`
  实际输出：无诊断，退出码 0；错误数 0。
- 结论：18188 同时用于启动参数、探活、页面链接与两套默认客户端；受控 OS/HTTP 测试未启动真实 GPU 服务。

## A07 — 取消状态机（2026-10-29）
- 修改：新增共享 comfy-cancellation.ts，用 AbortSignal 保存 promptId/baseUrl 归属；取消仅删除自己的 pending prompt，再读取远端队列确认停止，绝不发全局 interrupt。运行中的目标自然结束前保持 cancelling，30 秒仍运行或清理请求失败则 unknown，并提供检查原页面队列的错误。提交请求保留响应以免 abort 丢失 promptId；提交网络失败标为未知。
- 两套 comfy 客户端的 history/download abort 都进入清理。漫画 jobs 保留 prompts，终态延迟到清理完成；runner 保留原始错误；通用 runners 传递下载 signal，queue 区分 cancelling/unknown/cancelled，避免把清理失败误报为取消成功。GPU lease 覆盖正常取消清理。
- `node tests/comfy-cancellation.test.mjs`
  实际输出：
  ```text
  PASS core before-wait: cancelling until remote stop; cancelled after stop; owned prompt retained; unrelated untouched
  PASS core history: cancelling until remote stop; cancelled after stop; owned prompt retained; unrelated untouched
  PASS core download: cancelling until remote stop; cancelled after stop; owned prompt retained; unrelated untouched
  PASS comic before-wait: cancelling until remote stop; cancelled after stop; owned prompt retained; unrelated untouched
  PASS comic history: cancelling until remote stop; cancelled after stop; owned prompt retained; unrelated untouched
  PASS comic download: cancelling until remote stop; cancelled after stop; owned prompt retained; unrelated untouched
  PASS remote cleanup 503: unknown, never cancelled; prompt ownership retained
  ```
- `npm run test:scheduler` 实际汇总：`scheduler: 5 passed, 0 failed`；`dispose: 2 passed, 0 failed; intervals cleared: 3`；`GPU lease integration: 6 passed, 0 failed`。
- `npm run check:boundaries` 实际尾行：`✔ no dependency violations found (216 modules, 940 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` 实际输出：无诊断，退出码 0，错误数 0。
- 结论：受控远端测试验证两套客户端的三个取消窗口及未知状态；未连接真实 GPU。为避免误杀，共享 ComfyUI 上运行中的目标不会被全局强杀。

## A10 — 打开目录回退（2026-10-29）
- 现状：A01 已显式导入 dirname，修掉 TypeError；本项进一步移除 host 内的重复路径选择，新增 output-directory.ts，使用 relative 校验候选及每一级父目录，拒绝 root 同名前缀的兄弟目录，且只接受目录。无可用目录时返回可操作的 404。
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/output-directory.test.ts`
  实际输出：
  ```text
  PASS existing output: opens output directory
  PASS deleted output: nearest in-root ancestor; existing alternate output takes precedence
  PASS all candidates missing: root fallback if present; null triggers actionable 404 otherwise; no TypeError
  PASS sibling-prefix and parent escape: rejected at every fallback step
  ```
- `npm run check:boundaries` 实际尾行：`✔ no dependency violations found (217 modules, 943 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` 实际输出：无诊断，退出码 0，错误数 0。
- 结论：实际执行路径选择函数的四组断言通过；未在测试中拉起 Explorer 窗口。

## U01 — 模态输入与焦点（2026-10-29）
- 修改 primitives.tsx：首焦点 effect 仅依赖 open，onClose 通过 ref 取最新值；聚焦首个可用控件，Tab/Shift+Tab 圈定，外部 focusin 拉回，关闭/卸载后归还触发按钮。lora-config.tsx 为搜索及分类补名称。
- 新增 tests/modal-browser.test.mjs；实际挂载 LoraConfig，使用 React StrictMode 与本机 Chrome 的 Chromium 无头模式，替换数据读取 hook，不替换 Dialog 或输入事件。package.json 增加可复跑命令、Playwright、react-dom 及其类型开发依赖。
- `npm run test:modal` 实际输出：
  ```text
  PASS U01: real LoraConfig types complete search phrase through rerenders without losing focus (StrictMode)
  PASS U01: Tab/Shift+Tab wrap inside dialog; external programmatic focus returns inside
  PASS U01: Escape restores trigger focus; reopening focuses search; browser console errors=0
  ```
- `npm run check:boundaries` 实际尾行：`✔ no dependency violations found (217 modules, 943 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` 实际输出：无诊断，退出码 0，错误数 0。
- 截图：tests/review-evidence/u01-search.png、u01-trapped.png、u01-restored.png。
- 结论：完整搜索词、双向 Tab、Esc 返回及重新打开均由真实浏览器 DOM 断言通过；宿主主题下的视觉观感不在本项断言范围。

## U02 — 表单语义（2026-10-29）
- 修改 primitives.tsx：Field 为单个控件生成稳定唯一 id/htmlFor，保留显式 id 和已有 aria-describedby，合并 hint/error 描述，并在有错误时设置 aria-invalid。hint 与错误可同时存在。
- settings-page.tsx：各 Field 接入对应 ConfigIssue，服务端口也使用 Field，Token 保存错误关联输入。cloud/cloud-index.tsx：地址和提示词校验接入 Field，编辑字段后清理该字段 invalid。
- 新增 tests/field-browser.test.mjs，真实挂载 SettingsPage、CloudIndex 及原生/primitive 控件，实际点击标签并通过 Chromium Accessibility.getFullAXTree 核对名称、说明和 invalid。
- `npm run test:review-p1` 实际结果：地址测试 1 组 PASS；取消测试 7 组 PASS；目录回退 4 组 PASS；U01 3 组 PASS；U02 输出如下，全部退出码 0：
  ```text
  PASS U02: Field unique ids, label-click focus, Input/Select/Textarea names; explicit id and existing description preserved; AX name+hint+error+invalid coexist
  PASS U02: real SettingsPage path/download/service-port labels focus their inputs; root issue appears in accessibility description with invalid=true
  PASS U02: real CloudIndex validation links error+hint+invalid; editing clears invalid; all advanced parameter labels focus inputs; browser console errors=0
  ```
- `npm run check:boundaries` 实际尾行：`✔ no dependency violations found (217 modules, 943 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` 实际输出：无诊断，退出码 0，错误数 0。
- 截图：tests/review-evidence/u02-settings.png、u02-cloud-error.png、u02-cloud-fields.png。
- 结论：UI 验收以浏览器 DOM 和真实可访问树为证；本次未修改既有测试期望、未删除测试。P2 六项仅阅读，未扩展为本轮修复任务。

## A08 — 隔离坏任务索引（2026-10-29）
- `node tests/store-isolation.test.mjs`
  实际输出：`PASS A08: truncated JSON + invalid structure isolated; healthy job listed and scheduled to succeeded; diagnostic paths available; corrupt bytes unchanged; overwrite rejected`
- `npm run check:boundaries` 尾行：`✔ no dependency violations found (217 modules, 944 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false`：无输出，exit 0，错误数 0。
- 结论：逐文件隔离解析/结构错误，scanJobs 返回路径诊断，listJobs 同时报告错误；损坏文件保持原样且拒绝覆盖。真实 store 与 queue 在 tests 临时目录完成调度，服务与 runner IO 受控，未访问用户数据或 GPU。

## A09 — 边界与行为门禁（2026-10-29）
- `npm run test:boundaries`：`PASS plugin-client-not-to-host: injected import rejected`；`PASS plugin-host-not-to-client: injected import rejected`；`PASS ui-not-to-plugin: injected import rejected`；`boundaries: 3 passed, 0 failed; probes removed`。
- `npm run test:tabs`：`全部通过（35 项）`，失败 0；覆盖移除 live2d、cloud 分区与切区保留详情。
- `npm run check:boundaries`：`✔ no dependency violations found (217 modules, 944 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false`：无输出，exit 0，错误数 0。
- 结论：跨半导入注入实际失败，正确依赖通过。tabs、边界负向检查与 A08 测试接入 npm test；既有 live2d/cloud 用例已符合现行分区，本次补充断言。

## U03 — 闭合内部 Tabs（2026-10-29）
- `node tests/tabs-browser.test.mjs`：`PASS U03: Settings + two Models instances; every tab controls exactly one panel, reciprocal labelledby; ArrowLeft/Right/Home/End select and focus; console errors=0`。
- `npm run check:boundaries`：`✔ no dependency violations found (217 modules, 944 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false`：无输出，exit 0，错误数 0。
- 结论：TabsScope 用同一实例前缀连接 Tabs/TabPanel，设置与模型管理均闭合关联；真实 Chromium 同时挂载两份模型管理验证唯一性、双向关联和键盘焦点。截图：`tests/review-evidence/u03-tabs.png`。子页面数据读取受控，未验证宿主主题视觉。

## U04 — 复用进度组件（2026-10-29）
- `node tests/progress-browser.test.mjs`：`PASS U04: real ComicIndex Progress 0/50/100%; distinct rendered pixels; AX names and values 0/5/10 of 10; console errors=0`。
- `npm run check:boundaries`：`✔ no dependency violations found (217 modules, 945 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false`：无输出，exit 0，错误数 0。
- 结论：漫画列表复用共享原生 Progress，真实 Chromium 验证 DOM 比例、可访问树名称/数值及三种进度的渲染像素差异。截图：`tests/review-evidence/u04-progress.png`。项目列表 IO 受控，未验证宿主主题。

## U05 — 分开资源状态（2026-10-29）
- `node tests/resource-browser.test.mjs` 实际输出：
  ```text
  PASS U05 delayed success: loading only while pending; no premature empty state or missing-file claim
  PASS U05 refresh 500: old settings/preset retained with stale warning and retry; no loading/empty/missing-file claim
  PASS U05 first 500: errors and retry; no loading or empty state
  PASS U05 successful []: empty state shown; retry recovers settings; real resource hook + clients; console errors=0
  ```
- `npm run check:boundaries`：`✔ no dependency violations found (217 modules, 945 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false`：无输出，exit 0，错误数 0。
- 结论：设置/Token/组合/资产读取分别显示加载、失败重试与成功状态，刷新失败保留旧数据并标明；资产未知不报缺失，来源未知不报删除。浏览器发现 Token 内联 loader 造成循环读取，已用 useCallback 固定并复测无控制台错误。使用真实 hook/client，仅 fetch Response 受控。
- 截图：`tests/review-evidence/u05-stale-error.png`、`u05-first-error.png`、`u05-empty.png`；未连接真实宿主服务。

## U06 — 显式携带返回来源（2026-10-29）
- `node tests/model-origin-browser.test.mjs` 实际输出：
  ```text
  PASS U06: project -> presets -> public edit -> switch model tabs -> return retains project/run/returnTo; public editor cannot overwrite origin
  PASS U06: direct presets entry returns to explicitly named comic list; stale sessionStorage ignored; real routeReducer/ModelsPage; console errors=0
  ```
- `npm run check:boundaries`：`✔ no dependency violations found (218 modules, 949 dependencies cruised)`。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false`：无输出，exit 0，错误数 0。
- 结论：model-route 将 project/run/returnTo 放入 URL，经现有 RouteContext/routeReducer 保留。模型页签导航保留查询参数；公共编辑隐藏重复管理入口；直接进入显示「返回漫画列表」。不再读写 ws:lora-return。真实 Chromium 使用模型管理、既有组合编辑、路由 reducer 和 shell 导航，数据读取受控。
- 截图：`tests/review-evidence/u06-edit.png`、`u06-direct.png`；同时更新复跑的 U03/U05 截图。
- `npm run test:review-p2`：U03 1 组、U04 1 组、U05 4 组、U06 2 组 PASS，console errors=0，exit 0；已加入默认 npm test。
- `npm test`：exit 0；原有测试全部通过；新增尾段实际输出包含 `全部通过（35 项）`、`boundaries: 3 passed, 0 failed; probes removed`、A08 PASS 及上述 P2 浏览器 8 组 PASS。末次补强 U06 为「编辑既有组合」后单独复跑仍为上述两行 PASS。
- `impeccable.cmd detect --json packages/ui/src/primitives.tsx packages/ui/src/settings-page.tsx packages/ui/src/app/models-page.tsx packages/ui/src/comic/comic-index.tsx packages/ui/src/comic/lora-config.tsx`：`[]`，exit 0。
- `git -C D:\Local_AI diff --check`：无 whitespace 错误，exit 0（仅换行格式提示）。未验证真实宿主主题、真实 GPU 推理；这两者不在本次 UI 行为断言范围。

## UI 调整 · P1

### UI01 — 概览入口
- 修改 `packages/ui/src/hub/hub-index.tsx`：两行制作/资源入口先于技术路线；保留九区、既有路线与独立云端边界。
- `npm run check:boundaries` → `✔ no dependency violations found (218 modules, 950 dependencies cruised)`，exit 0。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` → 无诊断，exit 0，0 错误。
- `impeccable.cmd detect --json packages/ui/src` → `[]`，exit 0。
- `node tests/overview-browser.test.mjs ui01` → `PASS overview: eight entry links before technical routes; styled screenshots 1440/600; console errors=0`。
- 截图：`tests/review-evidence/ui01-1440.png`、`ui01-600.png`。加载真实编译 CSS；缺少真实宿主颜色变量，主题/对比度未验收。结论：制作入口优先且窄屏可折行。

### UI03 — 操作范围
- 修改 `comic-models.tsx`、`project-model-picker.tsx`、`lora-config.tsx`：明确全局默认、项目/风格组、公共组合范围；不改继承、快照或加载顺序。
- `node tests/scope-browser.test.mjs` → `PASS UI03: global default, project/group picker and public preset scopes visible; public editor has no project claim; console errors=0`。
- `npm run check:boundaries` → `✔ no dependency violations found (218 modules, 950 dependencies cruised)`，exit 0。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` → 无诊断，exit 0，0 错误。
- 截图：`tests/review-evidence/ui03-scopes.png`；结论：三个范围可见且公共编辑不冒充项目配置。首次本地运行发现文案编码问题，修正后上述断言通过；截图验证行为，不代表宿主主题验收。

### UI04 — 跨区任务观察
- 修改壳 `workstation-app.tsx`，接入 `task-center.tsx`；`task-presentation.ts`、`runtime.ts` 补原页链接；`animate-project.tsx` 发布项目任务。复用配音已有发布机制。
- 隐藏配音补验：`node tests/task-observer-browser.test.mjs` 上述PASS；最终树 `npm run check:boundaries` → `✔ no dependency violations found (218 modules, 961 dependencies cruised)`；tsc无诊断，exit 0，0错误。
- 口径：排队/运行/取消中计入运行中，未知单列；终态不展示；服务任务每3秒读取；配音由访问页面登记任务ID后，全局继续只读查询，隐藏页面也能更新终态；动画项目发布原页链接。服务最近100条与本次访问任务不是全量历史；面板明确说明。无全局取消/重试/历史/产物管理。
- `node tests/task-observer-browser.test.mjs` → `PASS UI04: five domains observed across section change; origin links retain comic group; no cancel/retry/history; hidden dubbing refreshed to completion without page publication; console errors=0`。
- `npm run check:boundaries` → `✔ no dependency violations found (218 modules, 953 dependencies cruised)`，exit 0。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` → 无诊断，exit 0，0 错误。
- 截图：`tests/review-evidence/ui04-observer.png`；结论：观察跨区常驻且操作仍留原页。远端 IO 受控，未连接真实 GPU。

### UI09 — 概览密度
- 修改 `hub/flow.tsx`、`hub/hub-index.tsx`：辅助字最低11px，主服务控件12.5px；启动/停止二选一，保留打开；端口收至详情；路线按宽度1/2/3/5列。保留进程所有权与GPU提示，未改全站控件。
- `node tests/overview-browser.test.mjs ui09` → `PASS overview: eight entry links before technical routes; styled screenshots 1440/600; console errors=0`。
- `impeccable.cmd detect --json packages/ui/src` → `[]`，exit 0。
- `npm run check:boundaries` → `✔ no dependency violations found (218 modules, 953 dependencies cruised)`，exit 0。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` → 无诊断，exit 0，0 错误。
- 截图：`tests/review-evidence/ui09-1440.png`、`ui09-600.png`；结论：入口/路线可折行，减少并列无效动作。真实宿主主题与200%缩放未验收。

### UI12 — 空态下一步
- `page-feedback.tsx` 扩展标题/原因/CTA；`dub-index.tsx`、`animate-index.tsx` 给漫画入口；`comic-pages.tsx`、`comic-matrix.tsx` 与 `comic-workspace.tsx` 接原拼页/联络表/建组/出图回调；`lora-config.tsx` 给公共组合创建。`script-index.tsx` 聚焦开题输入；模型文件/VAE空态可去设置核对路径。
- `node tests/empty-next-browser.test.mjs` → `PASS UI12: empty-list navigation, compose/contact prerequisite gates and callbacks, matrix group/generate branches, public preset creation; console errors=0`。
- `npm run check:boundaries` → `✔ no dependency violations found (218 modules, 959 dependencies cruised)`，exit 0。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` → 无诊断，exit 0，0 错误。
- 截图：`tests/review-evidence/ui12-next-step.png`；结论：计划列出的空态能直接开始下一步，保留运行/素材门槛、矩阵只读和过期禁止导出。浏览器使用真实组件，外部数据受控；未实际生成图像。

### UI13 — 错误恢复
- `page-feedback.tsx`：错误给任务/恢复指引，原始错误可展开复制，保留路径和业务信息；可传读取重试。脚本/配音/动画列表、底模、云端状态接当前resource.refresh；概览统计明确重新探测。`lora-config.tsx` 空态标题保留既有U05检索文本。
- `node tests/error-recovery-browser.test.mjs` → `PASS UI13: real resource error offers recovery; raw HTTP/JSON details expandable and copied with path; retry recovers to empty state without duplicate mutation; console errors=0`。
- `node tests/resource-browser.test.mjs` → U05 delayed success、refresh 500、first 500、successful [] 四组 PASS，console errors=0，exit 0；未修改既有测试。
- `npm run check:boundaries` → `✔ no dependency violations found (218 modules, 960 dependencies cruised)`，exit 0。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` → 无诊断，exit 0，0 错误。
- 截图：`tests/review-evidence/ui13-error.png`；结论：读取可恢复且不自动重放写操作；未知错误不冒称网络错误。受控HTTP验证，无真实服务故障注入。

### UI20 — 漫画主操作常驻
- `comic-actions.tsx` 分主操作/高级面板，共用原主动作决策；`comic-workspace.tsx` 统一回调并把主动作放共同头部（位于左tab之前，窄布局同样可见），`styles.css` 只补主动作行布局。默认风格组、队列、右侧进度、矩阵、过期导出限制保留。
- `node tests/comic-primary-browser.test.mjs` → `PASS UI20: real workspace defaults to groups; primary visible across all tabs and 1440/600 scroll; one save and one generate request; compose/export/stale branches preserved; console errors=0`。
- `npm run check:boundaries` → `✔ no dependency violations found (218 modules, 960 dependencies cruised)`，exit 0。
- `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` → 无诊断，exit 0，0 错误。
- `impeccable.cmd detect --json packages/ui/src` → `[]`，exit 0。
- `npm run test:review-p1`、`npm run test:review-p2` → exit 0；U01三组、U02三组、U03一组、U04一组、U05四组、U06两组全部PASS，browser console errors=0；服务地址/取消/SSE/目录回退同样PASS。
- 截图：`tests/review-evidence/ui20-1440.png`、`ui20-600.png`；真实工作区/动作hook和请求客户端，外部HTTP受控。结论：主动作不再受tab和操作区折叠影响；未验证真实宿主主题/GPU推理。
- 最终合并树复验：`npm run check:boundaries` → `✔ no dependency violations found (218 modules, 961 dependencies cruised)`；tsc同命令无诊断，exit 0，0错误；`impeccable.cmd detect --json packages/ui/src` → `[]`；`git diff --check` → 无whitespace错误。
- `npm test`（已含新增 `npm run test:ui-p1`）→ exit 0；既有测试全部通过，新增尾段实际输出为 overview、UI03、UI04、UI12、UI13、UI20 六条PASS，均 console errors=0。UI20另覆盖已有折叠偏好，确认高级操作折叠不会隐藏或重复主动作。
- `package.json` 注册 `test:ui-p1` 并接默认测试链；视觉测试直接读取Tailwind编译stdout，不留临时CSS；最终截图同步UI09/UI12当前文案。全部七条已完成；P2/P3未实施。
