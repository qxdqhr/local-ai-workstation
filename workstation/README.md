# Local_AI 工作站

## Windows 桌面客户端

双击仓库根目录的 `start_desktop.cmd`。客户端使用 Windows WebView2、Node.js 和 npm。每次从停止状态启动，脚本都会编译工作站和桌面客户端，然后打开窗口。后端仍在运行时，脚本打开或唤回客户端，保留该实例使用的构建。

| 操作 | 结果 |
| --- | --- |
| 关闭主窗口 | 隐藏到系统托盘，后台任务继续运行 |
| 双击托盘图标或再次启动客户端 | 显示同一个窗口 |
| **停止工作站并退出** | 确认后通知客户端启动的后端退出，并停止该后端启动的服务。GPU 操作进行时会暂缓退出 |
| **退出客户端** | 当前连接的是已运行的工作站，退出只关闭桌面客户端 |
| **停止后台工作站** | 从顶部「工作站」菜单停止当前后台。托管后端正常退出。重新接入的后端需通过实例接口和项目锁核实 PID，确认后可强制停止该 Node 进程 |
| **立即以管理员模式重启** | 从顶部「工作站」菜单发起 Windows UAC。授权后停止托管后端，重新编译，再用管理员身份打开。GPU 操作繁忙时保留当前会话，外部后端仍由原入口管理 |

服务台会标出工作站托管与外部启动的服务。手动启动的 ComfyUI 等外部服务需从原启动入口停止。客户端的**工作站 → 打开桌面日志**可查看桌面托管后端的启动与退出日志。

可以在工作站目录执行 `powershell -ExecutionPolicy Bypass -File packages/desktop/build.ps1` 生成 Windows x64 便携目录，入口是 `packages/desktop/dist/windows-x64/LocalAIWorkstation.exe`。EXE 使用项目目录里的 Node 后端、模型和数据。移动便携目录时，用 `LOCAL_AI_HOME` 指定项目根目录。

## 浏览器入口

双击仓库根目录的 `start_workstation.cmd`，然后打开 http://127.0.0.1:3000。首次运行先在此目录执行 `npm ci`。更新代码后用 `start_workstation.cmd -Build` 重新构建。开发模式用 `start_workstation.cmd -Dev`。

运行前停用 DSH 的工作站插件，避免两个宿主同时操作相同的队列和进程。插件源码暂留作兼容与回退。关闭浏览器不会停止任务；在启动终端按 Ctrl+C 停止服务。

```powershell
cd D:\Local_AI\workstation
npm run build
npm start
# 开发：npm run dev；端口通过 PORT 环境变量设置
npm run comic -- doctor
npm run check:boundaries
```

包结构包括引擎 `core`、HTTP 和生命周期 `server`、React 界面 `ui`、Next 页面和 Node 入口 `web`、Windows 客户端 `desktop` 和旧 DSH 适配 `plugin`。

`npm test` 执行核心和浏览器回归。`npm run test:web` 对已启动的独立服务进行验证，截图在 `tests/review-evidence/web-migration/`。`npm run typecheck` 检查类型。

配置、模型、项目和产物目录保持原样；`LOCAL_AI_HOME` 可显式指定根目录。默认仅监听 `127.0.0.1`。Web 使用自定义 Node server 承载原生流式 API，请使用 `npm start`，不要直接运行 `next start` 或启用 standalone 输出。
