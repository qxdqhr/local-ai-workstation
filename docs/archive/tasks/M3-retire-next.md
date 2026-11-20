# 任务：M3 退役 Next 外壳

> 这是整个迁移里风险最高的一步：删掉整个 Next 站点。**先做第 0 步的盘点，任何一条不满足就停下来报告**，
> 不要凭「看起来没人用」就删。

## 0. 盘点闸门（只读，不删任何文件）

在 `D:\Local_AI\workstation` 下逐条执行，把输出贴回来：

```powershell
# 1) 包内是否还引用 Next 或旧别名
rg -n "from ['\"]next/|@/components|@/lib/" packages --glob '!**/scripts/migrate-imports.mjs'

# 2) UI 包是否依赖 react-dom
rg -n "react-dom" packages/ui/src

# 3) 这些 Next-only 能力在包内是否还有人调用
rg -n "api\(['\"`]?/(media|voices|launcher)" packages
```

期望：**1 与 3 都是零命中**（`packages/core/src/comic/index.ts` 里若还有注释提及 `@/lib/comic`，
顺手把注释改掉）；2 若命中，先报告，别继续。

已知事实（我这边核对过，供你对照）：

- `workstation/components/launcher.tsx` 调用 `/launcher`，只被 `app/status/page.tsx` 用；
- `workstation/components/job-ui.tsx` 调用 `/media`，目前无人引用；
- `packages/ui` 与 `packages/plugin` **不**调用 `/media`、`/voices`、`/launcher`。

## 1. 删除 Next 外壳

```powershell
git rm -r workstation/app
git rm -r workstation/components
git rm workstation/next.config.ts workstation/next-env.d.ts workstation/instrumentation.ts
git rm workstation/eslint.config.mjs
git rm workstation/packages/ui/scripts/build-css.mjs
```

`app/` 里的 `ws-theme.css` / `ws-tailwind.css` 随之删除——插件自己有构建产物，不再需要它们。
`build-css.mjs` 的输出路径就是 `app/ws-tailwind.css`，同删。

**必须保留**：`workstation/packages/core/python/**`（runner 用，原 `workstation/python/**`）、`workstation/tests/**`、`workstation/data/**`、
`workstation/public/**` 可删可留（默认删）。

## 2. 清理配置

### `workstation/package.json`

- 删除 `scripts` 里的 `dev` / `build` / `start` / `lint`；
- 新增：

```json
"build:plugin": "node packages/plugin/scripts/build.mjs",
"build:css": "node packages/plugin/scripts/build.mjs",
"smoke": "node packages/plugin/scripts/smoke.mjs"
```

（`build:css` 之所以和 `build:plugin` 同命令，是因为插件构建已经把 Tailwind 产物内联进 bundle。）

- 依赖调整：
  - 删 `next`、`react-dom`、`@types/react-dom`、`eslint`、`eslint-config-next`、`@eslint/eslintrc`；
  - 保留 `react`、`@types/react`、`@types/node`、`typescript`、`esbuild`、`tailwindcss`、`@tailwindcss/cli`；
- **保留** `name`、`private`、`type`（如果有）。

### `workstation/tsconfig.json`

- 删掉 `"plugins": [{ "name": "next" }]`；
- `"jsx": "preserve"` → `"jsx": "react-jsx"`；
- `"include"` 改成 `["packages/**/*.ts", "packages/**/*.tsx", "tests/**/*.ts"]`；
- 删除 `".next/types/**/*.ts"` 与 `next-env.d.ts` 条目；
- 保留 `paths`（`@ws/core`、`@ws/core/*`、`@ws/ui`）。

### 启动脚本

`start_workstation.ps1` 整个替换成提示（不要再拉起服务）：

```powershell
$ErrorActionPreference = "Stop"
Write-Host "工作站已并入 DSH：打开 DSH，左侧「工作站」图标即可。"
Write-Host "命令行用法保留：cd D:\Local_AI\workstation; npm run comic -- doctor"
exit 0
```

`start_workstation.cmd` 如果只是转调 ps1，保持转调即可。

### 其它

- `workstation/README.md`：把「npm run dev / http://127.0.0.1:3000」那段改成
  「界面在 DSH 插件里；CLI 用法不变」；
- 根 `README.md` 里提到 `workstation/` 是 Next 控制台、`app/api` 的那几行，一并改掉（只改事实描述，不要重写整篇）。

## 3. 验收（六条）

```powershell
node packages/plugin/scripts/build.mjs
node packages/plugin/scripts/smoke.mjs
npx tsc --noEmit --incremental false
npm run comic -- doctor
npm test
git status --short
```

期望：

| 命令 | 期望 |
|---|---|
| build | `[build] ok` |
| smoke | `[smoke] 全部通过` |
| tsc | 允许 `tests/dub-script.test.ts(85,39)` 那条既有错误；**不允许**出现「找不到模块 next / @/components」之类的新错误 |
| comic doctor | 模块根 `D:\Local_AI\scripts\comic`、项目目录 `D:\Local_AI\projects\comic`，与之前一致 |
| npm test | 逐条报告：通过几组、哪组失败、失败是环境问题（缺 Pillow）还是代码问题 |
| git status | 只含本任务相关改动；不要提交 `projects/**`、`data/**` |

另外自查两条：

```powershell
rg -n "next/" workstation --glob '!**/node_modules/**' --glob '!**/dist/**'
rg -n "3000" workstation --glob '!**/node_modules/**' --glob '!**/dist/**'
```

第一条应为零命中；第二条若只剩注释或历史文档，说明清楚即可。

## 4. 交付格式

1. 第 0 步三条 grep 的输出（要看到「零命中」）；
2. 删除清单（`git status --short` 里 `D` 的部分）；
3. 六条验收命令的完整输出；
4. 你改了哪些文档；
5. 偏离本文件的地方与原因。

## 5. 不要做的事

- 不要删 `packages/**`（含 `packages/core/python/**`）、`tests/**`、`data/**`；
- 不要动 `packages/plugin/dist/**`（由 build 产出）；
- 不要把 `@ws/core` 或 `@ws/ui` 加进 esbuild external；
- 不要用 `npm uninstall` 之外的方式改 `package.json` 依赖（`npm install` 会更新 lock）；
- 不要执行 `git commit`。
