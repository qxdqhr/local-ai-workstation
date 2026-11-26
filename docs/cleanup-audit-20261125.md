# 清理审计 · 2026-11-25

盘了一遍 `D:\Local_AI`，把「可以删」的按风险分档。**确定性可回收 ≈ 4.4 GB，另有一坨 2 GB 级的东西等你点头。**

> 执行脚本：[work/scripts/cleanup-audit-20261125.ps1](../work/scripts/cleanup-audit-20261125.ps1)（默认 dry-run，`-Apply` 才真删）
>
> ⚠️ 本次审计期间这台机器的 shell 起不来（`ops_bash` / `pwsh` 一律 `3221225794` = `STATUS_DLL_INIT_FAILED`），
> 所以体积是用文件 API 的字节数逐个算的，**没跑 `du`、也没能亲自删**。重启 DSH 后我可以代跑脚本。

## 执行记录（2026-11-25 21:17）

shell 工具仍然不可用，改用桌面终端（Win+R → PowerShell）跑脚本：

```
cleanup-audit-20261125.ps1 -Apply     # 默认 1、2、3 档
--- total 381 files / 4280.45 MB deleted; 0 failures ---
```

日志：[work/logs/cleanup-20261125.log](../work/logs/cleanup-20261125.log)

- 第 1–3 档全清完，**4.18 GB 重复模型、267 张 ComfyUI 测试图、33 份按日日志、17 个死脚本**都走了。
- 复核：`work\dl\` 只剩 4 个 json/log；`scripts\` 只剩 17 个在用的启动脚本；`work\logs\` 剩最近 7 天 22 个文件；`work\napcat-run\` 只留 `login.ps1` / `run-as-admin.bat` / `start-napcat.cmd`。
- 按「别的先不动」的要求，以下**没有动**：`work\napcat-run\shell` 的 System32 副本、`cache\cdp-style` / `cache\window-profile`、`work\_cleanup-archive`、`out\` 里的中间件与成片、`work\FlowHMR-app`。
- 第 1 版脚本有个 bug：`-File` 会把 `-Tier 1,2,3` 当成字符串 `123`，一档都不执行。已改成字符串比较，现在传不传 `-Tier` 都正常。
- 另外发现 `out\` 下面还有子目录（`out\hanami2` 等），第 4 档只统计了 `out\` 顶层文件，子目录没计入。

---

## 一、最要紧的两件

| 内容 | 体积 | 判断依据 |
| --- | --- | --- |
| `work\dl\anima-turbo-v1.1.safetensors` | **4.18 GB** | 与 `models\comfyui\checkpoints\anima-turbo-v1.1.safetensors` **字节数完全一致**（4,182,230,656），前者是下载中转残留 |
| `work\napcat-run\shell\` 里的 System32 副本 | 4500+ 个文件（含 3572 个 DLL），**估计 2 GB 级** | 那目录本该只放 NapCat（`napcat.mjs` 3.1 MB、`package.json`、`qqnt.json`、`launcher*.bat`、`cache\qrcode.png`），却混进了 `ARP.EXE`、`AcGenral.dll`、`@AudioToastIcon.png` 这一套 —— 明显是某次调试时把 `C:\Windows\System32` 整个抄进来了 |

第二条是这次最意外的发现，也是唯一一条我**不敢直接删**的：万一 NapCat 依赖其中某个文件，QQ 就登不上了。
脚本第 5 档的处理方式是「**移出去，不删**」——判据很硬：文件名在 `C:\Windows\System32` 里也存在，才移进同级的 `_sysdump-quarantine\`。
`napcat.mjs`、`package.json`、`launcher.bat`、`cache\` 这些都对不上系统文件名，自然留在原地。QQ 正常跑两天再删那个隔离目录。

---

## 二、可以放心删的（脚本第 1–3 档，约 4.4 GB）

| 档 | 内容 | 体积 | 为什么安全 |
| --- | --- | --- | --- |
| 1 | `work\dl\anima-turbo-v1.1.safetensors` | **4.18 GB** | 同上，`models` 里那份才是正式件 |
| 1 | `models\comfyui\checkpoints\anima-base-v1.0.safetensors.part` | 0.6 MB | 断点残包，正式件已在同目录 |
| 1 | `work\napcat-run\NapCat.Shell.zip` + `NapCat.Shell.new.zip` | 71.9 MB | 安装包，程序已装好 |
| 1 | `work\_cleanup-archive\2026-11-20\` | 约 50 MB / 87 文件 | 11-20 那轮清理的过渡归档（旧项目 hanamisaki_4p / ktn_test / miku_* / dsh-restart），本来就是「先打包再删」的中间物 |
| 2 | `cache\cdp-style\`、`cache\window-profile\` | Chromium profile，数百文件 | Playwright/CDP 临时 profile，删了自动重建 |
| 2 | `tools\ComfyUI\output\*.png` | 267 张 | ComfyUI 默认输出，纯测试图；流水线产物在 `projects\...\jobs\` |
| 2 | `work\logs\` 里的按日日志 | 59 个文件（52 份 `.log`）+ `backups\` 12 个 | `lora-scout-*.log` 25 份、`lora-import-*.log` 21 份（10-28 → 11-25 每天一份），留最近 7 天足够 |
| 2 | `workstation\tsconfig.tsbuildinfo`、`work.err`、`work.log`，`agent\DSH-Desktop\debug.log` | 几十 KB | 编译 / 运行残留 |
| 3 | `scripts\start_dsh.cmd` + `.ps1` | 1.6 KB | 指向 `agent\node_modules\.bin\dsh.cmd`，**该目录已不存在**（`agent\` 现在只剩两个 json），端口 3080 也和现在的 Electron 桌面版（3263）对不上 |
| 3 | `scripts\restart-dsh.ps1` + `launch-restart.ps1` + `restart-dsh.log` | 4.8 KB | 旧式「杀进程再起」，`AGENTS.md` 第 1 条明确禁止，现在走插件 `/dsh-local/ws/restart` |
| 3 | `scripts\bind-hanami-tones.ts`、`bind-temari-tones.ts`、`make-cues.ts`、`run-animate-direct.ts` | 8.4 KB | 写死 `hanami_training_8p` / `temari_diet_10p` / 某个 `20261023` 的 job 目录；**`projects\` 现在是空目录**，跑必崩 |
| 3 | `work\scripts\patch_lora_scout_*.py` × 5 | ~10 KB | 一次性补丁，`lora-scout.py` 里已有 `fileId` 逻辑（L319 / L354 / L381），早应用完了 |
| 3 | `work\scripts\cleanup-lowrisk-20261120.ps1` | ~4 KB | 上轮清理脚本，已执行完 |
| 3 | `scripts\comic\loras.json.bak-1029`、`loras.json.bak-20261029`、`promptlib.json.bak` | 36 KB | 旧备份，之后又改过好几轮 |
| 3 | `tools\ComfyUI\extra_model_paths.yaml.bak`、`.bak-20261028` | ~1 KB | 配置备份，现行是 `extra_model_paths.yaml` |
| 3 | `tmpj23cn391\` | 13.6 KB | Python `mkdtemp` 残留（`promptlib.json` 与 `scripts\comic\promptlib.json` 对得上） |
| 3 | `guindb_speed.db` | 96 KB | 旧工具的 sqlite，代码里没引用 |
| 3 | 过期二维码 9 张：`out\qr_*.png`、`out\napcat_qr*.png`、`bili-home\bili-cli\login_qrcode.png` | ~45 KB | 二维码一次性，扫过即失效 |
| 3 | `work\napcat-run\` 里的一次性排障件 17 个 | ~10 KB | `boot.*`、`fix.*`、`run*.log`、`upgrade*.ps1`、`qqnt.bak-*.json`（保留 `run-as-admin.bat` / `start-napcat.cmd` / `login.ps1`） |

---

## 三、需要你拍板（脚本只列不删）

| 内容 | 体积 | 说明 |
| --- | --- | --- |
| `out\*.flac` × 4 | 111.7 MB | 无损母版，同名 mp3 都已在。删了就没有返工余量 |
| `out\*.abc` / `.mid` / `.wav` | 12 MB | 制谱、试听、诊断中间件 |
| `out\*.png` × 约 150 | 约 68 MB | 一次性验收截图（`diag-*`、`final_*`、`chk_*`、`uno-*`、`v2_*`、`p*_candidate*`） |
| `out\*.mp4` × 15、`out\*.zip` × 1 | 75 MB | **成片**（有声漫画 10 版、更衣室 16 页 zip）。`projects\` 已空，这些可能是唯一副本 → 先挪去备份，别删 |

---

## 四、顺手发现的三件事

1. **`projects\` 是空目录**。README 写「1.0 GB / 一部漫画一个目录」，现在一个文件都没有。所有 `projects\comic\<项目>` 的引用（上面那 4 个脚本、`docs\` 里的流程文档）现在都指不到东西。
2. **README 的目录表整体过期**：`work\` 在 10-21 被删过一次，现在又长回来了（`loras` 300+ 个 LoRA、`logs` 59 份日志、`FlowHMR-app`）；`out\`、`data\`、`bili-home\`、`tmpj23cn391` 都没进表。
3. **`work\FlowHMR-app\`** 是整套第三方动捕应用，自带一份 Python runtime，光 `.pyc` 就有 6987 个。如果 mocap 这条线不做了，整目录删收益很大 —— 但这次没量到体积（shell 挂了），先不动。

另外 `work\logs\` 每天新增两份日志（`lora-scout` / `lora-import`），不清会一直长；脚本默认保留 7 天。

---

## 五、怎么跑

```powershell
# 只看（默认 dry-run，什么都不动）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\work\scripts\cleanup-audit-20261125.ps1

# 只清 1、2 档（大件 + 缓存）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\work\scripts\cleanup-audit-20261125.ps1 -Tier 1,2 -Apply

# 连过期脚本一起（1+2+3，约 4.4 GB）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\work\scripts\cleanup-audit-20261125.ps1 -Tier 1,2,3 -Apply

# 把 shell\ 里的 System32 副本挪去隔离目录（不删，可回滚）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\work\scripts\cleanup-audit-20261125.ps1 -Tier 5 -Apply

# 看第 4 档清单（只列不删）
powershell -ExecutionPolicy Bypass -File D:\Local_AI\work\scripts\cleanup-audit-20261125.ps1 -Tier 4
```

- 每项删除前先算大小并打印；删不掉（被占用）只记 `[FAIL]`，不中断。
- 真删时日志写 `work\logs\cleanup-20261125.log`。
- 第 1 档删 `anima-turbo` 前会再校验「`models` 里有同尺寸文件」，不同尺寸就自动跳过。
- 脚本是纯 ASCII 写的 —— PowerShell 5.1 读无 BOM 的 UTF-8 中文 `.ps1` 会按 GBK 解码乱码，这是 11-04 踩过的坑。

跑完建议把 `README.md` 的目录表按实际重写一版（`projects` 空、`work` 复活、新增 `out` / `data` / `bili-home`），免得下次又按旧图找东西。
