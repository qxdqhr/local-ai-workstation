# Local_AI

本地模型与工具的集中目录。权重放在 `models/`，程序放在 `tools/`，互不混放。

角色流程文档：

- 念稿（IndexTTS）：[docs/角色IndexTTS念稿流程.md](docs/角色IndexTTS念稿流程.md)
- AI 翻唱（RVC + UVR）：[docs/角色AI翻唱流程.md](docs/角色AI翻唱流程.md)
- 漫画（ComfyUI + Anima）：[docs/角色漫画生成流程.md](docs/角色漫画生成流程.md)
- 人声旋律转 Vocaloid 工程（计划）：[docs/人声旋律转Vocaloid工程计划.md](docs/人声旋律转Vocaloid工程计划.md)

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
├── workstation\                 # 工作站引擎与 DSH 插件。界面在 DSH 里打开；
│                                #   命令行见 docs/角色漫画生成流程.md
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
