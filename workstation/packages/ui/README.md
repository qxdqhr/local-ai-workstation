# @ws/ui

Local_AI 工作站的共享视图层。两个壳（Next 站与 DSH 插件）渲染同一批组件，样式只有这一份。

```
src/styles.css      Tailwind v4 入口：theme + utilities（不引 preflight）+ @theme + @layer components
src/primitives.tsx  Button / IconButton / Input / Textarea / Select / Checkbox / Field
                    Card / Tabs / Dialog / Toast / Pill
src/index.ts        桶文件
```

## 约定

- 颜色只引用 `--dsw-alias-*`（经 `@theme` 映射成 `--color-ws-*`）。插件壳里由宿主提供；
  Next 壳以后补一份同名的静态值即可，组件不关心自己跑在哪个壳里。
- 不引 preflight。需要元素重置的地方，只在 `.ws-app` 作用域内写。
- 不依赖任何第三方库，React 由调用方提供。
- 组件类（`.ws-card` `.ws-btn` `.ws-field` 等）在 `styles.css` 的 `@layer components` 里，
  JSX 里优先用它们 + 少量 utility，避免把 2350 行的页面写成类名墙。

## 被谁用

- `packages/plugin`：`@ws/ui`（esbuild 通过 `packages/plugin/tsconfig.json` 的 paths 解析），样式经
  `packages/plugin/src/client/styles.css` 的 `@import` 转发。
- Next 站：待 M0 剩余步骤接入（`tsconfig` alias + `app/layout` 引样式）。
