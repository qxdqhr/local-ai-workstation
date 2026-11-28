# 非初音原曲 → 人声旋律 → Vocaloid 工程

> 日期：2026-10-02  
> 状态：计划已用「Try it now」试跑到写出工程。编辑器已启动，钢琴卷帘是否唱对仍要听一遍。  
> 相关：[角色 AI 翻唱流程](角色AI翻唱流程.md)（那是 RVC 换声，不是本计划）  
> 编辑器：本机 VOCALOID6，`C:\Program Files\VOCALOID6\Editor\VOCALOID6.exe`

把一首**不是初音未来演唱**的完整曲子，先拆成**旋律**和**伴奏**，再把旋律做成单音音符，写成 Vocaloid 工程。工程里的歌手在编辑器里指定（初音或其他已安装声库）。扒谱阶段不模仿原唱音色。

---

## 结论

| 项 | 安排 |
|----|------|
| 输入 | 一首完整歌曲。原唱不必是初音，也不必是 Vocaloid。 |
| 第 1 步 | 整曲拆成两条：`melody.wav`（人声旋律）、`accompaniment.wav`（伴奏）。用现有 UVR5，模型 `HP5_only_main_vocal`。 |
| 其后 | 只对旋律做单音音高，再切成音符。和声、叠录不进音符。 |
| 工程 | 同时给出 `.vsqx`（VOCALOID4）和 `.vpr`（VOCALOID6）。VOCALOID6 能直接打开 `.vsqx`。 |
| 歌词 | 首版音符歌词写 `あ`。有逐字时间的歌词时再另做贴词，不挡旋律导出。 |
| 版权 | 只处理你有权使用的音源。计划不包含公开发布。 |

和翻唱路线分开：

```text
翻唱（已有）：原曲 → UVR → RVC 换成角色音色 → 叠回伴奏 → 音频成片
本计划：    完整曲子 → 旋律 + 伴奏 → 单音音符 → .vsqx / .vpr → 在 Vocaloid 里指定声库再唱
```

---

## 目录

每首歌一个目录：

```text
projects\melody\<歌名>\
  source.wav            # 送去分轨的整曲
  melody.wav            # 第 1 步：拆出的人声旋律
  accompaniment.wav     # 第 1 步：拆出的伴奏
  f0.npy                # 连续音高（Hz）与时间
  notes.json            # 切好的音符：起止、音高、弯音
  melody.mid            # 中间结果，VOCALOID6 可直接导入
  melody.vsqx           # VOCALOID4 工程
  melody.vpr            # VOCALOID6 工程
```

---

## 总流程

```text
完整曲子
  → 1. 拆成旋律 melody.wav + 伴奏 accompaniment.wav
  → 2. 对旋律做 RMVPE，抽出连续音高
  → 3. 清浊音切段，量化成单音音符，留下弯音
  → 4. 用伴奏定 BPM / 拍号，换成 tick
  → 5. 歌词先填「あ」
  → 6. 写出 melody.mid、melody.vsqx、melody.vpr
  → 7. 用 VOCALOID6 打开，指定声库，对照 melody.wav 改错音
```

---

## 步骤 1 · 完整曲子拆成旋律和伴奏

**现在就能做。** 这是整条线的第一步。输入是完整混音，输出是两条音频，后面所有音符都只从旋律那条来，速度对照用伴奏那条。

1. 把完整曲子放进 `projects\melody\<歌名>\`。mp3、flac、m4a 都可以。
2. 用 ffmpeg 转成 44.1 kHz、立体声、16-bit wav，文件名 `source.wav`。UVR 读 wav。这一步只是把整曲交给分轨，不单独算一条流程。
3. 听一遍，记下：是否对唱、是否有明显和声、是否说唱很多。这些段落在最后一步优先手改。
4. 启动 UVR5：`scripts\start_uvr5.ps1`，页面 http://127.0.0.1:9873。或跑 `workstation\packages\core\python\uvr_separate.py`，权重在 `models\uvr\`。
5. 模型用 `HP5_only_main_vocal`，只留一条主人声旋律，和声与伴奏进另一条。
6. 输出改名为：
   - `melody.wav`：人声旋律
   - `accompaniment.wav`：伴奏

**完成标准：** 两条文件时长与整曲一致。`melody.wav` 里主旋律清楚，伴奏残留小。混响很重、句子粘在一起时，先在 UVR 里去混响，再进入步骤 2。

---

## 步骤 2 · 抽出连续音高

**待做。** 只读步骤 1 的 `melody.wav`。音高模型用本机已有的 RMVPE（`models\rvc\assets` 里的 rmvpe，RVC 训练时的 F0 就是它）。需要一个单独脚本，写出 `f0.npy`。

对每一帧记录：

| 字段 | 含义 |
|------|------|
| time | 秒 |
| f0_hz | 基频；无声为 0 |
| voiced | 是否有音高 |

规则：

- 只取一条音高。同一时刻出现两个音时，保留能量更稳的那条，另一条丢掉。
- 短于约 50 ms 的孤立浊音视为噪声，标成无声。
- 八度跳变若前后更像同一条旋律，拉回相邻八度。这一步只做明显跳变，不做乐理纠错。

**完成标准：** 把 `f0.npy` 画出来，曲线跟着 `melody.wav` 走，大段无声处为 0。

---

## 步骤 3 · 整理成音符

**待做。** 读 `f0.npy`，写出 `notes.json`。

每条音符：

| 字段 | 含义 |
|------|------|
| start、end | 秒 |
| midi | 量化后的音符号（0–127） |
| bend | 相对该音的音分偏移，用来保留颤音和滑音 |

切分规则：

1. 无声处断开，成为休止。
2. 音高跨过半音并稳住，就换一个新音符。
3. 短于约 80 ms 的音符并进相邻音符，或丢掉。
4. 音符音高取该段基频的中位数，再落到最近的半音。
5. 中位数和真实基频的差写入 `bend`，不把颤音抹成直线。

**完成标准：** `notes.json` 的音符顺序跟唱词节奏大体一致；相邻音符不重叠；休止还在。

---

## 步骤 4 · 定速度并换成 tick

**待做。** Vocaloid 按 tick 计时，必须有 BPM 和拍号。

1. 在步骤 1 的 `accompaniment.wav` 上做节拍检测，得到建议 BPM。人声自由节奏多，伴奏更稳。
2. 检测不确定时，由人指定 BPM 和拍号（默认 4/4）。变速歌曲首版用分段速度表，检测失败就退回单一 BPM。
3. 把 `notes.json` 的秒数换成 tick。分辨率用 480 tick/四分音符，与 VOCALOID 常见工程一致。
4. 保留一份秒时间，方便和 `melody.wav` 对照。

**完成标准：** 同一套音符既有秒，也有 tick；BPM 写进后续工程。

---

## 步骤 5 · 歌词

**首版固定做法。**

- 每个音符的歌词写成 `あ`，音素留空，交给 VOCALOID6 打开后自动转换。
- 不从音频里猜词。猜词错位会把旋律工程弄乱。
- 若以后另有逐字歌词和时间，再按时间贴上已有音符。贴词是后一步，不在本计划的首版里。

---

## 步骤 6 · 生成工程

**待做。** 输入是带 tick 的 `notes.json` 和 BPM。一次写出三个文件。

| 文件 | 格式 | 写法 |
|------|------|------|
| `melody.mid` | 标准 MIDI | 音符 + 速度。VOCALOID6 可导入为 VOCALOID 或 VOCALOID:AI 轨。这是验收用的中间结果，写工程失败时仍可用。 |
| `melody.vsqx` | XML | VOCALOID4 序列。写入音轨、音符（位置、时长、音高、歌词 `あ`）、速度、拍号，以及步骤 3 的弯音。 |
| `melody.vpr` | ZIP，内含 `Project/sequence.json` | 复制一份本机能打开的 VOCALOID6 空工程当模板，只替换音符、速度、拍号和弯音。不从零拼声库 ID。 |

声库：

- `.vsqx` 打开后在编辑器里选声库。
- `.vpr` 沿用模板里的声库。模板用你指定的那一个（例如初音），换歌手时换模板或在编辑器里改。

首版不写 DYN、BRI 等表现力曲线。调教留在编辑器里做。

**完成标准：**

- `melody.vsqx` 能被 VOCALOID6 打开，音符数量与 `notes.json` 一致。
- `melody.vpr` 能被 VOCALOID6 打开，播放时音高走向与 `melody.wav` 一致。
- `melody.mid` 导入 VOCALOID6 后，音符与上面两个工程一致。

---

## 步骤 7 · 在编辑器里验收

**人工。** 工具不代替这一步。

1. 用 VOCALOID6 打开 `melody.vpr`（或 `melody.vsqx`）。
2. 指定要唱的声库。原曲不是初音也没有关系，这里才决定由谁唱。
3. 把 `melody.wav` 拖进工程当对照音轨，只听、不参与合成。伴奏 `accompaniment.wav` 可另放一条，用来听合成是否卡拍。
4. 改这些常见错误：八度错、气口被认成音符、两个音粘成一个、滑音被切碎。
5. 需要填词时，在这一步替换 `あ`。

**完成标准：** 对照拆出的旋律，音高和节奏可以接着调教，而不是还要重扒一遍。

---

## 实现顺序

| 顺序 | 内容 | 依赖 |
|------|------|------|
| 已有 | 步骤 1：整曲 → `melody.wav` + `accompaniment.wav`（ffmpeg + UVR HP5） | 无 |
| 第一段 | 步骤 2、3：`melody.wav` → `f0.npy` → `notes.json`，并画出音高供检查 | RMVPE |
| 第二段 | 步骤 4、6 的 MIDI：BPM + `melody.mid` | 音符 |
| 第三段 | `melody.vsqx` | MIDI 同期的音符数据 |
| 第四段 | `melody.vpr` | 一份 VOCALOID6 另存的空工程模板 |
| 以后 | 逐字歌词贴到已有音符；分段变速 | 首版跑通之后 |

第一段就可以听：用音符合成一条干旋律，和 `melody.wav` 叠在一起，确认扒谱是否值得写成工程。

---

## 已知限度

- 和声、轮唱、说唱、很重的混响，单音结果会错。这些段落在步骤 7 手改。
- 弯音只保留相对音高的偏差，不是完整的 Vocaloid 调教。
- 没有歌词。首版工程是旋律轨。
- `.vpr` 必须从真实模板改，避免缺声库 ID 导致打不开。

---

## 试跑 · Try it now（2026-10-02）

音源：`D:\Resource\…花海咲季生日曲「Try it now」\P1 - ….mp4`（3 分 46 秒）。产物在 `projects\melody\try-it-now\`。

| 步骤 | 结果 |
|------|------|
| 1 拆旋律 / 伴奏 | UVR HP5 完成。`melody.wav`、`accompaniment.wav` 都是 225.6 秒。 |
| 2 音高 | RMVPE。有音高的帧约占 41%。 |
| 3–5 音符、速度、歌词 | 402 个音符，BPM 136，4/4，歌词 `あ`。音符响度约为休止处的 6.9 倍，切段落在人声上。音高大多在 MIDI 60–83，另有少量更低或更高的音，打开后要听。 |
| 6 工程 | `melody.mid`、`melody.vsqx`、`melody.vpr` 都已写出，音符数都是 402。`.vpr` 沿用样本工程里的声库 `asa`，要在编辑器里改成想用的歌手。前 4 小节是预备拍，对照人声时把 `melody.wav` 对齐到第 5 小节。 |
| 7 打开编辑器 | 已用 VOCALOID6 6.13.3 打开 `melody.vpr`。窗口停在 “Initializing modules (G2PA)”，这一步没有听到合成结果。同目录的 `preview_notes.wav` 是音符正弦预览，可先和 `melody.wav` 叠着听。 |

---

## 一首歌的检查单

- [ ] 完整曲子已放入 `projects\melody\<歌名>\`
- [ ] 步骤 1：`melody.wav`（旋律）与 `accompaniment.wav`（伴奏）
- [ ] `f0.npy` 曲线跟 `melody.wav`
- [ ] `notes.json` 无重叠音符
- [ ] BPM / 拍号已确认
- [ ] `melody.mid`、`melody.vsqx`、`melody.vpr`
- [ ] VOCALOID6 能打开，并已指定声库
- [ ] 对照 `melody.wav` 改过明显错音
