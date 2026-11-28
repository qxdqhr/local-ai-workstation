# 路线 B：角色剧情视频 → 训角色模型 → AI 翻唱

用角色声音去**唱**已有歌曲（虚拟歌姬翻唱）。

相关文档：[路线 A · IndexTTS 念稿](角色IndexTTS念稿流程.md)

---

## 本路线用到的工具

| 用途 | 工具 | 启动 |
|------|------|------|
| 人声 / 伴奏分离 | UVR5 | `scripts\start_uvr5.ps1` → http://127.0.0.1:9873 |
| 训练 / 换声 | RVC | `scripts\start_rvc.ps1` → http://127.0.0.1:7865 |
| 格式转换 | ffmpeg | 已在用户 PATH |

（IndexTTS 不参与唱歌换声；念稿见路线 A。）

---

## 流程图

```text
【角色侧】
剧情视频 → 抽音/UVR（可选）→ 切片干声 → train_raw
         → RVC 训练 → <角色>.pth / .index

【歌曲侧】
翻唱原曲
  → UVR5 → vocals.wav + instrumental.wav
  → vocals + 角色.pth → RVC 推理 → 角色干声
  → 角色干声 + instrumental → DAW 混音 → AI 翻唱成片
```

---

## 角色与工程目录约定

```text
models\voices\<角色名>\
  train_raw\*.wav       # RVC 训练干声（关键）
  ref.wav               # 可选；与念稿共用时可保留

models\rvc\weights\<角色名>.pth
models\rvc\indexes\<角色名>.index

projects\covers\<歌名>\          # 建议自建单曲工程
  source.*
  vocals.wav
  instrumental.wav
  rvc_out.wav
  final.*
```

示例（本机）：

```text
D:\Local_AI\models\voices\saki\train_raw\
D:\Local_AI\models\rvc\weights\saki.pth
D:\Local_AI\models\rvc\indexes\saki.index
```

推理结果：

- 批量转换默认：`D:\Local_AI\tools\RVC\opt\`
- 单文件：网页播放器里下载到自选位置

---

## 一、从剧情视频到训练干声

### 目标

得到**只有该角色、尽量无 BGM** 的干声，用于训练 RVC `.pth`。

### 建议标准

| 项目 | 建议 |
|------|------|
| 内容 | 单人说话/对白；干净干声优先于「必须是唱歌」 |
| 环境 | 无或极弱背景乐 |
| 单段时长 | 3～15 秒 |
| **训练总量** | **正式建议 ≥5～10 分钟**；实验可用 30 秒～2 分钟 |
| 格式 | WAV，建议 44.1k / 48k |

### 操作步骤

1. **准备源视频**。  
2. **粗分轨（推荐）**：UVR5 去掉 BGM。  
   - `powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_uvr5.ps1`  
   - 模型：`HP5_only_main_vocal` / `HP2_all_vocals`  
3. **按句切片**，一句一文件。  
4. **入库**：

```text
D:\Local_AI\models\voices\<角色名>\train_raw\
```

5. **质量自检**后进入训练。

---

## 二、训练角色模型（RVC）

1. 确认 `train_raw` 语料量达标（实验可少，正式建议 ≥5 分钟）。  
2. 启动 RVC：

```powershell
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_rvc.ps1
```

打开 http://127.0.0.1:7865  

3. 训练（WebUI「一键训练」或 CLI）：  
   - 实验名 = 角色名（如 `saki`）  
   - 训练集 = `train_raw`  
   - 推荐：40k / v2 / F0=`rmvpe`；数据少时 epoch 200～300 做实验  

4. 确认产物：

```text
models\rvc\weights\<角色名>.pth
models\rvc\indexes\<角色名>.index
```

本机已有实验模型：`saki.pth` / `saki.index`（约 35 秒语料，仅供验证流程）。

---

## 三、翻唱原曲分轨（UVR5）

1. 启动：`scripts\start_uvr5.ps1` → http://127.0.0.1:9873  
2. 输入完整歌曲音源（注意版权，仅限自用/授权范围）。  
3. 模型：主人声用 `HP5_only_main_vocal`；更完整人声用 `HP2_all_vocals`。  
4. 得到 `vocals.wav`、`instrumental.wav`，放进 `projects\covers\<歌名>\`。

---

## 四、结合角色模型换声（RVC 推理）

1. 打开 http://127.0.0.1:7865  
2. 选 `<角色>.pth` 与 `<角色>.index`  
3. 输入：`vocals.wav`  
4. 参数经验：  
   - pitch：同性别常从 0 试；跨性别再调  
   - F0：优先 `rmvpe`  
   - 有 index 时可适当提高检索特征比例  
5. 导出角色干声 → 保存为例如 `rvc_out.wav`  
   - 批量默认目录：`tools\RVC\opt\`

---

## 五、混音成片

1. `rvc_out.wav` + `instrumental.wav` 导入 DAW / 剪辑软件  
2. 对齐入点；EQ / 压缩 / 混响  
3. 可选：歌词、立绘、剧情画面  
4. 导出 `final.wav` / `final.mp4`

---

## 注意

- **没有 `.pth` 就不能翻唱换声**；只有 `ref.wav` 请走 [路线 A 念稿](角色IndexTTS念稿流程.md)。  
- 干声太少模型能跑通，但像度、稳定性有限。  
- 分轨质量决定上限：漏伴奏/和声会带进 RVC。  
- 公开发布需自行确认原曲版权、声源授权、平台规则。

---

## 产出

```text
<角色>.pth + UVR 伴奏 + RVC 角色干声
→ 混音后的 AI 翻唱音视频
```

---

## Checklist

- [ ] `train_raw` 语料达标  
- [ ] 已得到 `weights\<角色>.pth`（及 `.index`）  
- [ ] 原曲已 UVR 分出人声 / 伴奏  
- [ ] RVC 换声已导出（`opt\` 或浏览器下载）  
- [ ] 干声 + 伴奏混音完成成片  

---

## 本机进度（saki）

| 步骤 | 状态 |
|------|------|
| `train_raw` | 约 6 段 / ~35 秒 |
| `saki.pth` / `saki.index` | 已有实验模型 |
| UVR5 / RVC | 可启动 |
| 完整翻唱成片 | 需自备原曲 → 分轨 → 换声 → 混音 |

目录总览见 [README.md](../README.md)；角色模板见 `models\voices\_template\README.txt`。
