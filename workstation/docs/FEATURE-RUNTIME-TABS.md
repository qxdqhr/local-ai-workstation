# 外置服务常驻页签

2026-10-30。复用上一轮 App / ServiceFrame 半成品，修正“仅运行时出现”的过滤和未完成的选择处理。未改 core、SERVICES、静态 SECTION_KEYS 或九区路由 reducer。

- App 从现有 serviceViews API 快照按原顺序映射有 URL 的服务，追加在九区之后；`#/service/<id>` 可直接进入停止态。
- ServiceFrame 提供细工具条、端口、刷新、新窗口链接、无 sandbox 的直接 iframe。访问后隐藏保活；停止即卸载 iframe，页签保留。
- 启动复用 runtime.act，等待期间禁用，错误保留在服务页可重试。runtime.act 新增返回错误字符串，原调用者行为兼容。
- 复用 TaskCenter 原有约 3 秒刷新循环调用 runtime.load，没有新增轮询计时器。中英文使用现有 lora-locale 翻译入口及宿主字典。

## 验证记录

工作目录：`D:/Local_AI/workstation`。

命令：`npm run check:boundaries`，exit 0。实际输出：

```text
> workstation@0.1.0 check:boundaries
> depcruise packages --config .dependency-cruiser.cjs
✔ no dependency violations found (219 modules, 974 dependencies cruised)
```

结论：0 边界违规。

命令：`.\node_modules\.bin\tsc.cmd --noEmit --incremental false`，exit 0。实际输出为空。结论：0 类型错误。

命令：`node tests/runtime-tabs-browser.test.mjs`，exit 0。实际输出（Tailwind 编译耗时不固定）：

```text
≈ tailwindcss v4.3.3
Done in 99ms
PASS a/b: direct stopped hash retained; start and port visible; nine static tabs then SERVICES order; worker excluded
PASS c/d: start disabled while pending; readable failure and retry; successful API snapshot loads exact iframe URL/title
PASS e/f: same iframe DOM node across section switches; existing 3s poll destroys stopped iframe even while hidden; tab and start remain; console errors=0
```

结论：a–f 全部通过，另覆盖失败重试、隐藏期间停止；控制台及页面异常 0。真实 Chromium 运行 App、ServiceFrame、runtime、TaskCenter、hash 路由和共享轮询；只替换静态分区内容，HTTP 返回受控服务快照及 iframe 测试页。未启动真实 GPU 服务，未验证各外部 Web UI 自身的嵌入响应头或宿主主题。

命令：`npm test`，exit 0。实际输出包含：

```text
全部通过（35 项）
boundaries: 3 passed, 0 failed; probes removed
PASS U03: Settings + two Models instances; every tab controls exactly one panel, reciprocal labelledby; ArrowLeft/Right/Home/End select and focus; console errors=0
PASS UI04: five domains observed across section change; origin links retain comic group; no cancel/retry/history; hidden dubbing refreshed to completion without page publication; console errors=0
PASS UI20: real workspace defaults to groups; primary visible across all tabs and 1440/600 scroll; one save and one generate request; compose/export/stale branches preserved; console errors=0
```

结论：既有默认回归测试全部通过。新功能测试独立用上述 node 命令运行。

截图（已查看运行态截图，真实编译 CSS；缺宿主主题变量）：

- [停止态及全部页签](../tests/review-evidence/runtime-tabs-stopped.png)
- [启动中](../tests/review-evidence/runtime-tabs-starting.png)
- [失败及重试](../tests/review-evidence/runtime-tabs-error.png)
- [直接内嵌运行态](../tests/review-evidence/runtime-tabs-running.png)
- [停止后回到启动按钮](../tests/review-evidence/runtime-tabs-stopped-again.png)

提交只包含本功能的 App、ServiceFrame、runtime、TaskCenter、翻译、浏览器测试、本文和五张截图；工作区既有其他源码及构建产物改动不提交。完整回归生成的旧截图已还原，未混入本功能提交。
