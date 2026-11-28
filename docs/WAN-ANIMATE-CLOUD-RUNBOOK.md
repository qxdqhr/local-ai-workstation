# 云 GPU 跑 Wan2.2-Animate：详细步骤清单

> 目标：把「Blender 白模动作视频 + 人设图」变成 2D 动画。
> 对应本地计划：`D:\Local_AI\docs\3D白模转2D动画方案.md`
> 编写：2026-10-27

---

## 0. 你手上的素材

| 素材 | 路径 | 参数 |
| --- | --- | --- |
| 白模动作视频 | `D:\Local_AI\work\motion\gray_action.mp4`（或刚发的 5s 版） | 1280×720 / 24fps / 5.0s / H.264 |
| 人设图（正面全身） | `D:\Local_AI\work\motion\miku_front_768x1024.jpg` | 768×1024 |

上传到云机时两个都传，放同一个目录。

---

## 1. 选机器

| 档位 | 显卡 | 显存 | 说明 |
| --- | --- | --- | --- |
| 推荐 | RTX 4090 | 24G | fp8 跑 720p 舒服，一条 5s 片段约 3~6 分钟 |
| 够用 | RTX 3090 / A5000 | 24G | 慢一些，能跑 |
| 别选 | 16G 及以下 | — | 只能 GGUF 480p，得不偿失 |

内存 32G 起，系统盘留 100G（模型 30G 左右 + 输出）。

---

## 2. 镜像

优先选平台自带的 **ComfyUI 镜像**（多数平台有「ComfyUI + Wan2.2」模板），开机能用就别自己装。

如果只有裸 CUDA 镜像：装 ComfyUI 后必须确认版本 ≥ 0.3.60，否则没有原生 Wan Animate 节点。

---

## 3. 模型清单（按目录放）

以 ComfyUI 根目录为基准。

### 3.1 主模型（二选一）

**A. fp8（24G 首选，质量最好）**

- 仓库：`Wan-AI/Wan2.2-Animate-14B`（官方，bf16 约 30G）或 `Comfy-Org/Wan-Animate-2`（ComfyUI 重打包版）
- 放到：`models/diffusion_models/`

**B. GGUF（只有 12~16G 卡时用）**

- 仓库：`QuantStack/Wan2.2-Animate-14B-GGUF` 或 `realrebelai/Wan-Animate-2_GGUFs`
- 选 `Q4_K_M`（约 10~12G）或 `Q5_K_S`
- 放到：`models/unet/`
- **加载必须用 ComfyUI-GGUF 的 Unet Loader (GGUF)**，并且 `model_type` 要设成 animate（否则会静默失效：模型能跑、能出片，但完全忽略驱动视频）

### 3.2 配套编码器（三件套，必须齐）

| 文件 | 放哪 | 大小 | 直链 |
| --- | --- | --- | --- |
| `umt5_xxl_fp8_e4m3fn_scaled.safetensors` | `models/text_encoders/` | ~6.7G | `https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors` |
| `clip_vision_h.safetensors` | `models/clip_vision/` | ~1.3G | `https://huggingface.co/Comfy-Org/Wan_2.1_ComfyUI_repackaged/resolve/main/split_files/clip_vision/clip_vision_h.safetensors` |
| `wan_2.1_vae.safetensors` | `models/vae/` | ~250M | `https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/vae/wan_2.1_vae.safetensors` |

**注意**：CLIP 视觉编码器必须用 `clip_vision_h`（CLIP-ViT-H）。
用 SigLIP 会在 face adapter 处报 LayerNorm 形状不匹配，这是这套流程最常见的报错。

### 3.3 可选：加速 LoRA

`lightx2v` 系列 Wan2.2 加速 LoRA，4~8 步出片，画质略降，赶时间用。

---

## 4. 需要的自定义节点

在 `custom_nodes/` 下 git clone：

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/city96/ComfyUI-GGUF          # 只有走 GGUF 才需要
git clone https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite
git clone https://github.com/kijai/ComfyUI-WanVideoWrapper # 备选实现，原生节点跑不通时用它
git clone https://github.com/kijai/ComfyUI-WanAnimatePreprocess  # 姿态/人脸预处理
```

装完重启 ComfyUI，确认节点列表里有 **Wan Animate** 相关节点。

---

## 5. 工作流搭法（Move 模式）

```
Load Image ──► 参考图（miku_front_768x1024.jpg）
Load Video ──► 驱动视频（gray_action.mp4，24fps）
      │
      ├─► WanAnimatePreprocess（提取 pose + face）
      │
Load Diffusion Model（fp8 或 GGUF）
Load CLIP（umt5_xxl_fp8）
Load CLIP Vision（clip_vision_h）
Load VAE（wan_2.1_vae）
      │
      ▼
Wan Animate（mode = animation / Move）
      │
      ▼
KSampler ──► VAE Decode ──► Save Video
```

**关键**：模式选 **Move（animation）**，不是 Mix（replacement）。
Move 用你人设图的背景，Mix 会保留原视频背景 —— 你这里白模背景是灰的，必须用 Move。

---

## 6. 参数

| 项 | 值 | 备注 |
| --- | --- | --- |
| 分辨率 | 720×1280（竖）或 1280×720（横） | 首跑先用 480p 验证链路 |
| 帧数 | 49 或 81 | Wan 原生按 4n+1；5s×24fps=120 帧需分段 |
| 步数 | base 20~30 / distill 4~8 | 配 lightx2v 时用后者 |
| CFG | base 5~6 / distill 1.0 | 和步数配套，别混用 |
| 采样器 | uni_pc 或 euler | |
| shift | 5.0 | Wan 系列常用 |

时长换算：白模视频 5s / 24fps = 120 帧，超过单次上限，**要么拆成三段生成，要么把驱动视频降到 49 帧（约 2 秒）先验证**。

---

## 7. 质量的三个硬条件（比参数重要）

1. **参考图姿势要和驱动视频起始帧接近**。你的图是比耶正面站姿、白模是挥手 —— 起始姿势差得越多，成片越容易「自己乱动」。建议把白模第一帧调成和参考图接近的站姿。
2. **驱动视频必须单镜头、全身在画内、不剪辑不运镜**。你现在这条是符合的，别加运镜。
3. **人设图和驱动视频里的人物比例要一致**（都是全身，别半身图配全身动作）。

---

## 8. 常见坑

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 出片了但动作完全没跟上 | GGUF 加载器没设 model_type=animate | 换 Rebels W3A8 Loader / 确认 model_type |
| face adapter 报 LayerNorm 形状不匹配 | 用了 SigLIP 而不是 CLIP-ViT-H | 换 `clip_vision_h.safetensors` |
| OOM | 帧数/分辨率同时拉高 | 降 480p、帧数砍半、开 tiled VAE |
| 角色走形 | 参考图与白模体型差太多 | 换更接近的人设图，或先用 Mix 模式 |
| 动作僵硬 | 白模动作本身质量差 | 换 Mixamo 动作重渲白模 |

---

## 9. 出片后

1. 先看三件事：认不认得出角色 / 动作跟没跟上 / 有没有糊
2. 满意再批量跑，别一上来就全片
3. 生成的 mp4 传回来，本地那条 anime 流水线接着做拼接、字幕、BGM

---

## 10. 成本心算

- 4090 按 3 元/小时算，一条 5s 片段 4 分钟 → 约 0.2 元
- 一部 1 分钟短片 ≈ 12 条 ≈ 2.4 元 + 调参试错
- 比 API 便宜，但要自己扛环境
