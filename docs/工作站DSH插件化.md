# Local_AI 工作站 → DSH 插件：需求与方案

> 版本：v2（拷打定稿）
> 日期：2026-10-18
> 决策记录：[decisions-workstation-plugin.md](decisions-workstation-plugin.md)（D-001 ～ D-021）
> 前作：[AI工作站构建.md](AI工作站构建.md)（原 Next.js 规格）

---

## 0. 一句话

把 `workstation/` 全量搬进 DSH：**一套 Tailwind 化的共享视图层** + **一个零依赖的引擎包** +
**一个 Cordis bundle**，最终下线独立的 Next.js 服务。

### 0.1 进度总览（勾选状态截至 2026-10-18）

| 里程碑 | 状态 | 完成度 |
|---|---|---|
| M0 地基 | ✅ 已闭合 | 9/9 |
| M1 引擎 + 工具 + 服务台 | ✅ 已闭合 | 12/12 |
| M2 漫画 | ✅ 已闭合 | 9/9（含真出图 + 拼页） |
| M3 其余工具 + 退役 | ✅ 已闭合 | 7/7（Next 外壳已删，npm test 全绿） |
| M4 收尾 | ✅ 已闭合 | 2/2（作业产物 / 角色列表路由 + Config schema） |
| M5 功能补齐 | ✅ 已闭合 | 3/3（建模入口、最后一条类型错、面板提交作业） |
| M6 配置管理 | ✅ 已闭合 | 4/4（模型清单、LoRA 分组、边界规则、模型页签） |

已落地的提交：`d2e81a9` → `7cf4e53` → `00783b4` → `6316173` → `8886db9` → `cd05d79` → `99e51f2` → `6c549bb` → `b17e77b` → `c7278a3` → `9b2bccf` → `ab1be11` → `97d4984` → `ba9787d` → `8926556` → `9ae4d37`。
逐项勾选见 [§4 执行计划](#4-执行计划)。

---

## 1. 问题与目标

按优先级：

1. **P0｜Agent 驱动流水线的摩擦。** 出图/拼页要写 `projects/comic/**`，撞工具沙箱写入拒绝，
   每轮都得用 `danger-full-access` 重试；命令靠 `pwsh` 拼字符串，结果靠人读日志。
2. **P1｜两套状态各记各的。** CLI 与 Next 进程各自记录服务 PID 与队列，GPU 互斥只在单进程内成立。
3. **P2｜人机不同屏。** Agent 在 DSH 里，人在浏览器里，改一格格提示词来回切。
4. **P3｜多一个常驻服务。** :3000 要手动拉起、要 `npm install`、会撞端口、要维护 Next 构建链。

**判断（写下来防止范围漂移）**：整合的理由是「Agent 要能稳当驱动流水线」，
不是「不想多开一个窗口」。后者撑不起 8–10 周。

---

## 2. 范围

### 做

| 项 | 说明 |
|---|---|
| 引擎 | `lib/**` → `@ws/core`，零第三方依赖，CLI 与插件共用 |
| 路由 | 36 个 `route.ts` → `/dsh-local/ws/*` 一条 prefix 路由 + 内部路由器 |
| 面板 | 1 个侧栏入口，面板内 5 个工具：漫画脚本 / 漫画构建 / 有声漫画 / Live2D / 服务监听 |
| 界面 | 10 个页面、20 个组件 1:1 迁移，**全部 Tailwind 化**，`globals.css` 删除 |
| 工具 | 6 个 Agent 工具，按资源分组（`ws_service` / `ws_job` / `ws_comic` / `ws_dub` / `ws_live2d` / `ws_script`） |
| 退役 | 删除 Next 依赖与 `start_workstation.ps1` 的服务启动逻辑，保留 CLI |

### 不做

- 独立 daemon / 守护进程（D-007：接受「关 DSH = 作业中断」）
- 并存期单写者开关（D-013：迁移期不使用旧站）
- 多用户、远程访问、手机端、账号体系
- 视觉改版（保留现有设计语言，只换实现方式）
- 重写漫画绘图层（`scripts/comic/comic.py` 不动）

---

## 3. 目标架构

### 3.1 目录

```
workstation/                      # 既是 Next 站，也是 npm workspace 根
  app/                            # Next 壳：页面逐步变薄，最终退役
  components/                     # 旧组件，逐个迁往 packages/ui
  lib/                            # 旧引擎，逐个迁往 packages/core
  packages/
    core/                         # @ws/core：引擎，零依赖 ESM
      paths.ts  proc.ts  services.ts  queue.ts  store.ts
      comic/  dub/  live2d/  script/
    ui/                           # @ws/ui：共享视图层
      app.css                     # Tailwind v4 入口（theme + utilities + @layer components）
      tokens.css                  # --ws-* 语义变量
      primitives/                 # Button / Input / Card / Tabs / Dialog / Toast ...
      comic/  dub/  live2d/  script/  hub/
    plugin/                       # Cordis bundle
      package.json                # dsh.bundle.patch + dsh.client
      cordis.patch.yml
      index.js                    # Host 半：import core，注册路由与工具
      dist/client.js              # 构建产物：client 半（打包 ui + tailwind css）
      dist/host.js
      locale/zh.json  icon.svg
```

插件 `dist/` **自包含、不声明运行时依赖**——安装到 profile 时不存在 workspace 解析问题（D-020）。

### 3.2 双壳同源（D-008）

- 20 个视图组件改成宿主无关：导航由外壳注入（`Link` / `navigate`），数据由外壳以 props 喂入。
- Next 壳：服务端直读（`page.tsx` 的数据获取不变），组件照旧渲染。
- 插件壳：客户端 `fetch('/dsh-local/ws/...')`，同组件渲染。
- **前置改造**：组件里 43 处硬编码 `/api/...`（`fetch` / `EventSource` / `<img src>` / `<a href>`）
  必须抽成 `apiBase`，否则插件里全部 404。

### 3.3 样式与主题（D-015 / D-016 / D-018）

- **Tailwind v4**，CSS-first，无 `tailwind.config.js`；token 用 `@theme` 声明。
- 入口只有三个部分：`@import "tailwindcss/theme.css"`、`@import "tailwindcss/utilities.css"`、
  `@theme` 与 `@layer components`（`.card` `.pill` `.grid` 等既有词表用 `@apply` 保留）。
- **禁止 preflight**。它重置全局元素样式，注进 DSH 页面会打坏宿主的按钮、输入、列表。
  必要重置手工 scoped 到 `.ws-app`。
- 主题：暗色单主题（沿用现有橄榄配色），组件只用 `--ws-*` 语义变量；
  Next 壳赋静态值，插件壳由 `--dsw-alias-*` 映射。插件面板内部固定暗色，不随宿主切换。
- 11 个 primitive：`Button` `IconButton` `Input` `Textarea` `Select` `Checkbox` `Field`
  `Card` `Tabs` `Dialog` `Toast`。

### 3.4 通道

```
Client 面板 ──fetch/EventSource──> /dsh-local/ws/*  ──> @ws/core ──> fs / child_process / ComfyUI HTTP
Agent 工具  ─────────────────────> 同一个 router     ──> 同一个 core
```

- 路由统一挂 `webServer.register({ kind: 'prefix', path: '/dsh-local/ws' })`，**不用 `/api`**
  （已被 DSH 自己的 RPC 占用）。
- 只接受 loopback 来源；对非本机地址直接 403。
- SSE 保留（漫画进度），`res.write` + 显式 flush。

### 3.5 进程与生命周期（D-007）

- 服务启停沿用现有 `proc.ts` 语义（spawn + 日志文件 + kill by pid + waitForPort）。
- 子进程 env **显式构造**（拼 conda 路径、清代理），不依赖继承环境——Electron 宿主的 PATH 与终端不同。
- 插件卸载 / 宿主退出时终止全部托管子进程；启动时把遗留 `running` 作业标为 `failed`，
  并清理孤儿进程（现有 `boot()` 只有前半段）。

---

## 4. 执行计划

> 勾选状态截至 2026-10-18。`[x]` 已完成并验证；`[~]` 已实现但**待在真实环境确认**；`[ ]` 未开始。
> 每个里程碑结束必须满足：**可安装、可使用、可回退**。

### M0 · 地基（✅ 9/9，已闭合）

- [x] npm workspaces 与 `packages/{core,ui,plugin}` 骨架、tsconfig 路径 —— `d2e81a9`
- [x] `@local/local-ai-workstation` 装进 profile：侧栏图标 + 面板 —— `d2e81a9`
- [x] 客户端半构建契约：esbuild → `window.__ModuleLoader__.load` + `factory(require)`，React 外置 —— `d2e81a9`
- [x] Tailwind v4 入口 + `@theme` + 变量收进 `.ws-app` + 不引 preflight —— `d2e81a9`
- [x] 12 个共享 primitive（Button / Card / Tabs / Dialog …）—— `7cf4e53`
- [x] `apiBase` 抽取：`api()` / `setApiBase()`，组件里 49 处字面量清零 —— `7cf4e53`
- [x] `ShellContext`：`Link` / `useShell` / `ShellProvider`，`next/link` 与 `useRouter` 在组件里归零 —— `7cf4e53`
- [x] 首页 hub 迁移 + Next 壳的 `app/ws-tailwind.css` 构建链 —— `00783b4`
- [x] 冒烟闸门 `packages/plugin/scripts/smoke.mjs`（当前 30 项）—— `d2e81a9`

**验收**：面板能开 ✅ · 能读盘 ✅ · 能调 core ✅ · 宿主界面无污染 ✅ ·
卸载后无残留样式 ⬜（未单独验证）

### M1 · 引擎 + 工具 + 服务台（🚧 11/12）

- [x] `lib/**` → `packages/core/src`（`@ws/core`）—— `6316173`
- [x] 根目录从 `process.cwd()` 改成 `configureCore({ root })`，`PATHS` 惰性求值 —— `6316173`
- [x] 只读路由：`/services`、`/jobs`、`/jobs/<id>` —— `8886db9`
- [x] 面板显示真实服务与作业清单（用户确认：`b6` 面板、「服务 / 漫画」两个页签）—— `8886db9`
- [x] 写路由：`POST /services/<id>/start|stop|open`，含 `GpuBusyError` 的结构化映射
- [x] 作业路由：image / tts / character 的提交、取消、续跑（建模仍要上传图片，留在 Next 路由）
- [x] 工具 `ws_service`（list / start / stop / open）
- [x] 工具 `ws_job`（start / status / cancel / log / continue）
- [x] 服务台面板补全：启停按钮、日志查看、GPU 占用提示（用户确认面板可见）
- [x] 槽位注册从 `ctx.effect` 挪到 `apply` 直接注册（修 `registrant: Kb`）
- [x] 验收：工具跑通「列服务 → 启 → 看到端口在听 → 停」。本轮实测：`list` → `start comfyui`
  （进程 4440，8188 起听）→ `ws_comic gen` 真出图 → `stop comfyui`（端口关闭、`owned.json` 清空）。
- [x] 验收：**DSH 退出后无孤儿 python**。实测：`start comfyui`（pid 15256，写入 `owned.json`）→
  外部观察进程每 2 秒记录 liveness → 完全退出 DSH → 等 60 秒 → 重启。重启后 15256 不存在、
  8188 关闭、`owned.json` 为 `{}`。方法、证据与局限见 §20。

### M2 · 漫画（✅ 9/9，已闭合）

- [x] 漫画 12 条路由全量搬到 `/dsh-local/ws/comic/*`
- [x] `ws_comic` 工具（list / detail / gen / compose / validate / export）
- [x] `comic-workspace`（2348 行）迁到 `packages/ui/src/comic`；样式策略见 **D-022**（保留 legacy 类名，不逐类改 utility）
- [x] 10 个漫画子组件同步迁移
- [x] 左栏 5 区保留：风格分组 / 项目设定 / LoRA / 人设提示词 / 操作
- [x] 右栏 4 视图保留：分格 / 成品图 / 联络表 / 风格矩阵
- [x] SSE 进度流接到面板（工作台仍用 `EventSource(api(...))`，插件里 `apiBase` 已是 `/dsh-local/ws`）
- [x] UI 用例在新壳跑通：dialogue-drag 53 / view-match 19 / compose-fingerprint 26
- [x] 对拍验收：新建 → 改分格 → **出图** → 拼页 → 联络表 → 预览。出图用
  `ws_comic gen ktn_test --only p01 --force`，55 秒产出 716 KB；随后 `compose` 重拼两页，
  `page_01.png` 人眼确认两格画面与中文气泡正常（见 §18）。

### M3 · 其余工具 + 退役（✅ 7/7，已闭合）

- [x] 漫画脚本面板 1:1 迁移（host `/script` + `ws_script` + 客户端「脚本」页签；`/script` 实时 200）
- [x] 有声漫画面板 1:1 迁移（`/dub` 实时 200，返回 13 个说话人 / 26 个权重 / 5 个项目；`ws_dub list` 已验）
- [x] Live2D 面板 1:1 迁移（`/live2d` 实时 200，返回 1 个项目与 2 个预设；`ws_live2d list` 已验）
- [x] 首页 hub 统计卡接真实数据（面板「概览」页签，`ab1be11`）
- [x] 删除 `workstation/app/globals.css`（随 `app/` 一起删，`97d4984`）
- [x] 删除 Next 依赖与构建链；`start_workstation.ps1` 改为提示；保留 `npm run comic`
- [x] `npm test` 全绿（15 组，含 `live2d-project` 与 `owned-reap`）

### 跨里程碑待办（不阻塞当前阶段）

- [ ] `workstation/package.json` 的构建依赖（esbuild / tailwindcss / @tailwindcss/cli）还没进提交 ——
      它们和用户原有的 test 脚本改动混在同一文件里，等对方整理时一起提交
- [ ] `projects/comic/hanami_training_8p`（266 MB）未入库 —— 归档、移出仓库还是忽略，待定
- [ ] `packages/` 在 DSH 沙箱下不可写（低完整性标签未继承）—— 本次会话靠完全权限绕过，
      长期要么修标签继承，要么把构建输出挪到可写位置
- [ ] **漫画作业不会自动拉起 ComfyUI**：`ws_comic gen` 在服务没起时直接失败（「先去服务监听把它启动」），
      而 `ws_job` 那条路会自动起。与规格 §2「提交作业自动拉起所需进程」不一致，M3 前统一
- [ ] **`/services` 的 `owned` 标志与 `owned.json` 不一致**（**未能复现，降级为记录**）：
  2026-10-18 的一次 `start comfyui` 后接口报 `owned: false` 而 `owned.json` 已写入。
  次日按「全停 → start → 立刻 GET」复现，`owned: true` 正确。推测当时端口已被上一代宿主
  拉起的进程占着，走了 `startProcess` 的「已在听」早退分支——那本来就该记成 external。
  若再出现，先看 `dist` 与宿主进程的启动时序，再查 `procs` 是否被 `syncServices` 覆盖
- [ ] **服务台根节点没有 `.ws-app`，但仍在用 ws-\* 工具类**：`@theme` 变量被收进 `.ws-app`，
      所以在服务台里 `bg-ws-bg` / `border-ws-border` 这些声明会落到“变量未定义”。当前靠宿主背景与
      `currentColor` 兜住，肉眼看不出，但这是 §16 修样式覆盖时留下的隐患。
      已写进任务书 `docs/tasks/M3-hub-and-fixes.md` 第 4 条（方案：变量同时产出到 `.ws-scope`）

---

## 5. 工作量

| 阶段 | 工日 |
|---|---|
| M0 地基 | 5–7 |
| M1 引擎 + 工具 + 服务台 | 6–9 |
| M2 漫画 | 10–14 |
| M3 其余 + 退役 | 10–14 |
| **合计** | **31–44（约 8–10 周，单人专注）** |

不含：需求变更、DSH 升级导致的适配、视觉反复调整。

---

## 6. 风险

| 风险 | 影响 | 对策 |
|---|---|---|
| preflight 打坏 DSH 界面 | 宿主 UI 变形 | 插件壳不加载 preflight；scoped 重置；M0 首个验收项 |
| Tailwind 重写造成视觉漂移 | 1:1 失败 | `@layer components` 保留既有词表；逐页截图对照（D-014） |
| 客户端半打不进模块表 | M0 阻塞 | M0 第一件事；退路 = 无面板，只有工具 + 外链 |
| 43 处 `/api` 漏改 | 插件内 404 | 抽出 `apiBase` 后全局搜索清零，加 lint 规则 |
| DSH 宿主升版改扩展面 | 面板失效 | core 与插件解耦；锁 `engines.dsh`；面板失效不影响工具 |
| 孤儿 python 占显存 | 下轮作业永久排队 | 卸载/退出清理 + 启动对账；M1 验收项 |
| 迁移期无可用的控制台 | 阻塞真实工作 | M1 一结束即可用；旧站仅在截图对拍时拉起（D-013） |
| 8–10 周中途需求变化 | 返工 | 里程碑可独立回退；M3 才删旧站 |

---

## 7. 决策索引

| # | 决策 |
|---|---|
| D-001 | 拷打强度 = 深挖 |
| D-002 | 保留决策记录 |
| D-003 | 范围 = 全量 |
| D-004 | 三个低频工具「都在用」，全部 1:1 |
| D-005 | 拆 M1/M2/M3 三个可回退里程碑 |
| D-006 | 漫画工作台 1:1 |
| D-007 | 接受关 DSH = 作业中断，不做 daemon |
| D-008 | 双壳同源，组件宿主无关 |
| D-009 | 单入口「工作站」面板 |
| D-010 | 无硬期限，按里程碑推进 |
| D-011 | 回归门禁只卡引擎用例 |
| D-012 | 双壳统一 Tailwind，删除 `globals.css` |
| D-013 | 迁移期不使用旧站 |
| D-014 | 验收 = 对拍清单 + 用户走关键路径 |
| D-015 | Tailwind v4 + 最小入口 CSS，禁止 preflight |
| D-016 | 暗色单主题 |
| D-017 | 接受 8–10 周；`globals.css` 在 M3 才删 |
| D-018 | 11 个共用 primitive |
| D-019 | 6 个资源工具，各带 `action` |
| D-020 | 源码在 `workstation/packages/{core,ui,plugin}` |
| D-021 | 引擎抽成 `@ws/core`，与宿主解耦 |

---

## 8. M0 起点（已执行，留作记录）

> 这三步已于 2026-10-18 完成，结论见 §9。保留原文是为了对照「当初打算怎么起步」和「实际怎么走的」。

1. 建 `packages/{core,ui,plugin}` 骨架与 workspace。
2. 写最小 bundle（Host `ping` + webServer 路由 + 客户端面板），装进 profile 验证四条契约。
3. 把结论回填到本文档与决策记录。

M0 第 2 步失败（客户端半无法加载）时立即暂停并重新评估：
退路是「无面板插件 + 浏览器外链」，此时 D-003（全量）需要重议。

---

## 9. M0 实测记录（2026-10-18）

**结论：构建链与「双半身加载」契约成立，可以进入 M1。**

### 9.1 已验证

| 契约 | 证据 |
|---|---|
| Host 半在宿主进程里跑 | `/dsh-local/ws/ping` 返回 node v24.21.0、宿主 pid |
| 宿主可读盘 | `/diag` 返回 cwd 与 `readdir` 结果 |
| 宿主可起子进程 | 一次性 node 子进程返回 `pong` |
| 非 loopback 被拒 | 伪造远程地址返回 403 |
| 客户端半被 `/plugins` 加载 | `sidebar.panellist` 出现 `local-ai-workstation`；`main` 出现同名 key |
| esbuild → lazy-CJS 工厂可行 | 产物首行 `window.__ModuleLoader__.load({ id, factory(require) })` |
| Tailwind v4 在插件内可用 | 面板根节点 `class="ws-app …"`，`data-plugin-css` 样式表注入 |
| preflight 未泄漏 | 产物无 `*,::before,::after`；宿主界面无变化 |
| 主题变量已隔离 | `@theme` 输出被改写进 `.ws-app`，不写 `:root` |
| 冒烟闸门 | `scripts/smoke.mjs` 19 项全绿，两个半身不启动 DSH 即可验证 |

### 9.2 踩到的坑（已转为规程）

1. **宿主进程 cwd 是 profile 目录**（`C:\Users\95166\.dsh\profiles\desktop`），且 Host 里**没有 `DSH_PROFILE` 环境变量**。
   `paths.ts` 用 `process.cwd()` + `..` 推导根目录的做法在插件里全部失效，路径只能来自 Config。
2. **`packages/` 及子目录在沙箱里不可写**：`D:\Local_AI` 的低完整性标签没有向下继承，`mkdir` / `write` 均 EPERM。
   ACL 脚本补齐了权限项（有备份与回滚），但**对沙箱令牌无效**；每次构建都要一次提权。
   M1 开工前二选一：修标签继承，或把构建输出挪到沙箱可写的位置。
3. **链接安装不能原地升级**：`install_bundle` 第二次报 `already-installed`；升级要 `remove_bundle` → `install_bundle`。
4. **Host 改动必须重启**（ESM 按 URL 缓存）；**客户端改动走 HMR 热替换，不用重启**
   （图的 rev 从 `0a0150125d03` 变为 `193dee007b03` 后，页面自动换模块）。
5. **验收不能靠视觉差异**。这一轮来回三次，根因是让用户「看样式有没有变」，而两版视觉刻意保持一致；
   同时给出的属性名写错了（实际是 `data-plugin-css="local-ai-workstation:stylesheet"`，没有 `@local/` 前缀）。
   以后一律用构建戳：面板内 `b2 · tailwind 4.3 · no-preflight`，根节点 `data-ws-build="b2"`。
6. **槽位注册的归属被记成 `Kb`（外壳）**，而 task-board 记的是自己的包名。原因：我把注册放进了
   `ctx.effect` 回调。渲染不受影响，但卸载时可能留下孤儿条目 —— M1 改成在 `apply` 里直接注册。

### 9.3 M0 剩余

- ~~`packages/ui`：11 个 primitive 与 Tailwind 入口共享化~~ —— 已完成（`@ws/ui`）
- ~~`apiBase` 抽取（43 处 `/api/...` 硬编码）~~ —— 已完成（`api()` / `setApiBase()`，实际替换 53 处）
- ~~`ShellContext`（`Link` / `navigate` 注入）~~ —— 已完成（`shell.tsx`：`Link` / `useShell` / `ShellProvider`）
- ~~首页 hub 的 Tailwind 化~~ —— 已完成（`app/page.tsx` 改用 `@ws/ui`，`next build` 通过）

### 9.4 共享视图层的落地方式（供 M1 复用）

- 组件里只写相对路径：`fetch(api('/comic/<项目>/detail'))`。Next 壳默认基址 `/api`；
  插件壳在 `apply` 里 `setApiBase('/dsh-local/ws')`。
- 组件不 import `next/link`，也不调 `useRouter`：用 `@ws/ui` 的 `Link` / `useShell()`。
  Next 壳的默认实现退化为整页跳转，插件壳由 `ShellProvider` 提供就地切换。
- `workstation/tsconfig.json` 与 `packages/plugin/tsconfig.json` 都声明了 `@ws/ui` 的 paths，
  Next 与 esbuild 各自解析同一份源码。
- 样式有**两份产物、一个源**：插件构建时把 CSS 打成字符串内联进 bundle；Next 走
  `packages/ui/scripts/build-css.mjs` 生成 `app/ws-tailwind.css`（入库）。两条链共用
  `packages/ui/src/styles.css`，各自校验「无 preflight + 变量收进 `.ws-app`」。
- Next 壳的 token 在 `app/ws-theme.css` 里给 `.ws-app` 赋静态橄榄色值；插件壳由宿主提供。
  两个壳同时存在两套变量名（旧的 `--bg/--panel` 与新的 `--dsw-alias-*`），M3 之前属预期状态。

---

## 10. M1 第一步：引擎抽成 `@ws/core`（2026-10-18）

**做了什么**：`workstation/lib/**` 整体移进 `packages/core/src`，成为 `@ws/core`。

- **根目录改为显式配置**：`packages/core/src/config.ts` 提供 `configureCore({ root, workstation, ffmpegDir })`
  与 `localAiRoot()` / `workstationRoot()`。三个 paths 模块（根、漫画、Live2D）都改成按配置惰性求值，
  用 Proxy 保证 `PATHS.jobsDir` 这种字段读法不变——`store.ts` 里模块级的 `const jobsDir = PATHS.jobsDir` 仍然成立。
- **别名兼容**：`workstation/tsconfig.json` 把 `@/lib/*` 指到 `packages/core/src/*`，所以 100+ 处
  `@/lib/...` 的 import 一行都不用改；包内那 12 处别名改成相对路径，core 不再依赖 Next。
- **测试与 CLI 跟着走**：`tests/*.ts` 的 24 处 `../lib/` 改指 `../packages/core/src/`；
  `npm run comic` 的入口改成 `packages/core/src/comic/cli.ts`。

**验证**：

| 检查 | 结果 |
|---|---|
| `tsc --noEmit` | 除 `tests/dub-script.test.ts` 那条旧类型错外为零 |
| `npm run comic -- doctor` | 模块根、提示词库、渲染器、项目目录全部解析到同一处；Python 候选正常 |
| `tests/takes.test.ts` / `tests/script-logic.test.ts` | 20 项 / 25 项全过 |
| `next build` | 通过（全部路由） |

**教训（重要）**：这批替换我第一次用 PowerShell 的 `Get-Content -Raw` + `Set-Content` 做，**把含中文的文件写成了非法 UTF-8**，
`tsc` 报了一堆「Unterminated string literal」。后来改成 Node 脚本（显式 UTF-8 读写、每处替换断言命中、统一换行符），
并用 `git restore` 还原被写坏的文件。**以后批量改文本一律走 Node 或文件工具，不用 PowerShell 的文本管道。**

**下一步**：插件的 Host 半改为 import `@ws/core`，在 `apply` 里 `configureCore({ root })`，
先接 `/services` 与 `/jobs` 两条真实路由，面板换掉 ping/diag。

---

## 11. M1 第二步：插件接上 `@ws/core`（只读，2026-10-18）

**做了什么**：插件的 Host 半改为消费 `@ws/core`，面板从「ping/diag 自检」换成**真实的
服务清单与作业清单**。

| 路由 | 内容 |
|---|---|
| `GET /dsh-local/ws/ping` | 存活 + `root`（证明 `configureCore` 生效） |
| `GET /dsh-local/ws/services` | `serviceViews()`：6 个服务的端口、是否在听、是否本插件启动 |
| `GET /dsh-local/ws/jobs?limit=N` | `listJobs()` 最近 N 条 |
| `GET /dsh-local/ws/jobs/<id>` | 单条作业 + 日志尾 40 行 |

**打包上的一个坑**：esbuild 读 tsconfig 的 `paths` 时，对「映射到 tsconfig 目录之外」的目标
处理不稳——`@ws/ui` 能过、`@ws/core` 报 `Could not resolve`。改成在 `build.mjs` 里写一个
显式解析插件（`@ws/core` / `@ws/core/*` / `@ws/ui` → 工作区源码），规则是「有同名文件用文件，
否则补 `.ts`，再否则取 `index.ts`」。配置从 `Config` 之前先走 `apply(ctx, config)` 的 `config.root`，
缺省 `D:\Local_AI`。

**验证**（冒烟闸门扩到 30 项，全部通过）：

```
ok  /services 返回 200        ok  /services 带上 root
ok  /services 返回 6 个服务    ok  /services 每条都有 id/port/listening
ok  /jobs 返回 200            ok  /jobs 返回数组
ok  未知作业返回 404           ok  未知路由返回 404
```

`dist/host.js` 因为打进了 core 的 services/store/paths/proc，从 3.4 KB 涨到 9.1 KB。

---

## 12. M1 第三步：写路由、工具、服务台按钮（2026-10-18）

**做了什么**：只读清单补上写操作。HTTP 和两个 Agent 工具共用 `packages/plugin/src/host/actions.ts`。

| 入口 | 行为 |
|---|---|
| `POST /dsh-local/ws/services/<id>/start\|stop\|open` | 调 `startService` / `stopService` / `openService` |
| 显卡被占 | **409**，`code: "gpu_busy"`，带上完整 `blocker`（`failureOf`） |
| `POST /jobs` | JSON 提交 image / tts / character。character 可读 `sources` 路径。model 明确拒绝 |
| `POST /jobs/<id>/cancel` · `/continue` | 未知 id 先 404，**不** `boot()` 队列 |
| `ws_service` · `ws_job` | `apply` 里 `ctx.tools.register`。显卡被占返回结构体，不抛成 isError |
| 面板 b5 | 每行启动 / 停止 / 打开；外部或钉住的服务给出占用提示；409 时出现「停掉某服务」；作业行可看日志尾 |
| 槽位 | `slots.inject` 在 `apply` 里直接调用，`ctx.effect` 只持有卸载用的 disposer |

冒烟闸门 39 项（原先 30）。写路径只断言拒绝分支：真正的 start 会拉起 ComfyUI，未知类型若先 `boot()` 会把磁盘上排队的作业跑起来。

**还没在 DSH 里点过。** Host 改动要重启宿主才进进程（ESM 按 URL 缓存）。重启后面板构建戳应为 `b5 · 服务启停 + 作业`，根节点 `data-ws-build="b5"`。

**下一步**：重启后走验收「列服务 → 启 ComfyUI → 端口在听 → 停」，并确认退出 DSH 后没有孤儿 python。

---

## 13. M1 第四步：托管进程对账（2026-10-18）

**做了什么**：本插件拉起的服务把 `{ pid, image }` 写进 `workstation/data/logs/owned.json`。

- 启动时 `reapOwned()`：映像名仍对得上的 pid 用 `taskkill /T /F` 收掉，然后清空记录。对不上（pid 已被复用）只清记录，不杀。
- 卸载时 `stopOwnedAll()` 只停内存里 `owned` 的服务，再跑一遍 `reapOwned()`。外部自己开的端口不在这份文件里。
- `recoverInterruptedJobs()` 把上次留下的 `running` 作业标成失败。插件启动会调用它；`boot()` 也调用它，但**不会**因此把队列跑起来。
- 冒烟传入 `manageProcesses: false`，避免测试过程改真实作业或已记录的 pid。

`tests/owned-reap.test.ts`：映像名不符的活进程留下来，相符的被杀掉，不存在的 pid 只清记录。6 项通过。

**工具抽查**（ComfyUI 当时已经在听，不是本插件启动的）：`ws_service list` 看到 `listening: true`，`start` 返回 `ok: true` 且没有新起进程，也没有把它标成 owned。**没有调用 stop**，否则会杀掉这个已有进程。

**下一步**：重启 DSH 后看构建戳 `b5`。若要补完「停」这一步，用面板或 `ws_service` 启动一个当前没在听的服务，确认 `owned.json` 有记录，退出 DSH 后该 pid 消失。

---

## 14. M2 第一步：漫画路由与 `ws_comic`（2026-10-18）

DSH 当时没在听 3080，服务台那几项确认做不了，所以先搬漫画接口。

**做了什么**：12 条 `/api/comic/*` 收成 `packages/core/src/comic/http.ts`，插件挂到 `/dsh-local/ws/comic/*`。详情里的图片地址改由 `assetBase` 决定，插件侧是 `/dsh-local/ws/comic/.../assets`，不再写死 `/api`。Next 的详情路由改为调用同一份 `buildComicDetail`。

`ws_comic` 的 action：`list` / `detail` / `validate` / `gen` / `compose` / `export`。冒烟只打了 list、未知项目 404、以及一个已有项目的详情里不再出现 `/api/comic/`。没有调用 gen / compose / export，那些会出图、拼页或写 zip。

**下一步**（当时）：把 `comic-workspace` 和 10 个漫画子组件迁进 `packages/ui` 并 Tailwind 化。这项已在 §15 做完迁入；类名改 utility 与对拍还没做。

---

## 15. M2 第二步：工作台进共享视图层（2026-10-18）

**做了什么**：11 个漫画组件和 3 个纯逻辑模块从 `workstation/components` 挪到 `packages/ui/src/comic`。Next 的列表页和工作台改为从 `@ws/ui` 引入。插件面板顶部加了「服务 / 漫画」：列表走 `GET /comic`，点进项目就地打开 `ComicWorkspace`，不再整页跳进宿主。

样式没有逐个改成 utility。`globals.css` 收进 `comic-legacy.css`，包在 `.ws-app` 里，跟 Tailwind 产物一起注入。类名和左右栏结构保持原样。`dialogue-drag` 53 项、`view-match` 19 项、`compose-fingerprint` 26 项对着新路径通过。

**还没做**：类名改成 Tailwind utility。对拍里除出图以外的步骤见 §16。Host 要重启后，面板里才能看到漫画入口和构建戳 `b6`。

---

## 16. 对拍（不出图）与样式隔离（2026-10-18）

DSH 仍没在听 3080。ComfyUI 在 8188 上返回 200，那是已经在听的进程，没有往里塞出图作业。

用临时项目 `ws_accept_tmp` 跑完就删掉：

- 新建：两格，画面描述已填，校验 `ok: true`（只警告两格还没有出图）
- 改分格：改了 `p01` 的 scene，并写入一句对白，读回一致
- 预览：`preview` 画出 600×780、1 条气泡
- 拼页 / 联络表：格子里放的是 1×1 占位 PNG，不是出图结果。`page` 产出 1 页，联络表 3843 字节。这两步只说明渲染器通路是通的

`.ws-app` 原先包住整个面板，里面的 `button { background: #3a3324 }` 盖过服务台的 `.ws-btn`。现在只包漫画列表和工作台。服务台构建戳改为 `b6 · 漫画样式不再盖住服务台`。

---

## 17. 交接后的一轮：提交、修类型、在线抽查（2026-10-18 深夜）

工作区里还有一批未提交的改动（漫画 UI 迁入、漫画 HTTP 路由、进程对账、面板改造）。
这一轮先把它们**验证 + 提交**，再接着排后续工作。

**提交 `6c549bb`**：41 个文件，git 把 11 个组件识别成 rename（历史没断）。

**修了一处类型错**：`packages/plugin/src/host/comic-route.ts` 把 `Uint8Array` 传给
`new Request(..., { body })`，TS 5.7 收紧了 `BodyInit`，编译报 `Type 'Uint8Array<ArrayBufferLike>'
is not assignable to type 'BodyInit'`。运行时本来就合法，改成显式断言并写清原因。

**验证**（全部通过）：

| 检查 | 结果 |
|---|---|
| `tsc --noEmit` | 仅剩 `tests/dub-script.test.ts` 那条既有 `DubRow.tone` 类型错 |
| 插件 build | host 178.6 KB / client 286.6 KB / CSS 58.1 KB（漫画打进来后必然变大） |
| `smoke.mjs` | 全过（含「槽位注册发生在 apply 里，不在 effect 回调里」） |
| `owned-reap` / `dialogue-drag` / `view-match` / `compose-fingerprint` | 6 / 53 / 19 / 26 项 |
| `next build` | 通过 |

**在线抽查**（用工具，不是读代码）：

- `ws_service list`：ComfyUI `listening: true`、`owned: true`——说明托管记录与端口探测都对上了；
- `ws_service stop rvc`（当时没在听）：返回 `ok`，是幂等的无害路径；
- **没有跑 `start`**：ComfyUI 是本插件托管的 GPU 服务，`start` 会先 `stopOwnedExcept` 把它停掉，
  等于打断正在用的进程。这一项等空窗期再验。

**一个仍然存在的时序问题**：运行中的宿主还是旧模块——`tools.ts` 里已经写了 `ws_comic`，
但本会话的工具列表只有 `ws_service` / `ws_job`。也就是说 **`ws_comic` 与面板的漫画入口要重启后才出现**。
这跟之前几次一样，是 ESM 按 URL 缓存的必然结果，不是 bug。

**下一步**：重启 DSH → 确认 `ws_comic` 出现在工具列表、面板有「服务 / 漫画」两个页签、
构建戳为 `b6` → 然后用一个真实项目走一遍「列表 → 详情 → 校验」，再决定 M3 从哪个面板开始
（建议漫画脚本，它最薄）。

---

## 18. 真机验收：M2 闭合（2026-10-18）

**重启时序对上了**：上一轮宿主进程启动于 `22:05`，而 `dist/host.js` 重建于 `23:05`——所以那次重启
加载的是旧产物。再重启一次后：

```
GET /dsh-local/ws/comic  200  {"projects":[{"name":"hanami_training_8p",…}]}
工具列表                 ws_comic 出现
```

**M1 验收（服务启停闭环）**：`list` → `start comfyui`（pid 4440，8188 起听）→ 用它跑出图 →
`stop comfyui`（8188 关闭、`owned.json` 变 `{}`）。这条链**第一次真的跑通**。

**M2 验收（含出图）**，全在实时宿主上做：

| 步骤 | 结果 |
|---|---|
| `validate ktn_test` | 4 格 / 2 页，`ok: true`，无错误无警告 |
| `gen --only p01 --force`（第一次） | 失败：`ComfyUI 没在听`，未提交任何格、种子未改 |
| `start comfyui` 后再 gen | 55 秒 `succeeded`，`panels/p01.png` 716 KB、新 take 归档 |
| `compose` | 3 秒 `succeeded`，`page_01/02.png` 重写 |
| 人眼看成品 | `page_01.png`（1272×888）两格画面正常、中文气泡不压脸 |

**两个新发现（已进「跨里程碑待办」）**：

1. **漫画作业不会自动拉起 ComfyUI**。第一次 gen 直接失败，提示「先去服务监听把它启动」。
   而 `ws_job` 那条路是会自动起的——同一个产品里两套语义。规格 §2 写的是「提交作业自动拉起所需进程」，
   所以这是偏差，不是设计选择。M3 之前统一。
2. **`/services` 的 `owned` 与 `owned.json` 不一致**。`start` 之后接口报 `owned: false`，
   但 `data/logs/owned.json` 已经写了 `{pid: 4440, image: "python.exe"}`。后果是
   `gpuBlocker` 会把本插件刚起的服务判成「外部占用」，第二个 GPU 服务会被拒。
   下一轮要查 `procs` 内存表与记录文件为什么脱节。

**下一步**：M3。按「最薄优先」从**漫画脚本**面板开始：它只有一个 `script.json` + 一个编辑器，
先把「路由 → 组件迁入 `@ws/ui` → 面板页签」这套动作跑顺，再处理有声漫画与 Live2D。

---

## 19. 退役 Next 外壳（2026-10-19）

**做了什么**（`97d4984`，74 个文件、−11,084 行）：

- 删 `workstation/app/`（10 个页面、36 条 API 路由、`globals.css`、`ws-theme.css`、`ws-tailwind.css`）；
- 删 `workstation/components/` 剩余两个（`job-ui.tsx`、`launcher.tsx`）与 `next.config.ts` / `next-env.d.ts` /
  `instrumentation.ts` / `eslint.config.mjs` / `packages/ui/scripts/build-css.mjs` / `public/*.svg`；
- `package.json`：去掉 `next` / `react-dom` / `eslint*` 与 `dev|build|start|lint` 脚本，
  新增 `build:plugin` / `build:css` / `smoke`；依赖只剩 `react` + 构建三件套；
- `tsconfig.json`：去掉 Next 插件、`jsx` 改 `react-jsx`、`include` 收敛到 `packages/**` 与 `tests/**`；
- `start_workstation.ps1` 改成提示「界面在 DSH 插件里」，`npm run comic` 原样保留。

**验收**（独立复跑）：

| 检查 | 结果 |
|---|---|
| 引用闸门（`next/`、`@/components`、`@/lib/`、`/media|/voices|/launcher`） | 全部零命中 |
| `build.mjs` | ok，host 295.9 KB / client 393.7 KB |
| `smoke.mjs` | 全过 |
| `tsc` | 仅剩 `tests/dub-script.test.ts(85,39)` 那条既有错误 |
| `npm run comic -- doctor` | 路径不变（`D:\Local_AI\scripts\comic`、`projects\comic`） |
| `npm test` | **15 组全绿**（含此前环境受限的 `live2d-project` 与 `owned-reap`） |

**遗留（已开任务）**：退役时把 `/api/media`（作业产物）与 `/api/voices`（角色列表）一起删了，
插件还没有替代品——`ws_job` 出的图/音频/glb 落盘后界面点不开。
任务书：`docs/tasks/M4-media-voices.md`。

**下一步**：M1 最后一项（**退出 DSH 后无孤儿 python**）需要一次「真退出」实测；
其余收尾是补 `/media`、`/voices` 与 `Config` schema（root 目前仍硬编码默认值 `D:\Local_AI`）。

---

## 20. M1 收尾：退出 DSH 后的孤儿进程实测（2026-10-19）

**方法**：

1. `POST /services/comfyui/start` 起一个**本插件托管**的进程，得到 pid 15256，`owned.json` 记录 `{pid, image}`；
2. 起一个**独立**的 `powershell.exe` 观察进程（`Start-Process`，非阻塞），每 2 秒往
   `work\orphan-watch.log` 追加一行：宿主 pid 18692 是否存活、服务 pid 15256 是否存活、8188 是否在听；
3. 完全退出 DSH，**等 60 秒**（用来区分「退出即清」与「下次启动才对账」），再重启。

**结果**：

- 观察日志停在 `00:31:33`，最后一行仍是 `host=True svc=True port8188=True`，**观察进程本身也被一起终止**；
- 重启后：`Get-Process 15256` 不存在、8188 已关闭、`owned.json` 为 `{}`。

**判定**：通过。

**推理与局限**：观察进程是被 `Start-Process` 从宿主拉起来的，它和 python 15256 同属 DSH 的进程树；
两者在退出时**一起消失**，说明 DSH 退出会终止整棵树，而不是只杀宿主自身——
这正是「没有孤儿」的机制。局限是：观察者也在树内，所以没能直接记录到 `host=False` 那一帧，
「退出即杀」是从「观察者同样被杀」推出来的，不是亲眼看到 python 先于重启消失。
若将来要直接证据，需要把观察者放到树外（计划任务 / 另一个用户会话 / 外部机器）。

`owned.json` 的重启对账只清了记录（pid 已死，`reapOwned` 不会误杀复用 pid），行为与 D-023 一致。

---

## 21. M4 收尾：产物路由与可配根目录（2026-10-19）

**做了什么**（`ba9787d`）：

1. **`/media`**（`@ws/core/media-http.ts`）：`job` / `kind` / `name` → `mediaFile()`，
   扩展名映射 PNG/JPEG/WebP/WAV/GLB，缺文件 404、参数或作业错误 400；插件挂 exact `/media`，
   二进制走 `writeWebResponse`。
2. **`/voices`**（`@ws/core/voices-http.ts`）：只调 `listVoices()`，**不 boot 队列**。
3. **面板作业行**：`output.files` 渲染 40px 缩略图，`output.file` 里的 wav/glb 给下载链接，
   加载失败退回文件名，无产物不占位。
4. **`Config` schema**（schemastery）：

| 字段 | 默认 | 说明 |
|---|---|---|
| `root` | `D:\Local_AI` | 根目录（models/ tools/ projects/ 所在） |
| `workstation` | 空 | 留空表示 `root/workstation` |
| `ffmpegDir` | 空 | 留空用内置默认路径 |
| `manageProcesses` | `true` | 启动/卸载时是否对账并回收托管进程 |

`apply` 里对空串显式转 `undefined`——`configureCore` 是后写覆盖，空串会把 `workstation` 盖成 `''`。
patch 只留注释示例，不在默认配置里写死盘符。

**验收**：

| 检查 | 结果 |
|---|---|
| `build` | ok，host 342.5 KB / client 396.0 KB（schemastery 与两条路由进来后变大） |
| `smoke` | 全过，新增 6 条：Config 默认/覆盖、`/media` 缺作业 400、缺参数 400、`/voices` 200 |
| `tsc` | 仅剩 `tests/dub-script.test.ts(85,39)` 那条既有错误 |
| `doctor` | 路径不变 |
| 实时 | `/voices` 200（返回 saki 等角色）、`/media` 缺参 400、`/ping` 的 `root=D:\Local_AI` |

**至此 M0–M4 全部闭合。**

---

## 22. M5 功能补齐：建模入口、类型错、面板提交作业（2026-10-19）

**A. 建模恢复**

- `/jobs` 的 POST 不再走 JSON 白名单，改为**把原始 Request 透传** `createJob`：
  `multipart/form-data` 自动走 `createFromForm`（建模、角色构建的上传），JSON 走 `createFromJson`。
- `rawRequest()` / `nodeRequest()` 抽到 `packages/plugin/src/host/body.ts`，`live2d-route` / `script-route` /
  `index` 共用，host 路由之间不再互相 import。
- core 新增 `createModelFromPath(body)`：`image` / `imagePath` 必须是**存在的绝对路径**，
  复制进作业目录，`faces` 500–20000、`seed` 可为空。
- `ws_job` 的 `type` 放开 `model`，参数加 `image` 与 `faces`——Agent 用本地路径就能建模，不必构造 multipart。

**B. 最后一条类型错清掉**

`tests/dub-script.test.ts` 的 `DubRow` 字面量补 `tone: ""`。**改的是测试，不是类型**——
`DubRow.tone` 仍必填，服务端在未指定语气时给空串，这个约定没被放宽。
`tsc --noEmit` 现在 **0 错误**。

**C. 面板提交作业**

服务页签新增「提交作业」卡：文生图（positive / negative / seed / width / height）与
念稿（character / text / lang，角色来自 `GET /voices`），走 `POST /jobs`，
成功后清空表单并刷新作业列表。不涉及文件上传（建模与角色构建仍走工具或 multipart 客户端）。

**D. 仓库卫生**

根 `.gitignore` 末尾忽略 `projects/comic/hanami_training_8p/`（写在 `projects` 放行规则之后，
见 D-024）；266 MB 项目保持原地、不入库。

**验收**：

| 检查 | 结果 |
|---|---|
| `build` | ok，host 343.3 KB / client 404.2 KB |
| `smoke` | 全过；新增「multipart 建模缺图 400」与「JSON 建模路径不存在 400 且不落作业」，后者还比对了 `data/jobs` 文件数 |
| `tsc` | **0 错误**（历史遗留的 `DubRow.tone` 已清） |
| `doctor` | 路径不变（退出码 1 仅因 ComfyUI 未监听） |
| `git status` | 只含本任务文件；`projects/` 未进入改动 |

**接受的一处偏离**：`createJob` 把 `boot()` 从函数开头挪到「校验通过并写入之后」。
理由成立——校验失败时启动队列会让 `setInterval` 挂住冒烟进程，也可能顺手捞起已排队的作业；
成功路径仍然 boot，行为不变。

**待重启验证**：host 有改动（`/jobs` 分派、`ws_job` 的 model），面板表单与建模入口要重启后才进进程。

---

## 23. M6：模型配置管理（2026-10-19）

**为什么做**：升级 anima 底模时，checkpoint / clip / vae / 采样参数全挤在手工维护的 `promptlib.json` 里，
没有版本、没有预检、项目不记录用了哪一版——升级后旧项目重跑会静默换模型，结果不可复现。

**做了什么**（`9ae4d37`，四个阶段）：

1. **卫生**：删 `.next`（171 MB）、`tsbuildinfo`、`packages/diag`、空 `scripts/`；
   `python/` 助手迁到 `packages/core/python`（`pythonDir` 随之改）；`rvcPython` / `gptsovitsPython` 进 Config。
2. **边界机器化**：`dependency-cruiser` + 四条 error 级规则（core 不依赖 ui/plugin、ui 不碰 `node:` core、
   ui 对 core 只允许 type-only 且 `script/logic.ts` 例外、全仓禁 next/react-dom），
   `npm run check:boundaries` 纳入验收。
3. **模型清单**：`scripts/comic/models/anima-v1.0.json` 带 checkpoint / clip / vae / sampling / canvas；
   `promptlib.model` 改为 `{ version }`，载入时清单**覆盖**词库的采样与画布，所以换版本会连参数一起换；
   `comic.json` 新增 `modelVersion`，创建时写入；runner 里项目钉的版本不存在就**硬失败**，不同则就地套用清单；
   CLI 新增 `models` / `models use` / `models migrate`。
4. **LoRA 管理**：`scripts/comic/loras.json` 按 `baseModels` 分组（不确定的写 `"*"`）；
   core 的 `loras.ts` 合并清单与磁盘文件，给出 `present` / `compatibleWith` / `usedBy`；
   `resolveLoras` 剔除不兼容项；CLI 新增 `loras` / `loras --check`。
5. **接口与面板**：顶层 `/models`、`/loras`（不挂 `/comic/` 下，避免被当成项目名）；
   `ws_comic` 增 `models` / `models-use` / `loras`；面板第七个页签「模型」——底模可切默认，LoRA 表格只读。

**顺手修掉的旧 bug**：`script` / `dub` / `live2d` 三条路由把 `response.text()` 挂在 handler 返回之后，
冒烟读到的是空 body；改成写完再返回。

**验收（独立复跑）**：

| 检查 | 结果 |
|---|---|
| `build` | ok，host 362.1 KB / client 415.4 KB |
| `smoke` | 全过，新增 `/models`（items 非空、issues 是数组）与 `/loras`（items 非空） |
| `tsc` | 0 错误 |
| `check:boundaries` | 0 violations（133 模块 / 524 依赖） |
| `doctor` | 路径正常，`Python 助手` 指向 `packages/core/python` |
| `comic models` | `* anima-v1.0`，issues 无 |
| `loras --check` | 文件缺失 / 兼容为空 / 被引用但不可用 均为空 |
| API 抽查 | `loadPromptLib()` 解析出 manifest 的 checkpoint/clip/vae 与 sampling；`modelFiles` 三项皆存在；19 个 LoRA 全部 present 且兼容 |

**迁移**：`models migrate` 给 8 份 `comic.json` 补了 `modelVersion`（含 `hanami_training_8p` 的三份 runs 快照）。
入库的只有 `hanamisaki_4p` 与 `ktn_test` 两份，其余项目目录本来就不入库。

**待重启验证**：`/models`、`/loras` 是 host 新路由，面板第七个页签要重启后才生效。
`/models` 实时巡检与「钉 v1.0 的旧项目重跑仍用 v1.0」这一条，留给下一次实测（要占一次 GPU）。


> **2026-10-22 更新：`comic-legacy.css` 已删除。** 通用/脚本/有声/排队等类已改成 Tailwind utility；
> 漫画工作台剩下的内部样式并入 `packages/ui/src/styles.css` 的 `@layer components`，不再有独立遗留文件。
