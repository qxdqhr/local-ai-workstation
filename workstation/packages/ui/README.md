# @ws/ui

Local_AI 工作站的共享视图层。两个壳（Next 站与 DSH 插件）渲染同一批组件，样式只有这一份。

```
src/styles.css      Tailwind v4 入口：theme + utilities（不引 preflight）+ @theme + @layer components
src/primitives.tsx  Button / IconButton / Input / Textarea / Select / Checkbox / Field
                    Card / Tabs / Dialog / Toast / Pill
src/index.ts        桶文件
```

## 约定

- 颜色使用项目 `--ws-*` token，经 `@theme` 映射成 Tailwind 的 `--color-ws-*`。独立页面自带亮暗主题；DSH 映射只在插件 CSS 中维护。
- 不引 preflight。需要元素重置的地方，只在 `.ws-app` 作用域内写。
- React 由调用方提供，界面图标统一使用 Lucide React；不增加其他组件样式库。
- 静态布局、配色和状态优先使用 primitives 与 Tailwind utility。遗留编辑器 CSS 暂收在 `@layer components`，复杂画布、拖动坐标和媒体尺寸保留必要规则，不另建页面样式入口。

## 被谁用

- `packages/plugin`：`@ws/ui`（esbuild 通过 `packages/plugin/tsconfig.json` 的 paths 解析），样式经
  `packages/plugin/src/client/styles.css` 的 `@import` 转发。
- `packages/web`：`app/layout.tsx` 通过 `globals.css` 引用同一入口，使用 Tailwind PostCSS 插件构建。
