# 低风险清理执行记录（2026-11-20）

## 一、先确认 git

| 项 | 值 |
| --- | --- |
| 仓库 | `D:/Local_AI`（master） |
| 提交数 | 153（本轮清理前 HEAD = `df830c9`） |
| 被跟踪文件 | 884 个（其中 `projects/**/*.json` 286 个） |

**关键结论**：要删的低风险项**全部落在 `.gitignore` 覆盖范围内**（`/*/` 规则挡掉了 `work/`、`cache/`、`tools/`、`models/`；`guindb*.db` 也在忽略清单里）——也就是说 **git 救不回来**。
所以这次先归档再删：小文件打包进 `work/_cleanup-archive/2026-11-20/files.zip`，并留 `manifest.json`（49 项，含路径/大小/时间）。

## 二、删了什么

### 2.1 归档后删除（49 项 / 3.8 MB，可恢复）

| 类别 | 内容 |
| --- | --- |
| 旧备份 | `gen_lora_previews.py.bak`、`lora-import.py.bak-1030`、`lora-scout.py.bak-1029` |
| 临时补丁 | `_patch_silent.py`、`_patch_silent2.py`、`_patch_guard_throttle.py`、`_patch_guard_plan.py`、`_patch_guard_dedup.py`、`_probe.py` |
| 旧日记脚本 | `write_diary_10xx.py`（16 个，日记现在由 DSH 直接写） |
| 我的临时重构脚本 | `work/work-split-jobs.py`、`work-audit-tails{,2,3}.py`、`work-audit-catch.py`、`work-split-workspace.py` |
| Civitai 抓取快照 | `civitai-anima*.json`（4 个）、`velvet.json`、`hs.json` |
| 临时图 | `work/preview-tmp.jpg`、`work/qr-latest.png` |
| 代理节点库副本 | `guindb*.db`（8 个） |
| 空漫画项目 | 8 个 0 字节目录（`hot-1119-efbefe` 等） |

### 2.2 直接删除（可再生，1.2 GB）

| 路径 | 体积 | 为什么可再生 |
| --- | --- | --- |
| `cache/pip` | 574 MB | pip 下载缓存，下次装包自动重建 |
| `cache/probe2` | 68 MB | 探测临时目录 |
| `work/tmp` | ~106 MB | 我的临时目录（服务日志重定向会重建） |
| `work-downloads/yue2` | 448 MB | YuE2 安装包，模型本体在 `tools/YuE2-Studio` |

> 这四个删完都重新建了空目录，避免服务启动时路径不存在。

## 三、恢复方式

```powershell
# 小文件：解压回原位
Expand-Archive "D:\Local_AI\work\_cleanup-archive\2026-11-20\files.zip" -DestinationPath "D:\Local_AI"
# 大件：无可恢复内容（缓存/安装包），需要时重新下载即可
```

## 四、清理后状态

| 目录 | 清理前 | 清理后 |
| --- | --- | --- |
| `work/` | 66.4 GB | **64.78 GB** |
| `cache/` | 1.0 GB | **0.39 GB** |
| `work-downloads/` | 448 MB | **0** |
| `work/scripts` 文件数 | 115 | **89**（7 个活动脚本 + 运维脚本 + 一次性实验脚本） |

合计释放约 **1.2 GB**。

## 五、prove-it 验证

```
npm run typecheck   → 0
npm test            → 0
acceptance 静态     → 38/38
acceptance 浏览器   → 断言失败 0 / 控制台错误 0 / 404 0
/api/health         → 200
/api/comic          → 36 个项目（删掉 8 个空项目前是 44→ 实际从 44 降到 36）
词格工具 3100       → 启动后连续 25 秒稳定 200
```

> 附带发现：服务代码改过之后**必须重新 `npm run build` 再重启**——`packages/web/.runtime` 是构建时生成的 bundle，
> 老进程不会自己换代码。这次排查「词格工具起不来」就是因为跑的是旧进程，重建重启后正常。
> 这条已经值得写进 `workstation/AGENTS.md`（下次补）。

## 六、第 4-7 步（已执行，同日 17:5x）

> 这四步是**归档**不是删除：文件还在同盘，只是从「工作区」挪到了 archive 目录。
> 所以**磁盘空间基本没变**，换来的是「列表/脚本目录/文档索引不再被历史噪音挤满」。

| 步 | 内容 | 去向 | 数量 |
| --- | --- | --- | --- |
| 4 | 早期测试漫画项目 + `projects/melody` + `projects/dsh-restart` | `work/_cleanup-archive/2026-11-20/projects/` | 6 个目录 / 335.8 MB |
| 5 | `out/` 里 11-04 之前的成片与截图 | `out/archive/before-20261104/` | 38 个 / 803 MB |
| 6 | 一次性实验脚本（MV/字幕、YuE2、LoRA 预览、其它） | `work/scripts/archive/` | 66 个 |
| 7 | 过期文档 | `docs/archive/`（21 篇 + tasks 9 篇）、`workstation/docs/archive/`（19 篇） | 49 篇 |

### 执行后的目录状态

| 位置 | 之前 | 现在 |
| --- | --- | --- |
| `projects/comic` | 36 个项目（含 4 个早期测试项目） | **32 个**（都是 11-18 之后的热点项目 + 长期样本项目） |
| `projects/` | comic / melody / simple / dsh-restart | **comic / simple** |
| `work/scripts` 根 | 89 个文件 | **23 个**（7 个活动脚本 + 16 个运维/补丁脚本） |
| `out/` 顶层 | 208 个文件 | 138 个（近期成片） |
| `docs/` 根 | 44 个（含 tasks 子目录） | 12 篇现行文档 + `archive/` |
| `workstation/docs/` 根 | 37 篇 | 18 篇现行 + `archive/` |

### 断链处理

`docs/README.md` 里指向被移动文档的链接已改到 `archive/`，并给归档条目加 📦 标记；
根 `README.md` 6 处引用（念稿/翻唱/漫画/SynthV 计划/Next 迁移计划）同步改到 archive 路径。

### 验证

```
typecheck 0 · boundaries 0 · npm test 0
acceptance 静态 38/38 · 浏览器 0 失败 / 0 控制台错误 / 0 404
/api/health 200 · /api/comic 32 个项目
```

## 七、还剩第 8 步（等你点头）

| 步骤 | 内容 | 预计释放 |
| --- | --- | --- |
| 第 8 步 | `work/mv` + `work/mv2`（18.9 GB）、`work/dl`（9.6 GB） | **~28 GB**（真删，不可恢复） |
