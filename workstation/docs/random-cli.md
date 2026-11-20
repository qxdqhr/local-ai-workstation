# 随机出图命令行工具

一行命令完成：随机提示词 → 随机 LoRA → 提交文生图作业 → 打印图片路径。

## 注册脚本

| npm 脚本 | 说明 |
|----------|------|
| `gen:random` | 主人日常随机出图 |
| `accept:random` | 验收模式（`--check` 断言，CI/回归用） |

## 基本用法

```bash
# 默认：抽 2 个 LoRA，896×1152，自动取第一个可用底模
npm run gen:random

# 工作站没起时自动拉起并出图（服务会常驻后台）
npm run gen:random -- --auto-start

# 自定义参数
npm run gen:random -- --count 3 --width 832 --height 1216 --model anima-v1.0

# 只预览抽到的提示词与 LoRA，不花 GPU
npm run gen:random -- --prompt-only

# 机器可读 JSON（自动化脚本用）
npm run gen:random -- --json

# 生成完用系统默认程序打开图片
npm run gen:random -- --open
```

## 参数一览

| 参数 | 默认 | 说明 |
|------|------|------|
| `--count` | `2` | 抽几个 LoRA（2 或 3） |
| `--width` / `--height` | `896` / `1152` | 输出尺寸（256–2048） |
| `--model` | 自动 | 底模 id；缺省时 `GET /api/models` 取第一个 |
| `--negative` | 空 | 负向提示词 |
| `--seed` | 空（随机） | 固定种子 |
| `--prompt-only` | false | 只打印提示词与 LoRA，不提交作业 |
| `--json` | false | 输出 JSON 对象 |
| `--open` | false | 完成后打开图片 |
| `--base-url` | `http://127.0.0.1:3000` | 工作站地址 |
| `--timeout` | `600` | 轮询超时（秒） |
| `--auto-start` | false | 工作站未启动时自动 `spawn` 拉起，detached 常驻 |
| `--check` | false | 验收断言（`accept:random` 内部开启） |

## 行为说明

1. **先检查工作站**：`GET {base-url}/` 不通时，无 `--auto-start` 则报错退出 `1`；有 `--auto-start` 则 detached 拉起 `node packages/web/server.mjs`（`LOCAL_AI_HOME`、`PORT=3000`），日志写入 `workstation/data/logs/web-auto-start.log`，轮询最多 90 秒。
2. **ComfyUI**：`--auto-start` 模式下若 ComfyUI 未响应，会 `POST /api/services/comfyui/start`；失败只警告。无 `--auto-start` 时仍只探测并警告。
3. **接口顺序**：`POST /api/prompts/random-pick` → `POST /api/loras/random-pick` → `POST /api/jobs` → 轮询 `GET /api/jobs/:id`。
4. **人类输出示例**：
   ```
   服务未启动，已自动拉起（PID 36584）
   ComfyUI 未启动，已通过 POST /api/services/comfyui/start 拉起…
   提示词：hatsune miku(vocaloid), 1girl, ...
   角色：hatsune_miku ｜ 剧情：xxx ｜ 作品：vocaloid
   LoRA：anima-rl-v0.1 (quality 1.0 hint) · Dark_Slider_Anima (slider 0.7 policy)
   作业：20261117-061350-96pu 状态：succeeded 耗时：70s
   图片：D:\Local_AI\projects\simple\jobs\...\output\image-0.png（1,133,711 字节）
   ```
5. **`--json` 字段**：`{ ok, jobId, status, prompt, picks, loras, seed, elapsedSec, imagePath, imageBytes, error, modelVersion }`。

## `--auto-start` 与常驻

- 子进程 `detached: true` + `unref()`，**CLI 退出后工作站继续运行**。
- **PID 位置**：`D:\Local_AI\.workstation-web.lock`（单行数字）。
- **启动日志**：`workstation/data/logs/web-auto-start.log`。

### 怎么停

```powershell
# 读 PID 并停止
$pid = Get-Content D:\Local_AI\.workstation-web.lock
Stop-Process -Id $pid -Force

# 或在运行 npm start 的终端里 Ctrl+C
```

推荐日常仍用 `D:\Local_AI\start_workstation.ps1` 或 `npm start`；`--auto-start` 适合「忘了开服务、想一条命令出图」的场景。

## 退出码

| 码 | 含义 |
|----|------|
| `0` | 成功（或 `--prompt-only` 预览成功） |
| `1` | 工作站服务不可用 / 自动拉起超时 |
| `2` | 作业失败、超时或验收断言未通过 |
| `3` | 命令行参数非法 |

## 验收

```bash
npm run accept:random
```

等同 `node scripts/gen-random.mjs --check`，断言至少一个 style/quality LoRA、`strengthSource` 合法、作业 succeeded 且有输出图。