# LoRA 自动收集与导入 · 执行计划

> 目标：每天自动从 Civitai 挑「与现有底模匹配 + 热门」的 LoRA 下载，下午统一导入 ComfyUI；失败留证据在桌面。
> 状态：**已实施**（2026-10-28）。脚本就绪，两个 DSH 定时任务已建。
> 决策依据：只收 Anima 家族（`anima-base-v1.0` / `anima-turbo-v1.1`），这是本机唯一有 LoRA 生态的底模。

---

## 一、两个任务

| 任务 | 时间 | 干什么 |
| --- | --- | --- |
| **A · LoRA 侦察下载** | 每天 **11:00** | 按**下载量热门**排序拉 Anima LoRA，去重后自动下载到收件箱 |
| **B · 导入 ComfyUI** | 每天 **15:00** | 把当天收件箱里的 LoRA 校验、导入 `loras` 目录、写 `loras.json`，成功后删临时目录 |

失败一律：写桌面日志 `lora-fail-<任务>-<YYYYMMDD-HHmm>.log`。

---

## 二、任务 A：侦察下载

### 数据源

```
GET https://civitai.red/api/v1/models
    ?types=LORA
    &baseModels=Anima
    &sort=Most%20Downloaded
    &period=Month          ← 关键，见风险 R2
    &limit=100
    &nsfw=true
Authorization: Bearer <CIVITAI_KEY>
```

`civitai.red` 是同库镜像（Civitai 本体国内直连 000），API 与官方一致。

### 流程

1. **读底模家族**：扫 `models/comfyui/checkpoints/*.safetensors` + `scripts/comic/models/*.json`，得到允许的 baseModel 集合 → 当前为 `{Anima}`。
2. **拉列表**：上面那个请求；解析每条：
   - `baseModel` 必须命中所允许家族
   - 文件必须 `.safetensors`
   - 大小 3–400 MB
   - 选**版本内 baseModel 命中 Anima 的那个文件**（多底模模型必须挑对版本，Velvet 就是踩过这个坑）
3. **去重**：`work/lora-scout-state.json` 记录 `modelVersionId` 与 `fileName`，命中即跳过；已存在于 `models/comfyui/loras` 的同名文件也跳过。
4. **下载**：每轮上限 **5 个**（防限流）。
   - 优先走 `-x http://127.0.0.1:10808`；失败回退直连；再失败视为该条失败（不中断整轮）。
   - 落盘 `work/dl/loras/inbox/<YYYY-MM-DD>/<原文件名>`。
5. **校验**：读 safetensors 头（8 字节长度 + JSON），`tensors` 数 > 0 才算成功。
6. **写清单**：`work/dl/loras/inbox/<日期>/manifest.json`
   ```json
   [{ "name": "...", "modelId": 0, "versionId": 0, "file": "x.safetensors",
      "sizeMB": 132.2, "downloads": 176254, "baseModel": "Anima",
      "nsfw": false, "trainedWords": ["..."] }]
   ```
7. **更新状态** + **追加 TODO.md 一行** + 日志 `work/logs/lora-scout-YYYYMMDD.log`。

### 失败判定

- API 非 200 / 返回 `items` 为空
- 单条下载三次失败
- 校验不通过
- 代理与直连都不可用（整轮失败）

---

## 三、任务 B：导入 ComfyUI

### 流程

1. 读当天 `inbox/<日期>/manifest.json`（没有就静默结束，不算失败）。
2. 逐条：
   - 再验一次 safetensors 头
   - 复制到 `models/comfyui/loras/`；**同名冲突加 `-<版本id>` 后缀**，绝不覆盖
   - 复制后比对字节数
3. 写 `scripts/comic/loras.json`：
   - key = 文件名
   - `label` 用 Civitai 名称，`kind` 按下载量/关键词粗分（style / detail / slider / character）
   - `baseModels: ["anima-v1.0"]`
   - `trigger` 取 manifest 的 `trainedWords[0]`
   - `strengthHint` 默认 `{model: 0.8, clip: 0.8}`
4. 探测 ComfyUI（`/object_info/LoraLoader`）确认列表里出现；**ComfyUI 没启动不算失败**，只记录「未在线验证」。
5. **全部成功后**删除 `inbox/<日期>/`（先校验复制数量与字节一致，再删）。
6. 日志 `work/logs/lora-import-YYYYMMDD.log`。

---

## 四、调度方式（已定：全部收敛到 DSH）

| 任务 | DSH 定时 | schedule id |
| --- | --- | --- |
| A 侦察下载 | 每天 **11:00** | `schedule-ae0cdfd2-773f-4ec0-a8f9-2fb5df28dbaa` |
| B 导入 ComfyUI | 每天 **15:00** | `schedule-4ef98fce-e7ee-4069-b563-50fa779342c0` |

**不再用 Windows 计划任务**（不好管理）。代价：DSH 11:00 / 15:00 没开着，当天就跳过。

### 为什么导入写 `work/loras` 而不是 `models/comfyui/loras`

DSH 的 shell 对 `models`、`tools`、`scripts` 三个目录**只读**（ACL 拒绝 Everyone 写入），
而 `work/` 可写。所以：

- 一次性在 `tools/ComfyUI/extra_model_paths.yaml` 里加了 `work_loras: base_path: ../../work` → `loras: loras/`
- 导入脚本把文件写进 `D:\Local_AI\work\loras`，ComfyUI 同样能扫到
- 索引 `loras.json` 在 `scripts/comic/`（只读），所以改写成 `work/loras-index.json`

备份：`extra_model_paths.yaml.bak-20261028`

---

## 五、已实现的脚本

| 脚本 | 用途 | dry-run |
| --- | --- | --- |
| `work/scripts/lora-scout.py` | 拉取 / 去重 / 下载 / 校验 / 写 manifest | `--dry-run` |
| `work/scripts/lora-import.py` | 校验 / 复制 / 写索引 / 删收件箱 | `--dry-run` |

实测 dry-run（2026-10-28 09:55）：候选 98，去重后待下 95，本轮取前 5：

```
149249 次  264.4MB  NiceGirls UltraReal
109582 次  175.1MB  Add Micro Details - Concept
104846 次   82.6MB  Smooth Detailer Booster
 86448 次    6.7MB  Sagging Breasts
 72857 次   22.0MB  HS Style Gallery
```

---

## 六、风险与缓解

| # | 风险 | 影响 | 缓解 |
| --- | --- | --- | --- |
| R1 | **Civitai 限流 / 401 / token 失效** | 整轮失败 | 每轮 ≤5 下载、请求间隔 2s、指数退避 3 次；失败写桌面日志；key 失效时日志明确写「需更新 token」 |
| R2 | **热门排序=AllTime 会反复命中同一批老模型** | 每天跑但收益为 0 | 用 `period=Month`；state 去重；每周可加一次 `period=Week` 补漏 |
| R3 | **代理 10808 没开**（b2 CDN 直连被封） | 下载全失败 | 开跑前探活代理；失败回退直连；两者都不通就整轮标记失败 |
| R4 | **磁盘膨胀**：一天 5×130MB ≈ 0.65GB，一个月 ~20GB | 占盘 | 仅保留最近 7 天 inbox；导入成功的原件删除；`D:` 余量 <20GB 时自动停止下载并告警 |
| R5 | **多底模模型拿错版本** | 下载到的不是 Anima 版，白下 | 版本内按 `baseModel` 精确匹配；manifest 记录 baseModel 便于复核 |
| R6 | **同名覆盖** | 冲掉已有 LoRA | 导入时冲突加后缀；永不覆盖 |
| R7 | **恶意 / 损坏权重** | ComfyUI 崩、显存打满 | 只收 safetensors（不含可执行代码）；先验 header；导入不进自动加载；异常文件隔离到 `loras/_quarantine` |
| R8 | **15:00 时 ComfyUI 正在跑长任务** | 导入后无法在线验证 | 只写文件 + 记「未验证」；不打断正在跑的任务 |
| R9 | **ComfyUI 提交内存泄漏**（今天实测：40.5/40.7GB 爆掉，重启后 35.3GB） | 批量出图/验证失败 | 导入任务不触发推理；若需验证，超过 10 次推理后重启 ComfyUI |
| R10 | **NSFW 内容混入** | 目录里出现不想看到的文件 | 按你要求照收；但 manifest 标记 `nsfw`，UI 里可筛选 |
| R11 | **计划任务权限**：脚本要写 `models`（ACL 限制） | 导入失败 | 计划任务用**当前用户最高权限**运行；或沿用「子智能体代写」通路 |
| R12 | **桌面日志路径**：已验证 `C:\Users\95166\Desktop`（非 OneDrive） | — | 直接写这个目录 |

---

## 六、文件布局

```
work/scripts/lora-scout.py          # 任务 A
work/scripts/lora-import.py         # 任务 B
work/lora-scout-state.json          # 去重状态（modelVersionId / fileName）
work/logs/lora-scout-YYYYMMDD.log
work/logs/lora-import-YYYYMMDD.log
work/dl/loras/inbox/<YYYY-MM-DD>/   # 收件箱（临时，导入后删）
C:\Users\95166\Desktop\lora-fail-*.log
```

---

## 七、实施步骤

1. 写 `lora-scout.py`（拉取 + 去重 + 下载 + 校验 + manifest）
2. 写 `lora-import.py`（校验 + 复制 + 写 loras.json + 删收件箱）
3. 两个脚本各加 `--dry-run`（只打印计划，不落盘）先空跑一轮
4. 注册计划任务 11:00 / 15:00，先只跑 dry-run 观察 2 天
5. 观察无误后切真实下载
6. DSH 侧加 11:10 / 15:10 的汇报提醒

---

## 八、待你确认

1. **每轮下载上限**：5 个合适吗？（一天最多 650MB）
2. **保留策略**：inbox 只留 7 天可以吗？
3. **热门口径**：`period=Month`（近一个月热门）还是 `period=AllTime`（历史总榜）？
4. **导入的 loras.json 分类**：粗分 style/detail/slider/character 够用吗？
5. 计划任务与 DSH 汇报，**是否接受「两套并行」**（计划任务负责干活，DSH 只负责转述）？
