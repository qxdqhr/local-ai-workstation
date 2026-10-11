# Local_AI 工作站构建规格

本地 Next.js 服务，用来启动本目录里已有的 AI 工具，并按工具自己的接口提交作业、收回文件。需求访谈已闭合。下面第 2～6 节是要按此实现的规格。

相关流程：

- 念稿：[角色IndexTTS念稿流程.md](角色IndexTTS念稿流程.md)
- 翻唱：[角色AI翻唱流程.md](角色AI翻唱流程.md)

---

## 1. 已核对的现状

根目录 `D:\Local_AI`。权重在 `models/`，程序在 `tools/`，启动脚本在 `scripts/`。工作站不改这套分法，也不把权重复制进工具目录。

本机 GPU：NVIDIA GeForce RTX 4070 Laptop，8188 MiB。GPT-SoVITS / RVC 启动脚本已按 8GB 显存打开半精度（`is_half=True`）。文生图、建模、IndexTTS、RVC 训练不能同时常驻。

| 能力 | 程序 | 环境 | 启动 | 默认地址 | 现成调用面 |
|------|------|------|------|----------|------------|
| 文生图 | `tools/ComfyUI` | 系统 `py` / `python` | `scripts/start_comfyui_anima.ps1` | http://127.0.0.1:8188 | HTTP：`/prompt`、`/queue`、`/history`、`/view`。工作流 `user/default/workflows/基本图片生成.json` |
| 图生建模 | 同一套 ComfyUI，工作流不同 | 同上 | `scripts/start_comfyui_triposg.ps1` | 同一 8188 | 工作流 `图生建模-TripoSG.json`。另有 `图生建模-Hunyuan3D-2.json` |
| 图生建模（命令行） | `tools/TripoSG` | 脚本内 `cuda` + fp16 | 无统一启动脚本 | 无服务 | `scripts/inference_triposg.py`：`--image-input` → `.glb`。权重经联接指向 `models/triposg` |
| 念稿 | `tools/IndexTTS` | `tools/IndexTTS/.venv` | `scripts/start_indextts.ps1` | http://127.0.0.1:7860 | Gradio WebUI。程序化入口是 `indextts/infer_v2.py` 与 `infer_v2_5.py` 的 `IndexTTS2`，没有随启动脚本暴露的 HTTP API。日语走 IndexTTS-2.5 |
| 翻唱换声 / 训练 | `tools/RVC` | conda `rvc`（`D:\anaconda3\envs\rvc`） | `scripts/start_rvc.ps1` | http://127.0.0.1:7865 | Gradio WebUI。训练脚本 `train/train.py`、`train/train_index.py` |
| 人声分离 | GPT-SoVITS 自带 UVR5 | conda `GPTSoVits` | `scripts/start_uvr5.ps1` | http://127.0.0.1:9873 | Gradio。翻唱与念稿的前置步骤 |
| 歌声合成 | `tools/GPT-SoVITS` | conda `GPTSoVits` | `scripts/start_gptsovits.ps1` | WebUI http://127.0.0.1:9874 | 另有 `api_v2.py`，文档默认 `127.0.0.1:9880` 的 `GET/POST /tts`。当前启动脚本只开 WebUI，不开这个 API |

角色约定（已在用，示例角色 `saki`）：

| 用途 | 路径 |
|------|------|
| IndexTTS 参考音 | `models/voices/<角色>/ref.wav` |
| 训练干声 | `models/voices/<角色>/train_raw/*.wav` |
| RVC 权重 / 索引 | `models/rvc/weights/<角色>.pth`、`models/rvc/indexes/<角色>.index` |

`work/` 里已有 `saki_ep20`、`gptsovits-dl`，是零散工程目录，还不是统一产物根。`tools/demucs-env` 存在，README 与启动脚本都未接入。

ComfyUI 的文生图和 TripoSG 工作流共用 **一个进程、一个端口 8188**。`_comfyui.ps1` 发现端口已在听就不再启动第二份。

---

## 2. 架构

工作站是控制面，不是第二套模型运行时。Next.js 负责页面、作业记录、进程启停和调用各工具；推理仍发生在现有 Python 环境里。

```text
浏览器
  → Next.js（http://127.0.0.1:3000，仅本机）
       ├─ 服务台：启动 / 探活 / 打开原 WebUI / 停止
       └─ 作业队列：一次只跑一个占 GPU 的服务或作业
            → 适配器 → 工具 API 或子进程 → 文件落盘
```

| 作业 | 适配器 |
|------|--------|
| 文生图 | ComfyUI HTTP `/prompt`，工作流 `基本图片生成.json`。只替换正向、负向、种子、宽、高 |
| 建模 | 同一个 ComfyUI 进程上的 `图生建模-TripoSG.json`。只替换输入图、种子、目标面数 |
| 念稿 | `tools/IndexTTS/.venv` 里的 Python 调用 `IndexTTS2`。不操作 Gradio。情绪只用参考音自身 |
| 角色构建 · 去伴奏 | 子进程调用 GPT-SoVITS 自带 UVR（conda `GPTSoVits`），不点 9873 页面 |
| 角色构建 · 训练 | 子进程按 `run_train_saki.ps1` 的步骤调用 RVC（conda `rvc`），不点 7865 页面 |
| 翻唱换声、GPT-SoVITS 合成 | 第一版只在服务台打开原页面 |

同一时间只跑一个占 GPU 的服务或作业。队列空了就退出工作站拉起的进程。服务台「打开原页面」会启动并一直占着，直到手动停止。8GB 上半精度继续沿用各脚本里的现有开关。

工作站拉起的进程要能停：可追踪 PID，不自动弹浏览器。`scripts/start_*.ps1` 保留给手动排障。

---

## 3. 目录与页面

不放进 `tools/`，不放进 `models/`。

```text
D:\Local_AI\workstation\          # Next.js
  app/
  lib/adapters/
  data/jobs/                      # 作业状态。单用户，不用数据库
D:\Local_AI\work\jobs\<id>\       # 当次输入、日志、导出
```

角色文件仍只在 `models/`：

```text
models/voices/<角色>/
  ref.wav
  persona.txt          # 念稿页可改。合成时不读取
  build.txt            # f0_lo、f0_hi、lang。音高留空则不过滤。lang 默认 ZH
  train_raw/*.wav
  _work/<批次>/        # 音轨、人声、伴奏、切片。伴奏不进训练
models/rvc/weights/<角色>.pth
models/rvc/indexes/<角色>.index
```

页面：

1. 总览：服务端口、是否在听、谁占着 GPU、队列。
2. 文生图：正向、负向、种子、宽、高。种子留空则随机。结果图从 ComfyUI 取回。
3. 建模：上传图、种子、目标面数。下载 `.glb`。
4. 念稿：选角色、改语言、改人设、填写文稿，再合成 wav。
5. 角色构建：角色名、多段视频、UVR 模型、音高范围；试听切片；继续后训练。

没有翻唱作业页。换声和混音从服务台打开原来的 RVC / UVR 页面。

### 3.1 实际落地的路由（与上面 1~5 的对应关系）

第 1 条「总览」是当初的规划，实现时拆成了「导航首页 + 服务监听页」，
并且没把文生图/建模/念稿/角色构建做成独立页面（它们仍由作业接口承接）。现状：

| 路由 | 内容 | 说明 |
|------|------|------|
| `/` | 多工具导航 | 每工具一张卡，带状态摘要（作品数、服务在听数）。动态渲染 |
| `/status` | 服务监听 | 原根路由的启动器，行为与样式未改 |
| `/comic` | 漫画构建工作台 | 项目列表、分格编辑、预览、生成/拼页/校验/漂移 |

漫画工具的接入方式见 [角色漫画生成流程.md](角色漫画生成流程.md)：
编排与校验是 `workstation/lib/comic/`（TypeScript），绘图层是 `scripts/comic/comic.py`（Python）。

漫画作业**不走** `lib/queue.ts`：它是「一部漫画 = N 格顺序出图」，粒度与现有 4 类作业不同，
自带一份进程内轻量登记表（`workstation/lib/comic/jobs.ts`）+ SSE 进度流，
所以现有队列和 `/api/jobs` 完全没被改动。

---

## 4. 约束（实现时保持）

- 只监听 `127.0.0.1`。本机单用户，第一版不做账号系统。
- 工作站不内置模型权重，不改 ComfyUI / IndexTTS / RVC 上游目录结构；联接关系维持 README 里的约定。
- IndexTTS 用 `.venv\Scripts\python.exe`，不用 `uv run`。
- 代理环境变量按各 `start_*.ps1` 的方式清掉，避免 Gradio 走系统代理。
- ComfyUI 工作流里继续只存文件名，不写盘符。

---

## 5. 已确认

1. 第一版 = 服务台 + 能收回文件的作业。服务台覆盖现有启动脚本：ComfyUI、IndexTTS、RVC、UVR5、GPT-SoVITS（启停、探活、打开原页面）。作业有文生图、建模、手写文稿后念稿，以及角色构建（见第 9 条）。翻唱换声和成片混音仍留在原 WebUI，不进第一版作业。
2. 本机没有 Ollama、LM Studio，也没有对话模型权重。ComfyUI 里的 Qwen 是文生图文本编码器，不能拿来写稿。第一版因此不接写稿模型，见下面第 5 条。
3. GPU 作业强制互斥排队。同一时间只跑一个占显存的服务或作业。
4. 应用放 `D:\Local_AI\workstation`，监听 `http://127.0.0.1:3000`。当次输入、日志、导出放 `D:\Local_AI\work\jobs\<id>\`。角色参考音和权重仍只在 `models/`。

5. 第一版不接写稿模型。念稿页没有「生成文稿」按钮。文稿框由你填写或粘贴，改完再点合成，IndexTTS 这时才占 GPU。
6. 建模走 ComfyUI 工作流 `图生建模-TripoSG.json`（读图、`TripoSGLocalRun`、`SaveGLB`），与文生图共用 `8188`。不另建 TripoSG 虚拟环境。
7. 每个角色一份 `models/voices/<角色>/persona.txt`，并有默认语言。作业时可改语言。中文用 IndexTTS-2，日语用 IndexTTS-2.5。`saki` 的人设文件先空着。
8. 文生图表单只改：正向提示词、负向提示词、种子、宽、高。底模 Anima、Qwen 文本编码器、VAE、步数、cfg、采样器、批量（1）保持 `基本图片生成.json` 里的现值。
9. 念稿页人设框可读可改，写回 `persona.txt`。合成不读取人设。
10. 提交作业自动拉起所需进程。同服务连续作业复用；换 GPU 服务时先关再开；队列空了就退出。服务台「打开原页面」会一直占着，直到手动停止，期间其他 GPU 作业继续排队。
11. 建模表单：上传图片、种子、目标面数。步数 50、guidance 7 锁定在工作流里。
12. 念稿只用参考音自身情绪，第一版不加情绪控件。
13. 新角色从视频材料构建，不在页面上做「填名字 + 上传 ref.wav」的向导。一次作业可放多段视频。ffmpeg 抽出音轨后，用 UVR 去背景音乐，再用 RVC Slicer 切片（40 kHz，0.8～12 秒）。
14. 切片结束后停下试听。页面上删除串戏或杂音，点继续后，留下的片段写入 `models/voices/<角色>/train_raw/` 并开始训练。试听期间 GPU 进程退出，显存让出来；点继续后训练重新排队。
15. 已有模型时的优化：新片段并进 `train_raw`，清掉该角色旧实验和旧 `.pth`，从预训练权重整包重训，覆盖 `models/rvc/weights/<角色>.pth` 和 `models/rvc/indexes/<角色>.index`。参数锁定：40k、v2、rmvpe、200 epoch、batch 4、半精度。
16. 去背景音乐默认 `HP5_only_main_vocal`，本次作业可改成 `HP2_all_vocals`。
17. 每个角色一份 `models/voices/<角色>/build.txt`，记录最低/最高 Hz。构建页可改。留空则不做音高过滤。saki 现有脚本里的 165～420 Hz 不自动套到其他角色。

工作目录沿用 saki 的批次结构：`models/voices/<角色>/_work/<批次>/` 下放抽出的音轨、人声、伴奏和切片。伴奏只留在这里，不进训练。

18. 试听时可以标一条「用作参考音」。没标则在留下的片段里按文件大小从大到小排序，跳过最大的 5 条，取下一条写入 `ref.wav`。优化时如果没重新标，保留原来的 `ref.wav`。
19. 优化只试听这次新切出的片段。已在 `train_raw` 里的文件不重听，但会计入重训，页面显示已有干声总时长。
20. 试听主列表只放通过长度、静音和音高过滤的片段。另有「音高不符」一组，可以捞回主列表。
21. 留下的干声不足 5 分钟时警告，仍然可以开始训练。
22. 排队中的作业可以取消。正在跑的抽音、去伴奏或训练可以停止。停在训练中途时不替换现有 `.pth` / `.index`；已经写入 `train_raw` 的新片段保留。停在试听阶段时不写入 `train_raw`，也不改 `ref.wav`。

由以上条款直接推出、不再另问的实现约定：

- 首次构建会创建 `voices/<角色>/`、空的 `persona.txt`、`build.txt`、`train_raw/` 和 `_work/<批次>/`。
- 新角色 `lang=ZH`。`saki` 的 `build.txt` 写入已在用的 `f0_lo=165`、`f0_hi=420`，语言同样默认 ZH。之后在念稿页改语言。
- 失败的作业不自动续跑。`_work` 里已经落盘的文件保留。
- 权重、参考音、人设、`build.txt` 以 `models/` 为准。`work/jobs/<id>/` 放日志、输入清单和当次导出。

## 7. 启动

```powershell
cd D:\Local_AI\workstation
npm run dev
```

浏览器打开 http://127.0.0.1:3000 。只监听本机。
