# 动捕（mocap）与 Remix 工作台

两个新分区走同一套「core HTTP + server route + UI 页签」链路，与有声漫画（dub）分层一致。

## 动捕 · FlowHMR

| 项 | 说明 |
| --- | --- |
| 程序目录 | `{LOCAL_AI}/work/FlowHMR-app/FlowHMR` |
| 默认端口 | `60550`（`GET /api/info` 应返回 200） |
| 启停脚本 | `tools/windows/start-web.ps1 -ServerOnly`、`stop-web.ps1` |
| 安装检查 | `runtime/python.exe tools/windows/check_install.py` → JSON，含 `ready` 与 required/blocking |
| API | `GET /mocap`、`POST /mocap/start`、`POST /mocap/stop`、`POST /mocap/check` |
| 日志 | 启停 stdout/stderr 写入 `FlowHMR/logs/ws-*.log`；检查缓存 `logs/ws-check-install.json` |

### 启停流程

1. UI 点「启动」→ server 调用 `startMocap()`，用 `powershell -File start-web.ps1 -ServerOnly`（参数数组，无 shell 拼接）。
2. 轮询 `127.0.0.1:60550` 与 `/api/info` 直至就绪或超时（约 2 分钟）。
3. 点「停止」→ `stop-web.ps1`，等待端口释放；并发保护：`actionBusy` 阻止重复启停。
4. 健康时 UI 提供「在浏览器打开」→ `http://127.0.0.1:60550`。

### 硬件限制（UI 明示，非错误）

本机约 **8GB 显存**：仅 **固定机位** 素材可实用运行；**移动机位** 通常需 **17–32GB** 显存，应在外部机器处理后再导入。

### 后续可扩展

- 从 `config.json` 读取自定义端口 / 设备 `cuda:0`。
- 将 FlowHMR 作业接入 `jobs` 队列（视频上传、产物回写）。
- 与 `animate` 分区衔接（动作文件 → 运镜时间线）。

---

## Remix · FMW 中国风

| 项 | 说明 |
| --- | --- |
| 资料 | `D:\Local_AI\docs\FMW中国风Remix流程.md`（速查常量在 `@ws/core/remix/guide`） |
| REAPER | `{LOCAL_AI}/work/apps/REAPER/reaper.exe` |
| Kong Audio | `{LOCAL_AI}/work/apps/KongAudio` 下可执行文件 |
| 音色包 | `work/dl/remix/KA_Instant_China.zip`、`KA_Essential_China.zip` |
| 工程目录 | `work/projects/**/*.rpp` |
| API | `GET /remix`、`POST /remix/open` `{ "path": "相对路径.rpp" }` |

### 环境自检

分区展示 REAPER / Kong / 压缩包是否存在及大小；缺项以可读状态显示，不抛未捕获异常。

### 打开工程

`POST /remix/open` 使用 `spawn(reaper.exe, [绝对路径], { detached: true })` 拉起 REAPER；路径必须在 `work/projects` 内。

### 速查数据（core）

- BPM **132**，调性 **Fm**，安全五声音 **F、A♭、B♭、C、E♭**
- 旋律改音规则、和弦减法（去三音）见 `FMW_REMIX_GUIDE`

### 后续可扩展

- 一键解压音色包到 Kong 目录。
- 模板 `.rpp` 从文档参数生成。
- 导出成品 WAV 回 `projects/` 与 hub 串联。