# Local_AI 工作站

工作站使用独立本地 Next.js 服务。双击仓库根目录的 `start_workstation.cmd`，然后打开 http://127.0.0.1:3000。首次运行先在此目录执行 `npm ci`。更新代码后用 `start_workstation.cmd -Build` 重新构建；开发模式用 `start_workstation.cmd -Dev`。

运行前停用 DSH 的工作站插件，避免两个宿主同时操作相同的队列和进程。插件源码暂留作兼容与回退。关闭浏览器不会停止任务；在启动终端按 Ctrl+C 停止服务。

```powershell
cd D:\Local_AI\workstation
npm run build
npm start
# 开发：npm run dev；端口通过 PORT 环境变量设置
npm run comic -- doctor
npm run check:boundaries
```

包结构：`core` 保留引擎；`server` 共享 HTTP/action 和生命周期；`ui` 提供 React 组件和 Tailwind；`web` 提供 Next 页面及本地 Node 入口；`plugin` 提供旧 DSH 适配。

`npm test` 执行核心和浏览器回归。`npm run test:web` 对已启动的独立服务进行验证，截图在 `tests/review-evidence/web-migration/`。`npm run typecheck` 检查类型。

配置、模型、项目和产物目录保持原样；`LOCAL_AI_HOME` 可显式指定根目录。默认仅监听 `127.0.0.1`。Web 使用自定义 Node server 承载原生流式 API，请使用 `npm start`，不要直接运行 `next start` 或启用 standalone 输出。
