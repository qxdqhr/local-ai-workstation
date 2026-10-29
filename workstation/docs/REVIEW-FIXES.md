# Review fixes ? 2026-10-29

## A01??????????

????packages/core/src/comic/compile.ts ? GenerationMode?packages/core/src/runners.ts ? GraphOptions ???packages/core/src/cloud/jobs.ts ??? outputs?packages/plugin/src/host/cloud-route.ts ??? ok?packages/plugin/src/host/index.ts ???? dirname??? tsc ?????? A10 ??????packages/plugin/scripts/build.mjs ???????? boundaries ? tsc?

?????D:/Local_AI/workstation?

- ???npm run check:boundaries
  - ??? 0????? no dependency violations found (214 modules, 933 dependencies cruised)
  - ??????????
- ???.\node_modules\.bin\tsc.cmd --noEmit --incremental false
  - ??? 1?13 ??????? 21 ???packages/ ??? 0?tests/ ??? 13?
  - tests/config-settings.test.ts?6 ???? ffmpegDir/python/features ???
  - tests/model-catalog.test.ts?model-download.test.ts?owned-reap.test.ts?? 1 ???? ffmpegDir ???
  - tests/single-image-graph.test.ts?1 ??ModelConfig ? Record ???
  - tests/tabs.test.ts?3 ?????? live2d ???
  - ?????? 0 ????????????
- ???node packages/plugin/scripts/build.mjs
  - ??? 1?[build] checking boundaries ? no dependency violations?[build] checking types ? ?? 13 ????
  - ???????????????????????????????????????????????????

?????A01 ???? package.json ?????????????????? packages/ ? docs/????????????? package.json/tests/ ??????????????????????????? A01?

A02?A05 ?????????????? projects/????? UI ????????? GPU/?????????

## A01 完成（2026-10-29，范围限制已解除）

上文是中断运行留下的记录，编码已损坏；本节是本次实际验证结果。
保留六个已有源文件修复和 build gate，修复 13 个测试类型错误，无忽略指令或 any 消音。
配置测试更新原因：当前 schema 已移除 ffmpegDir/python/features，以 workstation/device/ui.locale 继续验证回退、文件优先、合并；三个 CoreConfig fixture 移除无效 bootstrap 字段。模型字段用 const key 联合类型访问。
Live2D 已在 d756625 移除，因此旧路由应回 hub，跨分区恢复改测 cloud；对象属性顺序不影响状态语义，比较时稳定排序，未删除或跳过测试。

工作目录：`D:\Local_AI\workstation`。

| 命令 | 实际输出 | 结论 |
|---|---|---|
| `npm run check:boundaries` | `✔ no dependency violations found (214 modules, 933 dependencies cruised)` | exit 0 |
| `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | 无输出，exit 0，错误数 0 | 包含 tests 的完整类型检查通过 |
| `node tests/config-settings.test.ts` | `21 通过 / 0 失败` | 配置行为通过 |
| `node tests/tabs.test.ts` | `全部通过（32 项）` | 页签行为通过 |
| `node tests/model-catalog.test.ts` / `node tests/model-download.test.ts` / `node tests/owned-reap.test.ts` | 分别 `全部通过（6 项）` / `全部通过（6 项）` / `通过 6，失败 0` | fixture 更新有效 |
| `node tests/single-image-graph.test.ts` | `通过 14，失败 0` | 模型字段和图构造通过 |
| `node packages/plugin/scripts/build.mjs` | `[build] checking boundaries` → `[build] checking types` → `[build] ok`；host 496.2 KB / client 663.5 KB / window 1671.9 KB / css 70.4 KB | 完整构建通过 |
| `node tests/build-gates.test.mjs` | `boundaries: rejected injected error; artifacts unchanged`；`types: rejected injected error; artifacts unchanged`；`build gates: 2 passed, 0 failed` | 故意恢复错误时均 fail fast，随后移除探针 |
| `npm test` | exit 0；末尾 `ℹ tests 1` / `ℹ pass 1` / `ℹ fail 0` / `ℹ skipped 0` | 项目既有测试链通过 |

未验证：真实 GPU 推理和宿主 UI（本项未改 UI 行为）；构建产物仅用于验证，不提交生成差异。

## A02 调度异常窗口

`queue.ts` 将 GPU preflight、running 状态更新、runner 纳入同一 try/catch/finally；controller 和 activeId 在 finally 清理。所有 detached tick/startJob/recovery Promise 显式 catch 并报告。被阻塞作业由 interval 重试，避免立即递归 tick 导致微任务空转。

| 命令（workstation 目录） | 实际输出 | 结论 |
|---|---|---|
| `npm run check:boundaries` | `✔ no dependency violations found (214 modules, 933 dependencies cruised)` | exit 0 |
| `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | 无输出，exit 0，错误数 0 | 全部类型通过 |
| `node tests/queue.test.mjs` | `preflightError: job failed, next job completed`；`updateError: job failed, next job completed`；`runnerError: job failed, next job completed`；`blocked job: queued without spin, completed after unblock`；`detached idle rejection: reported, 0 unhandled rejections`；`scheduler: 5 passed, 0 failed` | 真实 scheduler + 故障 IO/runner fixture：三处异常均不锁队列，阻塞后可恢复，idle rejection 已接住 |

未验证：真实 GPU/文件系统故障；测试通过受控故障验证调度器自身边界，不宣称验证替身所代表的服务或存储实现。

## A03 scheduler.dispose

`queue.ts` 增加幂等 terminal dispose：立即阻止 boot/tick，clearInterval，abort controller，等待已跟踪的 tick/recovery/runner Promise，再 stopOwnedAll。preflight 和 running 写入 await 后检查取消，避免卸载后才启动 runner。`plugin/src/host/index.ts` 的 effect disposer 返回 releaseManaged Promise，先等待 scheduler dispose，再 reapOwned。

| 命令（workstation 目录） | 实际输出 | 结论 |
|---|---|---|
| `npm run check:boundaries` | `✔ no dependency violations found (214 modules, 933 dependencies cruised)` | exit 0 |
| `.\node_modules\.bin\tsc.cmd --noEmit --incremental false` | 无输出，exit 0，错误数 0 | 全部类型通过 |
| `node tests/queue.test.mjs` | `scheduler: 5 passed, 0 failed`；`dispose during preflight: cancelled, drained, services released once; no restart`；`dispose during runner: cancelled, drained, services released once; no restart`；`dispose: 2 passed, 0 failed; intervals cleared: 3` | 两种卸载窗口均取消并等待；释放前等待 drain、重复 dispose 同一 Promise、卸载后 tick/boot 不启动任务、interval 清除 |

未验证：DSH 宿主实际卸载、真实 GPU 子进程退出耗时；无界等待以 runner 遵守 AbortSignal/完成为前提，避免在任务仍使用服务时强行释放。
