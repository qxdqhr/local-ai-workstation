# 漫画转动画 · C 方案（云 GPU + Wan2.2 图生视频）调研

> 记录日期：2026-10-20
> 背景：本地 RTX 4070 Laptop 8 GB / 16 GB RAM，无法在可接受时间内跑 Wan2.2 I2V-A14B
> 状态：**方案调研 + 实操步骤表**，尚未实际租用验证
> 配套文档：`A-2.5D运镜调研.md`（本地动态漫画管线，已跑通）

---

## 0. 结论先行

1. **本地 8 GB 不适合**跑 14B 级视频模型（显存账见第 1 节）；5B 级能跑但慢、画质打折，只适合本地试水。
2. **云租卡是最优性价比**：24 GB 卡跑 Wan2.2 I2V-A14B + 你已有的 4 步 LoRA，单条 2–3 秒片段 **0.1–0.3 元**。
3. **阿里云够用，但不是首选**：技术上完全能跑（A10 24 GB / L20 48 GB），优势是 ModelScope 内网和开票合规，劣势是价格约为 AutoDL 的 3–5 倍、GPU 配额需申请、镜像要自建。
4. **推荐路径**：先用 **AutoDL 租 2 小时（≈5 元）**，跑 3 条看质量；确认后再决定长期租哪家。

---

## 1. 为什么本地 8 GB 不行（显存账）

| 模型 | 权重（fp8/近似） | 配套 | 峰值显存 | 8 GB 结论 |
| --- | --- | --- | --- | --- |
| Wan2.2 I2V-**A14B** | ~14 GB | umt5 6.7 GB + VAE 1.4 GB | 20 GB+ | **不可行**（block-swap 可硬撑，但 16 GB 内存不够缓存，单条 20–40 分钟） |
| Wan2.2 TI2V-**5B** | ~5 GB | 同上（可用小号文本编码器） | 10–12 GB | 勉强（fp8 + offload，2 秒 720p 约 5–10 分钟/条） |
| LTX-Video 2B | ~4 GB | 内置 | 8–10 GB | 可行但画质/一致性弱 |
| CogVideoX-2B | ~4 GB | 需 offload | 8–10 GB | 可行，二次元保真度一般 |
| AnimateDiff（SD1.5） | ~2 GB | SD1.5 底模 | 8 GB | 流畅，但**画风与 anima-base（SDXL 级）不匹配** |

> 另一个硬约束是 **16 GB 系统内存**：任何 offload 方案都要拿内存当权重缓存，8 GB 显存 + 16 GB 内存的组合基本判死 14B。

---

## 2. 现有资产可复用清单（省下大量准备时间）

从 `D:\Local_AI\models\comfyui` 实盘扫描：

| 资产 | 状态 | 在 C 方案中的作用 |
| --- | --- | --- |
| `loras\wan2.2_i2v_lightx2v_4steps_lora_v1_low_noise.safetensors` | ✅ 已有 | Wan2.2 I2V-A14B 的 4 步加速（低噪分支） |
| `loras\wan2.2_i2v_lightx2v_4steps_lora_v1_high_noise.safetensors` | ✅ 已有 | 同上（高噪分支） |
| `vae\wan_2.1_vae.safetensors` | ✅ 已有 | 可配合 Wan2.1/2.2 系列 |
| `checkpoints\anima-base-v1.0.safetensors` + 17 个风格/角色 LoRA | ✅ 已有 | 出分格图的底模，云上同款可保持画风一致 |
| `checkpoints\hunyuan3d-dit-v2.safetensors` | ✅ 已有 | 3D 建模（TripoSG），与本方案无关 |
| 分格图 | ✅ `projects/comic/*/panels/*.png`（896×1152） | I2V 的输入 |
| 英文提示词 | ✅ `comic.json` 的 `scene` 字段 | 直接当 I2V prompt |
| 配音链路 | ✅ IndexTTS 20.8 GB / GPT-SoVITS 5.2 GB / RVC 5.1 GB / UVR | 后处理配音 |

**缺的只有**：Wan2.2 扩散主模型 + umt5 文本编码器（约 21 GB 下载）。

---

## 3. 平台对比（价格为 2026-10 参考值，以控制台为准）

| 平台 | 24 GB 卡 | 参考单价 | 优势 | 劣势 |
| --- | --- | --- | --- | --- |
| **AutoDL** | RTX 4090 24 GB | ¥2.1–2.5/小时 | 社区镜像有 ComfyUI + Wan2.2，5 分钟开跑；按小时计费 | 热门卡需排队；无发票流程简单 |
| **阿里云 ECS gn7i / PAI-DSW** | A10 24 GB | 按量 ¥8–12/小时，抢占 ¥3–5/小时 | ModelScope 内网下载极快、可开票、合规稳定 | 贵 3–5 倍；GPU 配额申请 1–2 天；镜像自建 |
| 火山引擎 | 4090 24 GB | ¥3–5/小时 | 有 ComfyUI 镜像，国内网络好 | 库存一般 |
| 腾讯云 GN7 | A10 24 GB | ¥6–10/小时 | 稳定 | 偏贵 |
| **RunPod** | RTX 4090 24 GB | $0.34–0.44/小时（≈¥2.4–3.1） | 便宜、按秒计费、机器多 | 跨境；权重需从 hf-mirror 拉 |
| Vast.ai | 4090 24 GB | $0.25–0.40/小时 | 最便宜 | 机器质量参差，售后弱 |
| Lambda / Paperspace | A10/4090 | $0.5–0.8/小时 | 稳定 | 跨境，价格中等 |

---

## 4. 阿里云专项分析

**够不够：够。** A10 24 GB 跑 Wan2.2 I2V-A14B fp8 没问题；L20 48 GB 更宽裕。

**它的真实优势**
- **ModelScope（魔搭）内网**：Wan2.2 官方权重在魔搭有镜像，ECS 内网下载 21 GB 通常几分钟，比公网快一个数量级。
- 开票、合规、可用性 SLA —— 如果这部漫画以后要商业化，这条很重要。
- 抢占式实例可把成本压到 ¥3–5/小时。

**它的真实劣势**
- 同卡型单价约是 AutoDL 的 3–5 倍。
- GPU 实例**经常没库存**，需要先提配额申请（1–2 天）。
- 不提供「开箱即用」的 ComfyUI + Wan2.2 镜像，需要自己装（或从 ModelScope 找社区镜像）。
- A10 算力弱于 4090：720p / 2 秒片段约 **60–90 秒/条**（4090 约 15–25 秒）。

**什么时候选它**：需要发票/合规、或要长期稳定跑批量、或想利用 ModelScope 内网带宽。
**什么时候别选**：只是想试效果、或短期出片 —— 用 AutoDL。

---

## 5. 实操步骤表

| # | 步骤 | 具体动作 | 耗时 | 成本/注意 |
| --- | --- | --- | --- | --- |
| 0 | 素材准备（本地） | 从 `panels/*.png` 导出分格；先出**无气泡版**；`comic.json` 的 `scene` 直接当 prompt | 10 分钟 | 0 元 |
| 1 | 注册/配额 | AutoDL 5 分钟；阿里云需实名 + **GPU 配额申请（1–2 天）** | 5 分钟–2 天 | — |
| 2 | 开实例 | 显存 **≥24 GB**（4090/L20/A10），系统盘 **≥100 GB**，镜像选带 ComfyUI | 5 分钟 | 按量计费 |
| 3 | 放权重 | `wan2.2_i2v_A14B_fp8`(~14 GB) + `umt5_xxl_fp8`(~6.7 GB) + `wan2.2_vae`；复用已有 lightx2v 4 步 LoRA | 10–30 分钟 | 21 GB 下载 |
| 4 | 建工作流 | `WanImageToVideo` + 高/低噪 4-step LoRA；分辨率 896×1152 或 720p；2–4 秒 | 15 分钟 | 一次性 |
| 5 | 批量出片 | 脚本遍历 `panels/*.png`，落 `output/` | 每格 15–25 秒（4090） | 100+ 条/小时 |
| 6 | 回传 | `scp` / `rclone` 到 `D:\Local_AI\work\video\<project>\` | 2 分钟 | — |
| 7 | 本地后处理 | 走 A 管线：补运镜镜头 + 插帧 + IndexTTS 配音 + 字幕 + 拼接 | 10 分钟 | 0 元 |
| 8 | **关机** | 按量实例用完立刻停；设置自动关机 | — | **最大的成本坑** |

---

## 6. 权重清单与下载源

| 文件 | 大小 | 来源 | 放置目录 |
| --- | --- | --- | --- |
| `wan2.2_i2v_A14B_fp8_e4m3fn_scaled...safetensors` | ~14 GB | ModelScope（阿里云内网）/ hf-mirror | `models/diffusion_models/` |
| `umt5_xxl_fp8_e4m3fn_scaled.safetensors` | ~6.7 GB | 同上 | `models/text_encoders/` |
| `wan2.2_vae.safetensors` | ~1.4 GB | 同上 | `models/vae/` |
| `wan2.2_i2v_lightx2v_4steps_*`（已有） | 小 | 本地 | `models/loras/` |

> 国内直连 `huggingface.co` 会超时，用 `hf-mirror.com` 或 ModelScope；脚本里给 urllib 加浏览器 UA，否则 hf-mirror 返回 403。

---

## 7. 成本模型（以 8 格漫画、约 24 秒成片计）

| 方案 | 单次总耗时 | 单条成本 | 备注 |
| --- | --- | --- | --- |
| A 本地 2.5D | 10 分钟 | ≈0 元 | 角色不动 |
| B 本地 TI2V-5B | 40–80 分钟 | ≈0 元 | 动作弱 |
| **C 云 4090 + A14B** | 15 分钟 | **3–5 元/整本**（含开机、下载、试错） | 量产摊薄后 0.1–0.3 元/条 |
| D 商业 API（可灵/即梦/Vidu/万相） | 5 分钟 | 10–25 元/整本 | 一致性靠抽卡 |

商业 API 按秒计费约 0.3–1 元/秒，适合「只做几个关键镜头」或没有运维条件时。

---

## 8. 风险与坑

1. **忘记关机**：按量实例开一夜 ≈ 数十元，务必设自动关机。
2. **显存不足报错**：A14B fp8 在 24 GB 上跑 720p 时，若同时跑高分辨率 VAE 解码容易 OOM，建议分块解码。
3. **一致性**：I2V 对输入的依赖很强，分格图之间的角色偏移会被放大；建议同一角色使用同一 LoRA 权重与 seed 基线。
4. **气泡/文字**：务必用无气泡原图喂视频模型，否则字幕会被模型「画进」画面。
5. **原创性/合规**：若用商业 API，注意平台内容审核与版权条款。
6. **跨境网络**：RunPod/Vast 拉 HF 权重可能很慢，建议先在本地打包上传，或用 hf-mirror。

---

## 9. 推荐路线

```
第 1 步（本周）   AutoDL 租 2 小时（≈5 元），跑 3 条 I2V 看质量
                  ↓ 质量可接受
第 2 步           整本 8 格批量出片（≈3–5 元），回本地走 A 管线做后处理
                  ↓ 需要长期/开票
第 3 步           迁到阿里云（ModelScope 内网 + 抢占式实例）
```

**判断质量的关键**：角色脸部是否稳定、动作幅度是否自然、背景是否跟着动（而不是整张图平移）。这三条过了，才值得投云成本。

---

## 10. 落地操作手册（一步步照做）

> 2026-10-22 补充：Wan3 没有开源权重，自建只能用 Wan2.2。以下按 Wan2.2 I2V 双分支写。

### 0. 先算清下载量（比原估算大）

Wan2.2 I2V 是**双分支**（high noise + low noise），两个都要：

| 文件 | 大小 |
| --- | --- |
| `wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors` | 14.29 GB |
| `wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors` | 14.29 GB |
| `umt5_xxl_fp8_e4m3fn_scaled.safetensors` | 6.74 GB |
| `wan2.2_vae.safetensors` | 1.41 GB |
| **合计** | **≈ 36.7 GB** |

本地已有的（不用重下）：`wan2.2_i2v_lightx2v_4steps_lora_v1_{high,low}_noise.safetensors`（各 1.14 GB）。

**系统盘至少 150 GB**，别按 100 GB 开。

### 1. 本地准备（10 分钟）

1. 从 `projects/comic/<项目>/panels/` 挑要动的格子，**确保是无气泡图**
2. `comic.json` 里每格的 `scene` 抄出来当 prompt
3. 打成一个 zip（图 + 一个 prompts.txt），后面用 JupyterLab 上传

### 2. 开机（5 分钟）

1. AutoDL 注册、实名、充值 50 元
2. 镜像市场搜 **ComfyUI**，选带 Wan2.2 的社区镜像
3. 卡型 **RTX 4090 24 GB**，系统盘 **150 GB**
4. 开机，进 JupyterLab → 新开终端

### 3. 下权重（20–40 分钟，走镜像站）

```bash
cd ~/autodl-tmp
pip install -U "huggingface_hub[cli]"
export HF_ENDPOINT=https://hf-mirror.com

BASE=Comfy-Org/Wan_2.2_ComfyUI_Repackaged
hf download $BASE --include "split_files/diffusion_models/wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors" --local-dir ./wan
hf download $BASE --include "split_files/diffusion_models/wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors" --local-dir ./wan
hf download $BASE --include "split_files/text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors" --local-dir ./wan
hf download $BASE --include "split_files/vae/wan2.2_vae.safetensors" --local-dir ./wan
```

> 注意：`wan_2.1_vae.safetensors` 我们本地有，但 **Wan2.2 要用 `wan2.2_vae`**，别混用，混了会偏色。

### 4. 摆放 + 上传本地资产

```bash
M=$(find / -maxdepth 4 -type d -name "models" -path "*ComfyUI*" | head -1)
cp ./wan/split_files/diffusion_models/*.safetensors $M/diffusion_models/
cp ./wan/split_files/text_encoders/*.safetensors    $M/text_encoders/
cp ./wan/split_files/vae/*.safetensors              $M/vae/
```

本地两个 LoRA（2.28 GB）用 JupyterLab 拖上传，放到 `$M/loras/`；
分格图放 `ComfyUI/input/`。

### 5. 建工作流（一次性，15 分钟）

节点链：

```
Load Image → WanImageToVideo(prompt, 896x1152, length=33)
            ├── KSamplerAdvanced #1 (high noise, start 0, end 2, steps 4, cfg 1.0)
            └── KSamplerAdvanced #2 (low  noise, start 2, end 4, steps 4, cfg 1.0)
            → VAEDecode(wan2.2_vae) → VHS_VideoCombine(16 fps)
```

两条分支各自挂对应的 lightx2v LoRA（high_noise 分支用 high LoRA），`LoraLoaderModelOnly` 强度 1.0。

保存成 `wan22_i2v_4step.json`，之后批量只换图片名和 prompt。

### 6. 批量出片

用 ComfyUI 的 `/prompt` 接口跑脚本（本地写一份，传上去改路径即可）：

```bash
python batch.py --panels ./input --prompt-file prompts.txt --out ./output
```

- 单条 33 帧 896×1152：4090 约 **40–90 秒**（首条含模型加载，之后快）
- 8 格大约 10 分钟

### 7. 回传 + 关机（别忘）

```bash
# 本机执行
scp -r -P <端口> root@<实例地址>:/root/autodl-tmp/output ./wan-clips
```

然后在实例里：

```bash
shutdown now        # 或 AutoDL 控制台点关机
```

AutoDL 关机后只收存储费，GPU 不计费。**开一夜 ≈ 几十块**，务必设个 `shutdown -h +120` 兜底。

### 8. 本地后处理

拿回来的 clips 走现有管线：

1. `ws_comic animate` 加运镜/补帧
2. `ws_dub` 配音 + 字幕
3. BGM 节点混音

这样云上只负责「图 → 会动的短片」，剪辑和声音仍在本地。

### 9. 每一步的验收标准

| 步骤 | 怎么算成功 |
| --- | --- |
| 下权重 | 四个文件都在，`du -sh` 约 37 GB |
| 摆放 | ComfyUI 下拉框能看到 high/low 两个 diffusers 和 umt5 |
| 工作流 | 跑通第一张图，输出 mp4 能播 |
| 批量 | 8 个 mp4，时长一致，无黑帧 |
| 回传 | 本地 `wan-clips/` 里数量和云上一致 |

---

## 11. 一台机器同时跑 Wan2.2 + Viggle-Animate？

**想「买一次两个都能跑」，24 GB 卡不够稳。**

显存账：

| 模型 | 权重 | 实测峰值 | 24 GB 卡 |
| --- | --- | --- | --- |
| Wan2.2 I2V（fp8 双分支） | 28.6 GB（磁盘） | ~20 GB | ✅ 稳 |
| Viggle-Animate（INT8，MiniMax-H3 基座） | 19.6 GB（磁盘） | 124 帧 ≈ 24 GB；372 帧 26.1 GB | ⚠️ 只能 ≤124 帧，长一点 OOM |

两个模型**不能同时驻留**，只能顺序跑（ComfyUI 会换入换出）。所以：

- **4090 24 GB**：Wan2.2 舒服；Viggle 只能 5 秒短片，且容易压线 OOM
- **5090 32 GB（推荐）**：两个都舒服，Viggle 能跑到 240 帧以上

### 一次买对的配置

| 项 | 值 |
| --- | --- |
| 卡 | **RTX 5090 32 GB**（¥3–4/小时）或 A100 40G |
| 系统盘 | **≥ 200 GB**（Wan2.2 37 GB + Viggle 19.6 GB + MiniMax 配套 + 输出） |
| 镜像 | ComfyUI 整合包（自带 Video Helper Suite 最好） |

### 装一套 ComfyUI，挂两套节点

```
custom_nodes\
├── ComfyUI-VideoHelperSuite      # 两个模型都要
└── ComfyUI-SlimDiT               # Viggle 用（连里面的 slimit 子目录一起拷）
```

Wan2.2 的节点是 ComfyUI 内置的，不用装。

### 权重放哪

```
models\diffusion_models\  wan2.2_i2v_{high,low}_noise_14B_fp8_scaled.safetensors
                          minimax_h3_ref2va_slimdit_int8_convrot.safetensors
models\text_encoders\     umt5_xxl_fp8_e4m3fn_scaled.safetensors
models\loras\             wan2.2_i2v_lightx2v_4steps_*_noise.safetensors
                          viggle_animate_dmd_lora.safetensors
models\vae\               wan2.2_vae.safetensors
                          minimax_h3_video_vae_fp16.safetensors
models\text_cond\         fixed_embed_fwd_anyframe.safetensors   （Viggle 专用目录）
```

### 本地怎么访问

两种都行：

1. **AutoDL 自定义服务端口**：把 8188 映射出去，浏览器直接开 `https://xxx.seetacloud.com:xxxx/`
2. **SSH 端口转发**（更稳）：`ssh -L 8188:127.0.0.1:8188 -p <端口> root@<地址>`，然后本地开 `http://127.0.0.1:8188`

工作站里也走同一个地址：给「云视频」节点一个 `baseUrl` 配置项即可。

### 一次开机的建议节奏

| 时段 | 干什么 |
| --- | --- |
| 前 40 分钟 | 下权重（两个模型共 ~60 GB） |
| 接下来 | 先跑 Wan2.2 批量（快、稳） |
| 最后 | 需要动作迁移时切 Viggle 工作流，只跑短片 |
| 收工 | 立刻关机 |

---

## 12. 本机实测（2026-10-22，已放弃本地跑视频）

用本地 4070 Laptop 8G / 16G 内存 跑 Wan2.2 **TI2V-5B fp16**，结论：**能跑，但决定不用**。

### 实测数据

| 项 | 数字 |
| --- | --- |
| 分辨率 / 帧数 | 832×480 / 33 帧（2.06 秒） |
| 步数 / shift | 20 步 / 8.0（第一版），24 步 / 5.0（第二版） |
| 单条耗时 | **150 秒**（第一版）、**140 秒**（第二版） |
| 显存 | 未 OOM，跑完回落到 1 GB |
| 可用内存 | 跑前 4.3G，跑后 2.6G（很紧） |

### 两个关键发现

1. **速度比预期好**：原本估 5–15 分钟，实际 2.5 分钟一条。
2. **动作质量不行**：
   - 第一版提示词只写「镜头慢慢推进」→ 前后帧平均像素差 **1.47**，等于没动；
   - 第二版改成明确动作（抬手、挥手、头发飘、转头）→ 差值升到 **19.08**，有动作了，但幅度仍然小。

### 附带修复

ComfyUI 看不到主模型，因为 `extra_model_paths.yaml` 少了 `diffusion_models` 一行，已补。

### 决定

本地只适合「验证流程通不通」，不适合产出。
Wan 相关权重**已全部删除**（三件主文件 16.9 GB + 两个加速 LoRA 2.3 GB，共约 19.2 GB），
后续一律走云 GPU 或商业 API。

