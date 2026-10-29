# Viggle / 动作迁移：能不能本地部署

调研日期：2026-10-21 ｜ 机器：RTX 4070 Laptop **8 GB** 显存

## 一句话结论

**Viggle 官方不能本地部署**——它是闭源 SaaS，只提供 API。

但它的模型权重（Viggle-Animate）已经被放到 HuggingFace，社区也做出了 ComfyUI 端口；
**代价是 19.6 GiB 的 INT8 权重 + 24～32 GB 显存**，这台机器跑不动。

本地能落地的替代品是 **Wan2.2-Animate**（8 GB 可跑，量化版），质量和 Viggle 有差距但可用。

所以有两条路：

| 路线 | 做法 | 适合 |
| --- | --- | --- |
| **A. 接 Viggle API** | 工作站里加一个云端节点，上传驱动视频 + 角色图，轮询拿结果 | 想马上能用、质量优先 |
| **B. 本地 Wan Animate** | ComfyUI 装 Wan2.2-Animate-2-14B 量化版 | 不想按次付费、能等 |

---

## 一、Viggle 是什么

把「人物动作」从一个视频迁移到你给的角色图上（character motion transfer / video-to-video）。

官方 API（V1）能力矩阵：

| 能力 | 说明 |
| --- | --- |
| Video Remix | 视频里的人换成你给的角色 |
| Character | 建角色资产，复用 |
| Motion | 建动作资产，复用 |
| Character 3D / Motion 3D | 3D 角色与动捕 |
| Text-to-Motion | 文字直接生成动作 |
| Viggle-Animate (H3) | 新模型，长视频角色动画 |
| Viggle Image | 图像侧能力 |

计费：**1 积分 = $0.01**，新账号送 100 积分（$1）。
余额不足返回 `402 INSUFFICIENT_CREDITS`。

- 文档：<https://docs.viggle.ai/v1/pricing>
- 控制台取 key：<https://portal.viggle.ai/keys>

## 二、能不能本地跑

### 官方：不能

没有本地安装包、没有权重下载，只能调 API。

### 社区：能，但吃显存

- 权重：<https://huggingface.co/Viggle/Viggle-Animate>（Viggle 自己发布在 HF 上的）
- ComfyUI 端口：<https://github.com/aireet/viggle-animate-workflow>
  - 单节点，量化 INT8 checkpoint **19.6 GiB**
  - 基座是 **MiniMax-H3**
  - 作者实测：RTX 5090 32 GB，124 帧约 33 秒；**372 帧占 26.1 GiB**
  - 许可证：MiniMax H3 Community License（非商用友好度需自行确认）

**结论：8 GB 显存不可能直接跑。** 只能靠磁盘 offload，速度会慢到不可用。

### 本地可行的替代

| 方案 | 显存 | 说明 |
| --- | --- | --- |
| **Wan2.2-Animate-2-14B（量化/GGUF）** | 8 GB 可跑 | 动作迁移 + 角色替换，社区整合包成熟 |
| MimicMotion（kijai wrapper） | ~16 GB | 老一些，质量一般 |
| MusePose / RealisDance-DiT | 16 GB+ | 偏舞蹈，生态小 |

Wan Animate 参考：

- 8 G 整合包说明：<https://developer.aliyun.com/article/1761838>
- 8 G 调优实践：<https://developer.aliyun.com/article/1766136>
- GGUF 权重：<https://huggingface.co/realrebelai/Wan-Animate-2_GGUFs>

## 三、接进工作站：建议的流程

新增一个 **「动作迁移」** 工作流（与漫画、有声动画并列），两套后端共用一个界面：

```
输入
├── 驱动视频（人物在动的那个 clip）
├── 角色图（一张或多张，最好和视频远景/姿势接近）
└── 参数（分辨率、时长、步数、是否抠像）

执行
├── A 路：Viggle API
│   POST /v1/render → jobId → 轮询 → 下载 mp4
└── B 路：本地 ComfyUI
    Load Video + Load Image → Wan Animate 采样 → Video Combine

输出
projects\motion\<项目>\clips\*.mp4
```

**和工作站现有能力怎么接**

1. 结果直接进 `projects\...`，和漫画/动画同目录规范
2. 可以接在「有声动画」前面当素材源：先动作迁移出无声片，再配乐/字幕/BGM
3. 抠像（transparent output）Viggle 支持，本地用 RMBG + 视频 alpha 合成

## 四、建议

**先 A 后 B。**

A 路一天能接完（就是个 HTTP 客户端 + 轮询），质量还高，先跑通流程验证价值；
等你确认这套真用得上，再决定要不要为 B 路下 20 GB 权重、忍受 8 G 显存的龟速。

要动手的话，我需要你给一个 Viggle API key（免费 100 积分够跑 2～5 条测试）。
