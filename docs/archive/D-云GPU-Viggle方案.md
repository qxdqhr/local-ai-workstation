# 漫画转动画 · D 方案（云 GPU + Viggle-Animate）

> 记录日期：2026-10-21
> 结论：**C 方案的路子可以照搬，但卡要升一档**
> 关联：`C-云GPU视频方案调研.md`（Wan2.2 I2V 云部署）、`Viggle调研与本地替代方案.md`

---

## 0. 一句话

能。租卡 + ComfyUI + 放权重 + 跑工作流，和 C 方案一模一样。

**唯一的改动：4090 24 GB 不够，得上 32 GB 卡。**

---

## 1. 为什么卡要升

| 项 | Wan2.2 I2V（C 方案） | Viggle-Animate（D 方案） |
| --- | --- | --- |
| 主权重 | 14 GB fp8 | **19.6 GB INT8** |
| 配套 | umt5 6.7 GB + VAE 1.4 GB | MiniMax-H3 的 VAE + LoRA + text_cond（都小） |
| 作者实测峰值 | 20 GB+ | 124 帧 ≈ 24 GB；**372 帧 26.1 GB**（RTX 5090 32 GB） |
| 24 GB 卡 | 能跑 | **只能短片段**（≤124 帧），长一点就 OOM |

**结论**：想跑 5 秒以内，4090 24 GB 能挤；
想跑 10 秒，上 **RTX 5090 32 GB** 或 **A100 40 GB / L40S 48 GB**。

## 2. 权重清单

| 文件 | 大小 | 来源 | 放哪 |
| --- | --- | --- | --- |
| `minimax_h3_ref2va_slimdit_int8_convrot.safetensors` | 19.6 GB | `aireet/viggle-animate-workflow`（HF） | `models/diffusion_models/` |
| `viggle_animate_dmd_lora.safetensors` | 小 | `drbaph/Viggle-Animate-ComfyUI` | `models/loras/` |
| `fixed_embed_fwd_anyframe.safetensors` | 小 | 同上 | `models/text_cond/` |
| `minimax_h3_video_vae_fp16.safetensors` | ~1 GB | `Comfy-Org/MiniMax-H3` | `models/vae/` |
| `ComfyUI-SlimDiT` 节点包 + `slimdit` 子目录 | 代码 | `aireet/viggle-animate-workflow` 仓库 | `custom_nodes/` |
| `ComfyUI-VideoHelperSuite` | 代码 | Kosinkadink | `custom_nodes/` |

参考工作流：仓库里的 `comfyui/workflows/viggle-animate-workflow.json`，自带示例 seed，第一跑就能复现作者的狗唱歌样例。

## 3. 步骤表

| # | 步骤 | 动作 | 耗时 |
| --- | --- | --- | --- |
| 0 | 选卡 | AutoDL 搜 **5090 32G**（或 A100 40G）；系统盘 ≥150 GB | 5 分钟 |
| 1 | 开实例 | 镜像选 ComfyUI 整合包（含 VHS 节点更好） | 5 分钟 |
| 2 | 拉权重 | 19.6 GB 走 hf-mirror / 本地打包上传（本机已有代理，可先下再传） | 20–40 分钟 |
| 3 | 装节点 | 拷 `ComfyUI-SlimDiT` + 里面的 `slimdit` 子目录 | 5 分钟 |
| 4 | 跑示例 | 加载作者 workflow，先复现样例确认环境对 | 5 分钟 |
| 5 | 换素材 | 驱动视频（动作）+ 角色图（尽量同姿势同光） | — |
| 6 | 批量 | 一条 5 秒片约 1–2 分钟（32 GB 卡） | — |
| 7 | 回传 + 关机 | 立刻停实例 | — |

## 4. 成本估算

| 卡 | 参考单价 | 5 秒片单条 | 备注 |
| --- | --- | --- | --- |
| RTX 5090 32G（AutoDL） | ¥3–4/小时 | 1–2 分钟 → **0.1 元左右** | 推荐起步 |
| A100 40G | ¥5–7/小时 | 同上略快 | 有库存时更稳 |
| 4090 24G | ¥2.1–2.5/小时 | 只能短片，长片会 OOM | 不建议 |

即使算上下载权重的 40 分钟开机费，**一次实验 ≈ 10–15 元**。

## 5. 风险

1. **许可证**：权重是 MiniMax H3 Community License，商用条款要自己过一遍。
2. **节点包非官方**：Saganaki22 的原仓库已关闭，只能靠 aireet 仓库里 vendor 的副本；升级 ComfyUI 可能踩兼容。
3. **OOM 边界**：24 GB 卡别碰 240 帧以上；32 GB 卡在 372 帧也要用 dense attention。
4. **参考图质量决定成败**：作者原话——参考图要是「同一镜头的重绘帧」，姿势、构图、光线都对上，成片才不飘。
5. **忘了关机**：和 C 方案同一个坑，开一夜几十块。

## 6. 和 C 方案怎么选

| 想做的事 | 选 |
| --- | --- |
| 漫画分格 → 动态（角色只做微动） | **C**（Wan2.2 I2V，24G 够） |
| 真人/舞蹈/复杂动作迁移到角色 | **D**（Viggle-Animate，32G） |
| 只试几次、不想运维 | Viggle API（`v1`，$0.01/积分） |

**建议顺序**：先 C 跑通（便宜、24G 卡多），确认视频这一层值不值得投；
真要动作迁移再上 D，租 5090 两小时（≈10 元）跑作者样例，看效果说话。
