# 根目录清理排查（2026-11-20）

> 目标：把 `D:\Local_AI` 里「过期脚本 / 无用文件 / 历史废文档」找出来，分好类，给出可执行的清理清单。
> **本次只删了 5 个空的 pip/torchinductor 临时目录**，其余都列在这里等确认——因为删错了不可恢复。

---

## 一、总体占用

| 目录 | 体积 | 文件数 | 判断 |
| --- | --- | --- | --- |
| `models/` | 87.3 GB | 999 | 权重，**保留** |
| `work/` | 66.4 GB | 89,988 | 混杂，见第四节 |
| `tools/` | 33.4 GB | 82,559 | 外部程序，**保留**（迁移要重装） |
| `projects/` | 4.2 GB | 7,280 | 项目产物，见第五节 |
| `agent/` | 1.5 GB | 34,484 | DSH 本体，**保留** |
| `workstation/` | 1.3 GB | 20,420 | 主代码，**保留** |
| `out/` | 1.1 GB | 208 | 历史导出，见第六节 |
| `cache/` | 1.0 GB | 4,592 | 可清（pip / 浏览器 profile） |
| `work-downloads/` | 448 MB | 8 | 一次性下载，见第六节 |

已删除：`pip-build-tracker-*`、`pip-ephem-wheel-cache-*`、`pip-install-*`、`pip-unpack-*`、`torchinductor_*`（5 个空目录）。

---

## 二、过期脚本（`work/scripts`，115 个）

### 2.1 代码正在用的（必须保留，7 个）

| 脚本 | 谁在用 |
| --- | --- |
| `character-lib-sync.py` | `schedule/runner-character.ts`（角色库周更） |
| `lora-scout.py` / `lora-import.py` / `sync_loras_manifest.py` | `schedule/runner-lora.ts`（拉模型） |
| `comic-research-sync.py` | `schedule/runner-research.ts`（素材搜集） |
| `hot-topic-sync.py` | 热点池同步 |
| `meishi-render.py` | 名片渲染 |

### 2.2 备份与临时补丁（27 个，76 KB，**建议直接删**）

```
*.bak / *.bak-1029 / *.bak-1030      gen_lora_previews.py.bak, lora-import.py.bak-1030, lora-scout.py.bak-1029
_patch_*.py                          _patch_silent.py, _patch_silent2.py, _patch_guard_throttle.py,
                                     _patch_guard_plan.py, _patch_guard_dedup.py
_probe.py                            一次性探测
write_diary_10xx.py × 16             旧日记写入脚本（现在日记由 DSH 直接写，这些已废）
```

### 2.3 一次性流水线实验（31 个，**建议归档或删**）

| 组 | 文件 | 说明 |
| --- | --- | --- |
| MV 实验 | `mvgen.py`、`mvbuild.py`、`mv_timing{,2,4,5}.py`、`mv_render{,3,4}.py`、`mv5.py`、`mv_fmw.py`、`build-cues.py`、`hardcut*.py/ps1`、`dissolve*.ps1`、`white-strip-subs.py`、`rezoom.ps1`、`run-animate-direct.mjs`(93KB) | 10-24 ~ 11-03 的 MV/字幕实验，现在走「动画生成」模块 |
| YuE2 音乐实验 | `yue2_*.py`（14 个）+ `q_song*.json`、`yue2_song*.json`、`yue2_score*.json` | 11-05/06 的本地音乐模型试验，`docs/yue2-studio-install.md` 有记录 |
| LoRA 预览 | `fetch-lora-previews.mjs`、`check-lora-previews.mjs`、`probe-preview-hosts.mjs`、`fetch-guizhencao-preview.mjs`、`grab-guizhencao-tmp.mjs`、`gen_lora_previews.py` | 已被工作站「模型管理」页取代 |
| 其它一次性 | `saki-edit.ts`、`nsfw-single.ts`、`import-to-job.ts`、`import-batch.ts`、`smoke-turbo.ts`、`check-models.ts`、`civitai_report.py`、`civitai_batch.py`、`build-hanami.py`、`dl-qwen-edit.ps1`、`build-task.ps1`、`set-astrbot-pass.py`、`run-astrbot.ps1`、`bili-upload-page.py` | 各自一次性任务 |

### 2.4 还在用的运维脚本（保留）

`napcat-guard.ps1`、`qq-antidup.ps1`、`notify_push.py`、`ui.py`（桌面 UIA）、`proxy_pick_node.py`、`proxy_node_speedtest.py`、`install-napcat-guard.sh`、`qr_url.py`、`lora-scout.py`、`lora-import.py`、`gen_lora_previews.py`、`sync_loras_manifest.py`。

### 2.5 根目录散落的临时产物（可删）

- `work/work-split-jobs.py`、`work-work-audit-tail*.py`、`work-audit-catch.py`、`work-split-workspace.py`：今天我做重构用的临时脚本（6 个）
- `work/civitai-anima*.json`（5 个，1.3MB）、`work/velvet.json`、`work/hs.json`：10-28 的 Civitai 抓取快照
- `work/preview-tmp.jpg`、`work/qr-latest.png`：临时图
- `work/push-config.example.json`：示例文件，可留

---

## 三、根目录杂项

| 项 | 体积 | 判断 |
| --- | --- | --- |
| `guindb*.db` × 8 | 768 KB | 10-23 的 v2ray 节点库副本，**建议只留 1 个或全删**（`guindb.db` 才是主文件，若已被 xray 取代则全删） |
| `data/meishi/*` | ~6 次名片渲染 | 历史产物，可留最近 1 次 |
| `data/lyric-grid/*.db` | 150 KB | 词格工具数据，**保留** |
| `work-downloads/yue2` | 448 MB | YuE2 音乐模型下载件，**可删**（模型本体在 `tools/YuE2-Studio`） |
| `cache/pip` | 574 MB | pip 缓存，**可清**（`pip cache purge`） |
| `cache/window-profile` | 368 MB | 浏览器 profile（DSH 窗口用），**保留**（删了要重新登录） |
| `cache/probe2` | 68 MB | 探测临时文件，**可删** |
| `.dsh-pilot` | 72 MB | 试点数据，**待确认** |

---

## 四、`work/` 大目录判断

| 目录 | 体积 | 判断 |
| --- | --- | --- |
| `FlowHMR-app` | 17.7 GB | **mocap 模块在用**（`mocap/paths.ts` 指向 `work/FlowHMR-app/FlowHMR`），保留 |
| `mv` / `mv2` | 18.9 GB | MV 实验素材/渲染中间件，**代码零引用**，建议归档或删（16.2 + 2.7 GB） |
| `napcat-run` | 10.2 GB | QQ 机器人运行目录（含缓存/日志），可清 `cache/`、`logs/` 子目录 |
| `dl` | 9.6 GB | 模型下载缓存，**可删**（要的话能重下） |
| `loras` | 9.4 GB | 89 个 LoRA（3.12 GB 在 `models/comfyui/loras`，34 个，**同名 0 个**）—— 是两套不同文件，不是重复，**保留**（删了清单就对不上） |
| `apps` | 250 MB | 便携应用（REAPER 等），保留 |
| `pylibs` | 191 MB | UIA 用的 pylibs，保留 |
| `tmp` | 106 MB | 临时，**可清** |
| `scripts` | 11.8 MB | 见第二节 |

---

## 五、项目目录（`projects/comic`，38 个）

- **测试/废弃项目（可删）**：`ktn_test`(70.9MB, 10-13)、`miku_hatsuboshi_4p`(4.8MB, 10-20)、`hanami_training_8p`(382MB, 已在 gitignore 里标注「266MB 训练项目不入库」)、`miku_sowing_4p`(0MB)、`hanamisaki_4p`(21MB, 10-13 早期)
- **0 字节空项目（可删，4 个）**：`hot-1119-efbefe`、`hot-1119-5ed1ad`、`hot-1119-573ef5`、`hot-1119-325ace`、`hot-1119-54e332`、`hot-1119-dbfac1`、`hot-1119-dd4ec2`、`hot-1120-b4253d`
- **保留**：`temari_diet_10p`、`ume_kotone_locker`、`ume_4p`、`miku_seeding_8p/4p`、`miku_luka_earphone` 以及 `hot-1118/1119/1120-*`（近 3 天，有引用）
- `projects/melody`（10-02，39MB wav + f0/mid）：**代码零引用**，Vocaloid 旋律实验残留，可删
- `projects/dsh-restart`（10-22）：**代码零引用**，可删
- `projects/simple`：`workJobs` 指向这里，**保留**

---

## 六、过期文档

### 6.1 `docs/`（44 个，根目录层）

| 分类 | 文件 | 判断 |
| --- | --- | --- |
| 早期调研（已被决策取代） | `A-2.5D运镜调研.md`、`Viggle调研与本地替代方案.md`、`D-云GPU-Viggle方案.md`、`E-Wan3接入方案.md`、`C-云GPU视频方案调研.md`、`云端视频计划总览.md`、`3D白模转2D动画方案.md` | 建议移到 `docs/archive/` |
| 早期流程（已被工作站实现取代） | `AI工作站构建.md`、`角色漫画生成流程.md`(90KB)、`漫画脚本.md`、`有声漫画构建.md`、`角色IndexTTS念稿流程.md`、`角色AI翻唱流程.md`、`生图三模式方案.md`、`配置收敛方案.md`、`预览版收敛清单.md` | 同上；`角色漫画生成流程.md` 与现在的流水线已有代差 |
| 已完成的任务卡 | `docs/tasks/M3-*`、`M4-*`、`M5-*`、`M6-*`（9 个） | 归档 |
| 仍然有效 | `decisions-*.md`（3 个）、`有声插帧动画工作路线.md`、`LORA自动收集计划.md`、`WAN-ANIMATE-CLOUD-RUNBOOK.md`、`FMW中国风Remix流程.md`、`yue2-studio-install.md`、`esp32/*` | 保留 |
| 可疑重复 | `PROMPTLIB-IMPL.md` vs `decisions-promptlib.md` | 合并或归档前者 |

### 6.2 `workstation/docs/`（35 个）

- **早期评审/计划（已被实现取代）**：`PROJECT_FLOW.md`、`PROJECT_FLOW_PROGRESS.md`、`CODEX-REVIEW.md`(26.9KB)、`REVIEW-FIXES.md`(33.6KB)、`UI-PLAN.md`(29.4KB)、`NEXTJS-MIGRATION-PLAN.md`、`NEXTJS-MIGRATION-VERIFICATION.md`、`COMIC-*-REVIEW.md`（6 个）、`DE-SLOP-REVIEW.md`、`ROUTES-DESIGN-REVIEW.md`、`WORKSPACE-POLISH-REVIEW.md`、`WORKFLOW-MOCAP-REMIX.md`
- **保留**：`decisions-*.md`（12 个）、`MIGRATION.md`、`audit-2026-11-20.md`、`RESTART-POLICY.md`、`AGENTS.md`（在仓根）

建议：新建 `workstation/docs/archive/`，把上面「早期评审/计划」整体移入，根文档只留决策与运维。

---

## 七、建议的清理顺序（按「收益/风险」比）

| 步骤 | 内容 | 预计释放 | 风险 |
| --- | --- | --- | --- |
| 1 | 删 `work/scripts` 里的 `.bak`、`_patch_*`、`_probe.py`、`write_diary_*.py`（27 个） | 76 KB | 无（代码不引用） |
| 2 | 删根目录 8 个 `guindb*.db` | 768 KB | 低（节点库主文件另存） |
| 3 | 清 `cache/pip`、`work/tmp`、`cache/probe2`、`work-downloads/yue2` | ~1.2 GB | 无（可再生） |
| 4 | 删 8 个 0 字节空漫画项目 + 4 个早期测试项目（`ktn_test`、`miku_hatsuboshi_4p`、`miku_sowing_4p`、`hanamisaki_4p`） | ~120 MB | 中（确认不再看这些项目） |
| 5 | 归档 `out/` 里 11-01 之前的文件（27 个 / 150 MB），以及 11-02~03 的 MV 实验成片 | ~700 MB | 低（已在 B 站） |
| 6 | 把第 2.3 节的一次性脚本（31 个）移进 `work/scripts/archive/` | 小 | 低 |
| 7 | 文档归档：`docs/archive/` + `workstation/docs/archive/` | 小 | 无 |
| 8 | `work/mv`、`work/mv2`（18.9 GB）、`work/dl`（9.6 GB）**需你确认** | ~28 GB | 高（不可恢复） |

---

## 八、我没动的东西（避免误删）

- `models/`、`tools/`、`agent/`、`work/FlowHMR-app/`、`cache/window-profile/`、`projects/comic` 里近 3 天的热点项目
- `work/loras`（与 `models/comfyui/loras` 可能重复，但删哪个都会让 LoRA 清单对不上，需先对账）
