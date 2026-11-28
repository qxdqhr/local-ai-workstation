# 换电脑部署清单（迁移指南）

> 2026-11-20 写。结论先说：**代码是可迁移的，环境不是。**
> 仓库里只有「代码 + 脚本 + 项目定义」，外部程序、模型权重、密钥全在本机，必须单独搬。

## 一、先跑一次自检

```powershell
cd D:\Local_AI\workstation
npm run doctor
```

它会把当前机器上「根目录 / 各数据目录 / python / ffmpeg / bili CLI / 需要人工带的文件」逐条
列成 ✔/✘。新机器上第一步就跑它，比对着报错猜快得多。

## 二、能直接拷的（体积小，直接搬）

| 路径 | 说明 |
| --- | --- |
| `workstation/` | 全部代码（`node_modules` 不用拷，到了新机器 `npm ci`） |
| `scripts/` | Python 渲染器 + 提示词库 + LoRA 清单 |
| `projects/` | 项目定义（`comic.json`/`script.json`/`animate.json`）。**产物图可选择性带**，面板图通常几百 MB |
| `docs/` | 决策记录、审计报告 |
| `config.json` | **必带**：`root`/`workstation`/`device`/服务端口 |
| `workstation/data/prompts/prompts.json` | 提示词库（角色真源） |
| `workstation/data/secrets/civitai-token.json` | Civitai token（本机凭据） |
| `workstation/data/schedule/plans.json` | 定时任务计划（不带就用默认 6 条） |
| `~/.dsh/.credentials.yaml` | DeepSeek key（热点出片要用） |

## 三、必须在新机器重建的（不能拷）

| 东西 | 原因 |
| --- | --- |
| `tools/ComfyUI`、`tools/GPT-SoVITS`、`tools/IndexTTS`、`tools/RVC`、`tools/UVR5`、`tools/demucs-env`、`tools/psd2live`、`tools/TripoSG`、`tools/YuE2-Studio` | 都是独立发行版/conda 环境，含本地编译产物 |
| `models/`（ComfyUI 底模、LoRA、VAE） | 几十 GB，拷过去也可能路径不匹配；`scripts/comic/loras.json` 按**文件名**索引，文件名必须一致 |
| `tools/lyric-grid` | Next 应用，`node_modules` 328MB；重装：`npm install && npm run build`，数据在 `data/lyric-grid/` 可单独拷 |
| `workstation/node_modules` | `npm ci` 重装 |
| Python 环境 | 见下节 |

## 四、环境依赖（新机器要装什么）

- **Node 24**（`better-sqlite3` 用 v12 的预编译包；Node 版本变了要重装）
- **Python 3.11**（脚本用 Pillow；conda 环境名 `GPTSoVits` / `rvc` 是自动探测的目标名）
- **ffmpeg**：`tools/ffmpeg/bin/ffmpeg.exe`，或设 `FFMPEG_DIR`
- **NVIDIA 驱动 + CUDA**（8GB 显存是这台机器的前提）
- Windows 字体 `msyh.ttc`（`scripts/comic/comic.py` 默认字体，Linux/macOS 要 `--fonts` 覆盖）

## 五、会踩的坑（按概率排序）

| # | 坑 | 症状 | 处理 |
| --- | --- | --- | --- |
| 1 | `config.json` 没带或 `root` 还是旧路径 | 服务起不来、产物写到奇怪的地方 | 改 `root`/`workstation`，或设 `LOCAL_AI_HOME` |
| 2 | `tools/` 没装全 | `npm run doctor` 里 comfy/indexTts/gptsovits 路径 ✘ | 按上表装，或改 `config.services` 关掉不用的 |
| 3 | conda 环境名不同 | `找不到 GPT-SoVITS 的 Python` | 设 `GPTSOVITS_PYTHON` / `RVC_PYTHON` / `COMFY_PYTHON` |
| 4 | bili CLI 不在预期位置 | 投稿失败 `bili 无输出` | 装 `bili`（scoop/npm），或设 `BILI_CLI`；2026-11-20 起已按 `~/.local/bin` → `~/.local/bin` → scoop shims → PATH 顺序找 |
| 5 | 旧的 `.workstation-web.lock` 没删 | 启动报「锁文件无效」 | 删 `D:\Local_AI\.workstation-web.lock` |
| 6 | LoRA / 底模文件名不一致 | 出图报「找不到模型」 | `scripts/comic/loras.json` 按文件名引用，改名后要同步 |
| 7 | `prompts.json` 没带 | 角色库空、出图没有人设 | 从旧机器拷 `workstation/data/prompts/` |
| 8 | 计划文件没带 | 定时任务回到默认值（周一 04:00 等） | 拷 `data/schedule/plans.json` |
| 9 | 用了 macOS/Linux | `explorer.exe`/`taskkill`/`netstat`/PowerShell 全无效 | 目前只支持 Windows |
| 10 | 中文路径 | 部分 Python 调用乱码 | 已设 `PYTHONUTF8`/`PYTHONIOENCODING`；新机器区域设置建议开 UTF-8 |

## 六、迁移后的验收顺序

1. `npm run doctor` —— 全部 ✔（除可选项）
2. `npm ci && npm run typecheck && npm test` —— 代码本身没问题
3. `npm run build && npm start` —— 能打开 `http://127.0.0.1:3000`
4. `GET /api/health` —— 队列/计划/磁盘结构正常
5. 开一个漫画项目点「出图」一格 —— 验证 ComfyUI 链路
6. 投稿页 `bili upload list` —— 验证 CLI
7. 词格工具 tab —— 验证 3100 子进程

## 七、可配置项（2026-11-20 补齐）

`config.json` 里这三段以前写死在代码里，现在都能配：

| 配置 | 作用 | 默认 / 环境变量 |
| --- | --- | --- |
| `fonts: string[]` | 中文气泡字体候选（按顺序取第一个存在的），通过 `--fonts` 传给 `comic.py` | 空 → 按平台猜（Windows 微软雅黑、macOS 苹方、Linux Noto CJK）；环境变量 `WS_FONTS`（`;`/`:` 分隔）追加 |
| `condaEnvs: string[]` | conda 的 `envs` 根目录候选（`<envs>/<环境名>/python.exe`） | 空 → `CONDA_ENVS_DIRS` → `CONDA_PREFIX` 反推 → 平台常见位置 |
| `dub.apiPort: number` | 有声漫画用的 GPT-SoVITS `api_v2` 端口 | 9880；环境变量 `DUB_API_PORT` 优先 |

例子：

```json
{
  "fonts": ["D:\\fonts\\SourceHanSansSC-Bold.otf"],
  "condaEnvs": ["E:\\conda\\envs"],
  "dub": { "apiPort": 9880 }
}
```

`scripts/comic/comic.py` 的 `DEFAULT_FONTS` 也补了 macOS / Linux 常见路径，单独手跑脚本不会「一个字体都找不到」。

## 八、还没解耦的地方（已知）

1. `work/scripts/*` 一批一次性脚本仍写死 `D:\anaconda3\envs\GPTSoVits\python.exe`（`work/` 不入库，属临时脚本，不影响工作站运行）
2. `tests/`、`docs/` 里还有少量旧机器路径示例（不影响运行）
3. 只支持 Windows：`explorer.exe`、`taskkill`、`netstat`、PowerShell 启动器都是 Windows 专有
