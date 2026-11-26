# Local_AI

本地模型与工具的集中目录。权重放在 `models/`，程序放在 `tools/`，互不混放。

> **状态**：Windows 预览版开发中。代码采用 [Apache-2.0](LICENSE)；
> 第三方工具/模型/权重不在仓库内，见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
> 配置只有一份：[config.json](config.json)（模板 [config.example.json](config.example.json)）。
> Windows 引导：[scripts/install-preview.ps1](scripts/install-preview.ps1)；环境自检：`npm run doctor`。

## 文档索引

设计与流程文档统一在 **[docs/README.md](docs/README.md)**（17 篇，按用途分组：插件化 / 生产流程 / 角色能力 / 调研 / 提示词）。

本文件只讲**目录、权重、启动**这些「怎么跑」的部分。

## 目录地图（2026-10-21 更新）

| 目录 | 约占用 | 作用 | 备注 |
| --- | --- | --- | --- |
| `models\` | 56.9 GB | 所有权重，按工具分类 | 见下方结构树 |
| `tools\` | 60.1 GB | 各工具的代码与 Python 环境 | 权重不在这里，靠 junction 指过去 |
| `projects\` | 1.0 GB | 工程（分格、成片、配音、`jobs\`）+ `simple\` 单次作业 | 一部漫画一个目录 |
| `workstation\` | — | 本地 Next.js 工作站、共享引擎及旧插件适配 | `packages\{core,server,ui,web,plugin}` |
| `agent\` | 1.5 GB | DSH Desktop 安装目录 | 别动 |
| `docs\` | 0.3 GB | 设计 / 流程 / 调研文档 | 索引见 [docs/README.md](docs/README.md) |
| `scripts\` | 0.2 MB | 启动脚本（ComfyUI / TTS / RVC / 重启 DSH） | `comic\comic.py` 是漫画绘图层 |
| `skills\` | 极小 | 技能包（如 `comic-pipeline`） | |
| `cache\` | 662 MB | pip / npm / 各类临时缓存 | 可随时清 |

**顶层文件**

| 文件 | 作用 |
| --- | --- |
| `start_workstation.cmd` / `.ps1` | 启动工作站（拉起后端） |
| `start_desktop.cmd` | 打开 Windows 桌面客户端，支持托盘后台运行 |
| `ComfyUI-公网访问.bat` + `frpc ComfyUI.lnk` | 内网穿透，把 ComfyUI 暴露到公网 |
| `.gitignore` | 忽略大权重、产物 |

## 已清理（2026-10-21）

删掉了这些**确认冗余**的东西，共回收约 **5.3 GB**：

- `tools\psd2live\` 三个压缩包（260 MB）—— 解压产物都在，zip 纯冗余
- `work\gptsovits-dl\pretrained_models.zip`（4.35 GB）—— 已解压到 `models\gptsovits\pretrained_models`
- `work\gptsovits-dl\G2PWModel.zip`（562 MB）—— 已解压到 `models\gptsovits\G2PWModel`
- 54 个空缓存目录（Chrome profile、IndexTTS 下载残留）
- `workstation\packages\plugin\workstation\` —— 误建的嵌套目录（脚本在错误 cwd 下跑出来的）
- `_fit-backup\`、`acl-reports\`、`acl-recovery\` —— 修图对照与沙箱 ACL 修复留档，确认不再需要
- `.preview\` —— 预览工具遗留的 headless Chrome profile（先结束 8 个残留进程才删掉）
- `work\cursor-smoke\`
- `refs\` —— 3 MB 参考图（`si_endfield` 3 张 + 空目录 `hanami_ume`），代码里无引用，已删
- `media\` —— 全局背景音乐库，改成项目级（`projects\comic\<项目>\media\bgm\`）后删除

**保留没删**：`work\gptsovits-dl\open_jtalk_dic*.tar.gz`（22 MB）和 `nltk_data.zip`（9.5 MB）—— 没找到解压目标，留着更稳。

> 2026-10-21 晚补充清理：`work\` **整个目录已删除**（`gptsovits-dl` 的 3.1 GB torch 安装包、`saki_ep20` 的 536 MB demucs 中间数据、158 个调试脚本与截图），
> 素材原件都在 `D:\Resource`，可随时重建。代码里对 `work\` 的引用已全部清掉，单次作业改落 `projects\simple\jobs\`。
> D 盘可用从 175.2 GB 涨到 **178.9 GB**。

## 背景音乐放在哪（2026-10-21 调整）

**只在项目里**，没有全局库了：

```
projects\comic\<项目名>\media\bgm\     ← 唯一位置
```

为什么这么做：不同片子配不同音乐，放全局容易选错；跟着项目走，备份和删项目都不会牵连。

- 界面「刷新曲目」会带上当前项目名去问后端，只列这个项目的曲子
- 项目还没建 `media/bgm` 时列表为空，不报错
- 合轨只重编音频（`-c:a aac`），画面 `-c:v copy` 不二次压缩
- 示例：`projects\comic\hanami_training_8p\media\bgm\`（含 `README.md` 与两首测试曲）

## 作业产物放在哪（2026-10-21 调整）

**跟着工程走**，不再堆在公共目录：

```
projects\comic\<项目名>\jobs\<作业 id>\
├── log.txt              这一轮的日志
└── output\
    ├── animate.mp4      最终成品（同时会拷一份到工程根 animate\）
    ├── animate.silent.mp4 / .nosub / .interp / .bgm    各阶段中间片
    ├── clips\           每格运镜片段
    ├── audio\           对齐后的配音
    └── subs\            字幕条与烧录中间片
```

- **有工程的作业**（动画、漫画相关）→ `projects/comic/<项目>/jobs/<id>/`
- **没工程的作业**（单图文生图、单句念稿）→ `projects\simple\jobs\<id>\`
- **有声漫画的单句试听** → 直接写进项目 `dub\lines\<格>_<序号>.wav`，不占 work
- **角色构建/训练** → `models\voices\<角色>\_work\<id>\`
- 作业记录（状态、引用的产物目录）在 `workstation\data\jobs\<id>.json`
- 删工程 = 连中间产物一起清掉；不需要再单独去 work 里扫

> projects\simple\ 专门收「单次作业」：没有工程归属的单图、单句念稿都落这里，和工程同级，一起备份。
>
> **2026-10-21 已完成迁移**：9 个历史作业从 `work\jobs\` 搬进 `hanami_training_8p\jobs\`，记录里的绝对路径同步更新；
> 另外清掉 3 个没有记录的孤儿目录（约 2 MB）。现在 `work\jobs\` 是空的，只等新的无工程作业进来。


角色流程文档：

- 念稿（IndexTTS）：[docs/archive/角色IndexTTS念稿流程.md](docs/archive/角色IndexTTS念稿流程.md)
- AI 翻唱（RVC + UVR）：[docs/archive/角色AI翻唱流程.md](docs/archive/角色AI翻唱流程.md)
- 漫画（ComfyUI + Anima）：[docs/archive/角色漫画生成流程.md](docs/archive/角色漫画生成流程.md)
- 人声旋律转 Vocaloid 工程（计划）：[docs/archive/人声旋律转Vocaloid工程计划.md](docs/archive/人声旋律转Vocaloid工程计划.md)

```
D:\Local_AI
├── models\                      # 所有权重（按工具分类）
│   ├── comfyui\
│   │   ├── checkpoints\         # Anima、Hunyuan3D-2
│   │   ├── loras\
│   │   ├── text_encoders\       # Qwen
│   │   └── vae\
│   ├── indextts\
│   │   ├── IndexTTS-2\
│   │   └── IndexTTS-2.5\
│   ├── gptsovits\
│   │   ├── pretrained_models\
│   │   └── G2PWModel\
│   ├── uvr\                     # UVR5 分轨权重（HP2/HP5/DeEcho 等）
│   ├── rvc\
│   │   ├── assets\              # hubert / rmvpe / pretrained / pymss
│   │   ├── weights\             # 角色 .pth（推理）
│   │   └── indexes\             # 角色 .index
│   ├── voices\                  # 角色人设（IndexTTS 参考音 + 训练干声）
│   │   └── _template\
│   └── triposg\
│       ├── TripoSG\
│       └── RMBG-1.4\
├── tools\                       # 程序、环境（不含大权重）
│   ├── ComfyUI\
│   ├── IndexTTS\
│   ├── GPT-SoVITS\              # conda: GPTSoVits；内含 UVR5 WebUI
│   ├── RVC\                     # conda: rvc；翻唱换声
│   └── TripoSG\
├── cache\                       # pip 等缓存（避免占满 C:）
├── projects\comic\<项目>\        # 漫画：comic.json / layout.json / panels\ / pages\
├── workstation\                 # 工作站引擎与本地 Next.js 网页；
│                                #   命令行见 docs/archive/角色漫画生成流程.md（已归档，现行看 workstation/docs/decisions-comic-workflow.md）
└── scripts\
    ├── comic\comic.py           # 漫画绘图层（拼页、中文气泡），由 Node 调用
    ├── start_comfyui_anima.ps1
    ├── start_comfyui_triposg.ps1
    ├── start_indextts.ps1
    ├── start_gptsovits.ps1
    ├── start_uvr5.ps1
    └── start_rvc.ps1
```

## 为什么 ComfyUI 权重不放进 tools/ComfyUI/models

ComfyUI 默认仍保留 `tools/ComfyUI/models/<类型>/` 空目录，避免破坏目录约定。实际权重通过 `tools/ComfyUI/extra_model_paths.yaml` 指向 `models/comfyui/`。工作流里只存文件名（如 `anima-base-v1.0.safetensors`），不写死盘符。

IndexTTS / TripoSG / GPT-SoVITS / RVC / UVR 的推理脚本使用相对路径，因此在工具目录里做了 **目录联接**（junction），不改上游加载逻辑：

- `tools/IndexTTS/checkpoints_2` → `models/indextts/IndexTTS-2`
- `tools/TripoSG/pretrained_weights` → `models/triposg`
- `tools/GPT-SoVITS/GPT_SoVITS/pretrained_models` → `models/gptsovits/pretrained_models`
- `tools/GPT-SoVITS/GPT_SoVITS/text/G2PWModel` → `models/gptsovits/G2PWModel`
- `tools/GPT-SoVITS/tools/uvr5/uvr5_weights` → `models/uvr`
- `tools/RVC/assets` → `models/rvc/assets`
- `models/rvc/assets/weights` → `models/rvc/weights`
- `models/rvc/assets/indices` → `models/rvc/indexes`

## 角色虚拟歌姬约定

一个角色三套文件（名称一致）：

| 用途 | 路径 |
|------|------|
| IndexTTS 参考音 | `models/voices/<角色名>/ref.wav` |
| RVC 推理模型 | `models/rvc/weights/<角色名>.pth` |
| RVC 检索索引 | `models/rvc/indexes/<角色名>.index` |
| 训练干声（可选） | `models/voices/<角色名>/train_raw/*.wav` |

模板说明见 `models/voices/_template/README.txt`。

翻唱流程：`原曲 → UVR5 分轨 → RVC(角色.pth) 换声 → DAW 叠伴奏`。

## 配置

配置只有一份：项目根目录 `config.json`（`config.example.json` 是模板，真实配置不入库）。
里面只剩：root、workstation、device、6 个服务端口/启用开关、下载设置、界面语言。

工作站网页的「工作站设置」页可以直接改；改完重启对应服务即可。

**不再有这三项（2026-10-22 精简）**

| 去掉的 | 现在怎么做 |
| --- | --- |
| `ffmpegDir` | ffmpeg **内聚**在 `tools/ffmpeg/bin`（ffmpeg/ffprobe/ffplay），代码直接指这里，找不到才退回 PATH |
| `python.*` | 全部自动探测：ComfyUI 找 `tools/ComfyUI/.venv` 或 PATH 里带 torch 的 python；IndexTTS 找 `tools/IndexTTS/.venv`；RVC / GPT-SoVITS 找 conda 的 `rvc` / `GPTSoVits` 环境。要强行指定用环境变量 `COMFY_PYTHON` / `INDEXTTS_PYTHON` / `RVC_PYTHON` / `GPTSOVITS_PYTHON` |
| `features`（能力开关） | 入口恒定，不再有开关 |

同时 Live2D 整套（引擎 / 页面 / 路由 / 工具 / 预设脚本）已移除；`projects/live2d` 里的旧数据没动。

旧 `workstation/data/launcher-ports.json` 已不再读取，端口以 `config.json` 为准。

## 工作站网页

双击 `start_desktop.cmd` 打开 Windows 桌面客户端。关闭主窗口会保留托盘和任务，退出行为取决于后端由谁启动。浏览器入口仍可用 `start_workstation.cmd`。安装、退出和打包方式见 [工作站说明](workstation/README.md)。
关闭网页只关视图，不会停止服务或作业；在启动终端按 Ctrl+C 停止。切换前先停用旧 DSH 工作站插件。

迁移说明见 [Next.js 迁移计划](workstation/docs/archive/NEXTJS-MIGRATION-PLAN.md)。旧独立窗口设计文档保留作历史记录。

## 启动

```powershell
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_comfyui_anima.ps1
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_comfyui_triposg.ps1

# IndexTTS（中文 / IndexTTS-2）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_indextts.ps1

# IndexTTS 日语（自动切到 2.5；需先有 IndexTTS-2.5 权重）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_indextts.ps1 -Language JA

# 没有 2.5 权重时首次自动下载
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_indextts.ps1 -Language JA -DownloadIfMissing
```

`-Language` 可选：`ZH` / `EN` / `JA` / `AR` / `ES`（也可用 `日语`）。`JA/AR/ES` 会自动使用 IndexTTS-2.5。  
IndexTTS 请使用 `.venv\Scripts\python.exe`，不要用 `uv run`（会按 lock 重新拉 torch）。

```powershell
# GPT-SoVITS（主 WebUI，默认 http://127.0.0.1:9874）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_gptsovits.ps1

# 英文界面
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_gptsovits.ps1 -Language en_US

# UVR5 人声/伴奏分离（复用 GPT-SoVITS，默认 http://127.0.0.1:9873）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_uvr5.ps1

# RVC 翻唱换声（默认 http://127.0.0.1:7865）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_rvc.ps1
```

- GPT-SoVITS / UVR5：conda 环境 `GPTSoVits`（Python 3.10）
- RVC：conda 环境 `rvc`（Python 3.12 + torch 2.7.1+cu118）。角色 `.pth` 放入 `models/rvc/weights/`
- 未安装官方 UVR C: 安装包；分轨统一走 GPT-SoVITS 自带 UVR5
