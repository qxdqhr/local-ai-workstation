# 本地 Web 迁移验证记录

日期：2026-11-15。

## 已实现

- 独立 `packages/web` Next.js App Router 页面和本机 Node 启动入口，默认 `127.0.0.1:3000`。
- `packages/server` 复用原 host 的 HTTP 分发、action、文件响应和流式响应，插件源码通过兼容导出共享实现。
- 同进程初始化、作业恢复、退出清理和重复实例锁；恢复完成前接口返回 503，避免提前提交任务。
- Web `/api` 与旧插件 `/dsh-local/ws` 共用实现，漫画详情的资源前缀按当前入口生成。Web 禁用 DSH 的窗口与重启操作。
- Next PostCSS 构建共享 Tailwind v4 入口，使用项目 `--ws-*` token；亮暗主题自包含，DSH 变量映射仅在插件入口维护。
- 修复现有组件 `use client` 位置，避免 Next 编译失败；修复旧作业列表把嵌套路径及视频当成缩略图导致的无效媒体请求。
- 根启动脚本默认启动 Web，支持 `-Build` 和 `-Dev`。核心代码及配置、项目、模型和产物目录没有迁移。

采用自定义 Node server 是为了保留现有流式接口和进程级队列，不把它们改写为页面逻辑；对应 [Next.js 官方自定义服务文档](https://nextjs.org/docs/app/guides/custom-server)。使用此项目的 `npm start`，不使用 `next start` 或 standalone 打包。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| `npm run build` | 生产编译、类型检查、页面生成成功 |
| `npm run typecheck` | 通过 |
| `npm run check:boundaries` | 通过；237 模块、999 依赖，无违规 |
| `npm test` | 完整现有回归通过，退出码 0；日志 `tests/review-evidence/web-migration/regression.log` |
| `npm run test:web` | 10 个主分区、9 个真实读取 API、拒绝跨源写入、禁用旧宿主重启、刷新状态、亮暗主题、600px 窗口通过；控制台错误 0 |
| 重复实例检查 | 第二实例在初始化前退出，原服务保持运行 |
| `git diff --name-only -- packages/core` | 无输出，核心目录未改动 |
| Impeccable detector | 未报告问题 |

浏览器截图：`tests/review-evidence/web-migration/`，含各主分区、`settings-600.png` 和 `settings-dark.png`。

测试服务使用 `--no-reconcile`，避免验证期间恢复真实任务或回收用户进程。正常 `npm start` 启用原有恢复与退出清理逻辑。原插件 dist 的 smoke 通过仅证明现存回退产物可运行，本次未覆盖或重建用户已有 dist 改动。

## 明确保留的边界

- 未执行会消耗 GPU 的完整真实生成/导出，也未验证各外部 Python 工具的真实进程启停；本次不自动启动这些服务。
- 遗留编辑器复杂 CSS 保留在共享 Tailwind components 层，未把所有规则逐条重写为 utility；没有另建页面样式体系。
- DSH 插件源码和原运行配置保留作回退，未自动卸载。正式运行 Web 前须停用旧工作站插件，避免两个宿主管理同一数据和进程。
- 测试服务已停止。启动方式见工作站 README。
