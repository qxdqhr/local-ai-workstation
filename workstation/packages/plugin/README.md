# @local/local-ai-workstation

把 `D:\Local_AI\workstation` 的控制面搬进 DSH 的插件包。当前是 **Windows 预览版**：
Host 半提供 `/ping`、`/diag`、`/config`、服务、作业、漫画/有声/Live2D 路由。
配置以项目根目录 `config.json` 为唯一来源。

需求与里程碑见 [`../../docs/工作站DSH插件化.md`](../../docs/工作站DSH插件化.md)，
每条决策的理由见 [`../../docs/decisions-workstation-plugin.md`](../../docs/decisions-workstation-plugin.md)。

## 目录

```
src/host/index.ts      Host 半：注册 webServer 路由（M1 起接工具与服务启停）
src/client/index.tsx   Client 半：apply / 注入样式 / 注册槽位
src/client/panel.tsx   侧栏图标、本地化接口、构建戳
src/client/styles.css  样式入口：只转发 @ws/ui 的 styles.css
scripts/build.mjs      构建：Tailwind → CSS 字符串 → esbuild → ModuleLoader 工厂
scripts/smoke.mjs      冒烟：两个半身不启动 DSH 就能验
dist/                  产物，入库（插件是目录链接安装，profile 直接读这里）
.build/                中间产物，不入库
```

样式与 primitive 住在 `../ui`（`@ws/ui`），两个壳共用；概览多路线板在
`../ui/src/hub/`（`runtime.ts` 管服务与作业状态，`flow.tsx` 画路线节点，
`single-job.tsx` 是单次作业页，`jobs.tsx` 管作业区）。
`tsconfig.json` 的 `paths` 让 `import { Button } from '@ws/ui'` 在 esbuild 里可直接解析。

## 构建

依赖装在 `workstation/` 根的 devDependencies：`esbuild`、`tailwindcss`、`@tailwindcss/cli`。

```powershell
cd D:\Local_AI\workstation
node packages/plugin/scripts/build.mjs    # 产出 dist/host.js + dist/client.js
node packages/plugin/scripts/smoke.mjs    # host / client 冒烟
```

构建脚本自带两条硬校验，不通过就退出：

1. 产物里不能出现 preflight 的 `*,::before,::after` 重置——它会把宿主的按钮、输入框一起重置；
2. `@theme` 生成的变量必须落在 `.ws-app` / `.ws-scope` 下，不能写 `:root`——`--radius-lg` 这类通用名会污染宿主。

> `packages/` 在 DSH 沙箱里不可写（`D:\Local_AI` 的低完整性标签未向下继承），构建需要一次完全访问提权。

## 配置

用户配置只有一份：`<root>/config.json`（可用 `LOCAL_AI_CONFIG` 覆盖）。字段说明见
[`docs/配置收敛方案.md`](../../../docs/配置收敛方案.md)。

`Config` schema 只做 bootstrap：`root`（默认从插件自身位置推导）和 `workstation`。

ffmpeg 固定在 `<root>/tools/ffmpeg/bin`，各组件 Python 自动探测（环境变量兜底：
`COMFY_PYTHON` / `INDEXTTS_PYTHON` / `RVC_PYTHON` / `GPTSOVITS_PYTHON`）。

端口、启用开关、下载配置都在 `config.json` 里，不再走 `cordis.patch.yml`；
能力开关（features）与 Live2D 已在 2026-10-22 移除。

改完配置后：

- 端口：下一次启动服务生效；
- root / workstation：重启 DSH（Host 半按 URL 缓存）；
- 改插件代码：Host 半重启 DSH，Client 半走 HMR。

`GET /dsh-local/ws/config` 返回当前生效的 settings、配置文件路径和 issues；
`GET /dsh-local/ws/ping` 返回当前 root。改完可以用这两条核对。

## 安装与升级

```
初装：plugin_manager install_bundle  target=D:\Local_AI\workstation\packages\plugin
升级：plugin_manager remove_bundle "@local/local-ai-workstation"
      plugin_manager install_bundle <同上>       # 链接安装无法原地覆盖
```

改动的生效方式不同，别搞混：

- **Host 半**（`src/host`）：必须重启 DSH。ESM 按 URL 缓存，进程内换不掉。
- **Client 半**（`src/client`）：走 HMR 热替换，不用重启；图的 rev 变了页面就换模块。

## 怎么判断页面跑的是哪一版

不要看样式判断——两版视觉可能刻意一致。概览 / 单次作业页脚有一行构建戳：

```
b15 · 独立窗口
```

根节点同时带 `data-ws-build="b15"`。改面板时顺手改一个字符，就能把猜测变成核对。

## 路由（M0）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/dsh-local/ws/ping` | 宿主存活与版本 |
| GET | `/dsh-local/ws/diag` | 读盘、子进程、环境变量自检 |

只接受 loopback 来源，其余一律 403。M1 起在同一条 prefix 路由上挂服务启停与作业接口。

> `dist/client.js`、`dist/host.js` 是 `npm run build` 的产物（AUDIT-013）：不要手改，改源码后重新构建。
