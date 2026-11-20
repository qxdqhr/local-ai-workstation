# YuE2 Studio（本地 AI 音乐工作站）安装记录

> 2026-11-05 安装。来源：B站「生活作弊码」BV1KyJ26tEcx 介绍的 YuE2 Studio，官方仓库
> <https://github.com/timoncool/YuE2-Studio>（MIT，模型 CC BY-NC 4.0）。

## 1. 装在哪

| 项目 | 路径 |
|---|---|
| 程序（便携版，删目录即卸载） | `D:\Local_AI\tools\YuE2-Studio\` |
| 主程序 | `D:\Local_AI\tools\YuE2-Studio\YuE2-Studio.exe` |
| 模型 | `D:\Local_AI\tools\YuE2-Studio\data\models\yue2-cpp\` |
| 曲库 / 工程 | 同上目录下的 `data\`（library.sqlite、adapters、engine.log） |
| 下载缓存 | `D:\Local_AI\work-downloads\yue2\` |
| 安装脚本 | `D:\Local_AI\work\scripts\yue2_fetch.py`（下载+校验+解压） |
| MCP 客户端 | `D:\Local_AI\work\scripts\yue2_mcp.py`（127.0.0.1:8791/mcp） |

版本：**3.8.3 portable**，引擎 yue2.cpp commit `ec43393 (2026-10-26)`。

## 2. 装的模型（全部 SHA-256 校验通过，共 7.85 GB）

| 文件 | 大小 | 作用 |
|---|---|---|
| `YuE2-3B-Q8_0.gguf` | 3.55 GB | 品质档骨干（8G 显存官方推荐） |
| `YuE2-3B-Q6_K.gguf` | 2.74 GB | 均衡档骨干（软件自检也选它，8G 更稳） |
| `YuE2-Vae-F32.gguf` | 506 MB | VAE，各档共用 |
| `SheetSage2-Q8_0.gguf` | 101 MB | 乐谱识别（翻唱用） |
| `MERT-v2-FullSong-Q8_0.gguf` | 860 MB | 翻唱编码器 |
| `nar_lora_joint_v9.safetensors` | 134 MB | 解码器伴侣 |

studio 自检结果：`recommended_profile_id = balanced`（Q6_K），`engine_ready = true`。

## 3. 本机适配要点

- GPU：RTX 4070 Laptop，8 GB（7.99 GB），驱动 572.83 → 引擎走 **CUDA 12** 分支。
- `resources\yue2-cpp\` 里原本缺 `cublas64_12.dll` / `cublasLt64_12.dll`，
  已从本机 `D:\Program Files\cuda\bin` 拷进引擎目录（等价于官方“代理环境下手工放 DLL”的做法）。
- 想用 CUDA 13 分支需要驱动 ≥ 580，当前不动。

## 4. 用起来

1. 双击 `YuE2-Studio.exe`。首次界面是英文：左下齿轮 → Appearance → Language 选中文；
   设置 → Provider → 把模型源改成 **hf-mirror**（以后再下附件模型才不被卡）。
2. 模型档在设置 → Models 里切换：**Balanced(Q6_K)** 稳，**Quality(Q8_0)** 更保真但显存吃紧。
3. 生成前**关掉游戏 / ComfyUI**：8G 卡 + 别的东西一起抢显存会明显掉速。
4. 提速建议：solver 用 `ab2`（同步数约 2 倍速）、steps 24–32、先做短曲试听。

## 5. 已知实测（RTX 4070 Laptop 8G / Q6_K / 90 秒曲）

- 模型加载后常驻显存约 6.3–6.5 GB，整机占用 7.5/8.0 GB。
- AR（唱词码）阶段约 1.7 token/s，90 秒曲 2250 tokens。
- 有游戏在跑时明显变慢，先关掉再生成。

## 6. 自动化接口

studio 自带 MCP：`http://127.0.0.1:8791/mcp`（stdio 不需要，走 HTTP）。
`work/scripts/yue2_mcp.py tools|status|call <tool> <json>` 可直接驱动：
`song_create` 出曲、`song_job_get` 查进度、`models_status` 看模型档、`library_*` 管曲库。
