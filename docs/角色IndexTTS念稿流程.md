# 路线 A：角色剧情视频 → 切片干声 → IndexTTS 念稿

用角色声音把文稿**念出来**（说话，不是唱歌）。

相关文档：[路线 B · AI 翻唱](角色AI翻唱流程.md)

---

## 本路线用到的工具

| 用途 | 工具 | 启动 |
|------|------|------|
| 说话合成 | IndexTTS | `scripts\start_indextts.ps1` |
| 视频里人声/BGM 分离（可选） | UVR5 | `scripts\start_uvr5.ps1` → http://127.0.0.1:9873 |
| 格式转换 | ffmpeg | 已在用户 PATH |

---

## 流程图

```text
角色剧情视频
  → 抽音 / UVR（人声与 BGM 缠在一起时）
  → 按句切片干声
  → 入库 voices\<角色>\train_raw\（可选归档）
  → 选一段最干净的 → ref.wav
  → IndexTTS：文稿 + 参考音 → 念稿 WAV
  → 剪辑软件对齐画面 / 加字幕
```

---

## 角色文件约定

```text
models\voices\<角色名>\
  ref.wav           # IndexTTS 必需：参考音
  train_raw\*.wav   # 可选：干声归档；念稿不强制
```

示例（本机）：

```text
D:\Local_AI\models\voices\saki\ref.wav
D:\Local_AI\models\voices\saki\train_raw\saki_ep20_*.wav
```

---

## 一、从剧情视频到参考干声

### 目标

得到**只有该角色、尽量无 BGM / 无其他角色**的干净短干声，供 IndexTTS 克隆音色。

### 建议标准

| 项目 | 建议 |
|------|------|
| 内容 | 单人说话/对白；少叠词 |
| 环境 | 无或极弱背景乐 |
| 单段时长 | 3～15 秒 |
| **ref.wav 总量** | **10～30 秒**即可 |
| 格式 | WAV，建议 44.1k / 48k |

### 操作步骤

1. **准备源视频**（角色剧情正片或语音向片段）。

2. **粗分轨（可选）**  
   人声与 BGM 缠在一起时：先抽音轨，再用 UVR5。  
   - 启动：`powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_uvr5.ps1`  
   - 模型：`HP5_only_main_vocal` 或 `HP2_all_vocals`

3. **按句切片**  
   剪映 / Audacity / ffmpeg 均可。一句一文件；文件名可带集数、时间码。

4. **入库**

```text
D:\Local_AI\models\voices\<角色名>\train_raw\   ← 多段归档（可选）
D:\Local_AI\models\voices\<角色名>\ref.wav      ← 挑最干净的一段/拼接 10～30 秒
```

5. **质量自检**  
   听：是否串戏、漏 BGM、爆音。不合格重切。

---

## 二、IndexTTS 念稿

1. **确认已有** `models\voices\<角色名>\ref.wav`

2. **启动 IndexTTS**

```powershell
powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_indextts.ps1

# 日语等多语言：
# powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\start_indextts.ps1 -Language JA
```

3. **在 WebUI 中**  
   - 参考音频：`ref.wav`  
   - 文本：念稿（过长请按句/段拆开合成）  
   - 情绪（若支持）：按剧情选择  
   - 导出 WAV

4. **后处理（可选）**  
   - ffmpeg 统一采样率、响度  
   - 进剪辑时间线对齐画面、字幕、轻微混响

---

## 注意

- IndexTTS 是 **TTS（说话）**，不能直接当唱歌主旋律。  
- 要「角色去唱某首歌」请看 [路线 B](角色AI翻唱流程.md)。  
- `ref.wav` 越干净、状态越接近目标说话方式，念稿越稳。  
- 只做念稿时，`train_raw` 不是硬性必需。

---

## 产出

```text
念稿 WAV → 剪进剧情视频时间线
```

---

## Checklist

- [ ] 剧情视频已切出干净干声  
- [ ] 已写入 `voices\<角色>\ref.wav`  
- [ ] IndexTTS 能加载参考音并导出念稿 WAV  
- [ ] 念稿已对齐进视频时间线  

---

## 本机进度（saki）

| 步骤 | 状态 |
|------|------|
| `ref.wav` / `train_raw` | 已有 |
| IndexTTS | 可启动，按本文即可念稿 |

目录总览见 [README.md](../README.md)；角色模板见 `models\voices\_template\README.txt`。
