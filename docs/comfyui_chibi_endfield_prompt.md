# ComfyUI 提示词 — 终末地风 Q 版纯色块角色

> 依据图片文字整理。核心要点：一头身 chibi、平面 2D 卡通、明日方舟终末地画风、赛璐璐纯色块（无高光/无反光/无渐变）、青蓝色矩形眼无瞳孔、粉色腮红微笑、保留原角色服装、纯白背景。
> 图片原文里被红线圈出的 "高光无瞳孔" 即 "无高光、无瞳孔"，已按此归入正向描述并同步写入负向词。

---

## 一、推荐方案：SDXL / Illustrious / Pony 等标签系模型

### Positive（正向提示词）

```
chibi, super deformed, 1 head tall, big head small body, flat 2D cartoon character, 2d anime style, anime screencap, Arknights: Endfield art style, cel shading, flat color, solid color blocks, vivid flat colors, clean simple lineart, soft flat coloring, round chibi face, large eyes, eyes low on face, large rounded rectangle eyes, solid teal-blue eyes, no eye highlights, no pupils, pink blush, smiling, closed mouth smile, cute, faithful original outfit, (character outfit:1.1), highres, 8k, masterpiece, best quality, very aesthetic, white background, simple background
```

### Negative（负向提示词）

```
clay, claymation, plastic, 3d, 3d render, cgi, blender, octane render, photorealistic, realistic, glossy, gloss, specular highlights, strong lighting, reflections, sheen, gradient, gradient shading, airbrush, soft airbrush shading, blended shading, messy lines, sketch lines, weapon, gun, rifle, sword, knife, spear, bow, holding weapon, weapon on back, complex background, scenery, gradient background, colored background, lowres, worst quality, low quality, bad anatomy, extra limbs, extra fingers, mutated hands, watermark, signature, username, text, logo, blurry, jpeg artifacts, nsfw
```

### ComfyUI 节点与参数建议

| 项目 | 建议值 |
|---|---|
| 节点 | `Load Checkpoint` → `CLIP Text Encode`(正) → `KSampler` → `VAE Decode` → `Save Image`；负向提示走第二个 `CLIP Text Encode` 接 KSampler 的 negative |
| 分辨率 | 1024×1024（方形最稳）；半身 1024×1280 / 全身竖版 832×1216 |
| Batch size | 4（一次多出，挑纯色块最干净的一张） |
| Steps | 28–30 |
| CFG | 5.0–6.5（标签系；纯色块风格 CFG 过高易出硬边脏色） |
| Sampler / Scheduler | `euler_ancestral` + `karras`，或 `dpmpp_2m` + `karras` |
| Denoise | 1.0（txt2img） |
| 其他 | 需要 8k/高清时接一个 `Upscale` 或 `Ultimate SD Upscale`，但重绘幅度调低（denoise 0.2 以下），否则纯色块会被糊成渐变 |

**加权写法（按需微调）**
- 强调纯色块：`(flat color, solid color blocks, cel shading:1.3)`
- 压制 3D/黏土感：负向 `(clay, claymation, 3d render:1.4)`
- 眼睛一定要矩形无瞳：正向 `(large rounded rectangle eyes, no pupils, no eye highlights:1.3)`
- 白底更干净：正向 `(white background, simple background:1.2)` + 负向 `(complex background, scenery:1.3)`

---

## 二、备选方案：Flux / Qwen-Image 等自然语言模型

### Positive

```
A chibi character with a super-deformed 1-head-tall body, oversized head and tiny body, drawn as a flat 2D anime cartoon illustration in the Arknights: Endfield art style. Cel-shaded with pure flat color blocks only — no highlights, no reflections, no gradients. Round chibi face with large eyes set low on the face, eyes shaped like large rounded rectangles filled with solid teal-blue, no pupils and no eye highlights. Pink blush on both cheeks, smiling expression. Clean minimal line art, soft flat coloring. Keep the original character's outfit design faithfully. Plain pure white background, no weapons, high resolution, clean and crisp.
```

### Negative

```
clay, claymation, 3d render, cgi, realistic, glossy, specular highlight, reflection, gradient shading, airbrush, weapon, complex background, text, watermark, low quality
```

---

## 三、可直接粘贴的极简版（懒人用）

Positive:
```
chibi, 1 head tall, big head small body, flat 2D cartoon, Arknights Endfield style, cel shading, solid color blocks, no highlights, no gradient, round chibi face, large rounded rectangle teal-blue eyes, no pupils, pink blush, smile, faithful outfit, 8k, white background
```
Negative:
```
clay, 3d, 3d render, glossy, reflection, gradient, weapon, complex background, text, watermark, low quality
```

---

## 四、头发控制（原文未提及，按需追加）

> 原文只写了"保持原角色**服装**特征"，**一个字都没提头发**；`无高光无瞳孔` 说的是眼睛。
> 不做约束时，模型会自己随机加刘海/呆毛，或者干脆省掉头发画成光头（见第六节实测）。

**A. 要光头 / 无头发**

正向追加：`bald, no hair, bare head, smooth round bald head`
负向追加：`hair, bangs, fringe, ahoge, long hair, short hair, twintails, ponytail, sideburns, hair strands, hair ornament`

**B. 要指定发型**（方括号=填空槽，跟原文 `纯[青蓝]色块` 一个用法）

正向追加：`[发色] hair, [发型 blunt bangs / bob cut / short spiky], [长度], flat solid color hair, no hair highlights, no gradient hair`
负向追加：`gradient hair, shiny hair, hair highlights, glossy hair, multicolored hair`

**C. 头发被遮住**：用 `hat, hood, helmet` 配合服装设定，比硬压 `bald` 容易出图。

---

## 五、易踩坑提醒

1. **"无高光/无反光/无渐变"必须同时写进负向词**：只写在正向里，模型经常会自行加高光和体积光。
2. **纯色块最怕放大**：Hires/放大阶段 denoise 建议 ≤0.2，否则色块边缘出现渐变。
3. **青蓝色眼睛要用 teal-blue / cyan-blue 而不要用 blue**，blue 容易出深蓝渐变眼。
4. **"一头身"用 `1 head tall` / `super deformed`**，只写 `chibi` 多半会出 2~3 头身。
5. **保留服装**：换成自然语言更稳，如 `keep the original character's outfit and color scheme faithfully`；或直接上 IP-Adapter / 参考图 + `Reference Only` 节点。
6. 若出图仍带 3D 感，把 CFG 降到 5 左右，并在负向加 `(3d, clay, octane render:1.4)`。

---

## 六、接进本地 comic 流程（ktn_test）的合并版

底模是 `anima-base-v1.0` + Qwen3-0.6B 文本编码器，**人设段一旦被填，词库里的 `character[tag]`（也就是唯一写着 `red hair, double bun, sidelocks` 的地方）整条失效** —— 这就是"生出来没头发"的根因。合并时以角色串打头。

### 人设段（合并版，替换界面「全篇人设段」框）

```
hanami_saki, gakuen_idolmaster, 1girl, solo, red hair, double bun, sidelocks, chibi, super deformed, 1 head tall, big head small body, flat 2D cartoon character, 2d anime style, Arknights: Endfield art style, cel shading, flat color, solid color blocks, vivid flat colors, clean crisp lineart, soft flat coloring, round chibi face, large eyes, eyes low on face, large rounded rectangle eyes, solid teal-blue eyes, pink blush, smiling, closed mouth smile, cute
```

改动说明：
- `blue eyes`（角色串自带）与 `solid teal-blue eyes` 冲突，**删掉 `blue eyes`**
- `clean simple lineart` → `clean crisp lineart`（simple 会把头发当细节省掉）
- **删掉 `white background, simple background`**：每格的剧情段是演唱会外场，风格段 `comic_panel` 还写着 `detailed background`，白底与人设段打架
- 删掉 `faithful original outfit, (character outfit:1.1), highres, 8k, masterpiece, best quality, very aesthetic`：质量词归风格段（词库注释明确要求不重复），权重括号在这个模型上词库里从没用过

### 负向（`panel` 为底 + 抗 3D，**去掉 `chibi, child`**）

```
lowres, worst quality, low quality, bad quality, blurry, out of focus, jpeg artifacts, noise, grainy, bad anatomy, bad proportions, bad hands, bad fingers, extra fingers, missing fingers, fused fingers, deformed, disfigured, mutated, ugly, poorly drawn face, distorted face, extra limbs, missing limbs, watermark, signature, username, barcode, text, lettering, words, speech bubble, thought bubble, caption, logo, comic page, multiple panels, panel border, split screen, collage, multiple girls, 2girls, duplicate, cropped, out of frame, photorealistic, realistic photo, photograph, 3d render, cgi, sketch, rough draft, unfinished, clay, claymation, plastic, glossy, specular highlights, reflections, gradient, gradient shading, airbrush, weapon, gun, sword, knife
