# @local/local-ai-workstation

把 `D:\Local_AI\workstation` 的控制面搬进 DSH 的插件包。当前处于 **M0（地基）**：
Host 半只提供 `/ping` 与 `/diag` 两条自检路由，面板只展示这两条通路的结果。

需求与里程碑见 [`../../docs/工作站DSH插件化.md`](../../docs/工作站DSH插件化.md)，
每条决策的理由见 [`../../docs/decisions-workstation-plugin.md`](../../docs/decisions-workstation-plugin.md)。

## 目录

```
src/host/index.ts      Host 半：注册 webServer 路由（M1 起接工具与服务启停）
src/client/index.tsx   Client 半：apply / 注入样式 / 注册槽位
src/client/panel.tsx   面板视图（TSX + Tailwind，primitive 来自 @ws/ui）
src/client/styles.css  样式入口：只转发 @ws/ui 的 styles.css
scripts/build.mjs      构建：Tailwind → CSS 字符串 → esbuild → ModuleLoader 工厂
scripts/smoke.mjs      冒烟：两个半身不启动 DSH 就能验
dist/                  产物，入库（插件是目录链接安装，profile 直接读这里）
.build/                中间产物，不入库
```

样式与 primitive 住在 `../ui`（`@ws/ui`），两个壳共用；`tsconfig.json` 的 `paths`
让 `import { Button } from '@ws/ui'` 在 esbuild 里可直接解析。

## 构建

依赖装在 `workstation/` 根的 devDependencies：`esbuild`、`tailwindcss`、`@tailwindcss/cli`。

```powershell
cd D:\Local_AI\workstation
node packages/plugin/scripts/build.mjs    # 产出 dist/host.js + dist/client.js
node packages/plugin/scripts/smoke.mjs    # 19 项断言
```

构建脚本自带两条硬校验，不通过就退出：

1. 产物里不能出现 preflight 的 `*,::before,::after` 重置——它会把宿主的按钮、输入框一起重置；
2. `@theme` 生成的变量必须落在 `.ws-app` 下，不能写 `:root`——`--radius-lg` 这类通用名会污染宿主。

> `packages/` 在 DSH 沙箱里不可写（`D:\Local_AI` 的低完整性标签未向下继承），构建需要一次完全访问提权。

## 配置

四个字段都在 host 侧，由 `Config` schema 校验。客户端不读这份配置。

| 字段 | 默认 | 含义 |
|---|---|---|
| `root` | `D:\Local_AI` | 根目录，含 `models/`、`tools/`、`projects/` |
| `workstation` | 空（即 `root/workstation`） | workstation 目录 |
| `ffmpegDir` | 空（用内置默认目录） | ffmpeg 所在目录 |
| `manageProcesses` | `true` | 启动时对账、卸载时回收本插件拉起过的进程 |

默认 patch **不写** `config`，避免装到别的机器上时锁死盘符。要改的话，在 `cordis.patch.yml` 的插件条目下加 `config:`（文件顶部有注释掉的示例），然后：

```
plugin_manager remove_bundle "@local/local-ai-workstation"
plugin_manager install_bundle target=D:\Local_AI\workstation\packages\plugin
```

再重启 DSH。Host 半按 URL 缓存，不重启不会读到新配置。

`GET /dsh-local/ws/ping` 返回的 `root` 就是当前生效的根目录，改完配置可以用它核对。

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

不要看样式判断——两版视觉可能刻意一致。面板标题下有一行构建戳：

```
b2 · tailwind 4.3 · no-preflight
```

根节点同时带 `data-ws-build="b2"`。改面板时顺手改一个字符，就能把猜测变成核对。

## 路由（M0）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/dsh-local/ws/ping` | 宿主存活与版本 |
| GET | `/dsh-local/ws/diag` | 读盘、子进程、环境变量自检 |

只接受 loopback 来源，其余一律 403。M1 起在同一条 prefix 路由上挂服务启停与作业接口。
