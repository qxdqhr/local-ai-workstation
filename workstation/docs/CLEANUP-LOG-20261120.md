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

## 六、还没动的（等你点头）

| 步骤 | 内容 | 预计释放 |
| --- | --- | --- |
| 第 4 步 | 4 个早期测试漫画项目（`ktn_test`、`miku_hatsuboshi_4p`、`miku_sowing_4p`、`hanamisaki_4p`）+ `projects/melody`、`projects/dsh-restart` | ~140 MB |
| 第 5 步 | `out/` 里 11-02~03 的 MV 实验成片（已在 B 站） | ~700 MB |
| 第 6 步 | 把 31 个一次性实验脚本移进 `work/scripts/archive/` | 小 |
| 第 7 步 | `docs/` + `workstation/docs/` 过期文档归档 | 小 |
| 第 8 步 | `work/mv` + `work/mv2`（18.9 GB）、`work/dl`（9.6 GB） | **~28 GB**（不可恢复，需明确同意） |
