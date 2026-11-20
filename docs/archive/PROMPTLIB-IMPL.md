# 提示词管理第一版实施与验收

决策依据：完整阅读 `docs/decisions-promptlib.md`，以第五节 D1–D20 的最终决定为准，不采用前文已经被最终决定修正的建议。

## 第一批：数据层与 HTTP API

新库：`workstation/data/prompts/prompts.json`，仅首次保存创建。用户数据、备份、排他锁和临时文件均不入库；目录 README 单独说明迁移与恢复方式。

- `packages/core/src/prompts/types.ts`：词条、稳定 ID、分类、约束、草稿与发布快照、复制登记、库版本和写入命令。
- `packages/core/src/prompts/store.ts`：结构校验、CRUD（删除采用归档并可恢复）、精确重复提示、分类/标签/名称正文子串检索、导入预览、备份/差异预览/整库回滚、并发保护。
- `packages/plugin/src/host/prompts-route.ts` 与 host 入口：隔离的 `/dsh-local/ws/prompts` HTTP 接口，所有写入带 `expected: { revision, etag }`；冲突返回 HTTP 409 和 `PROMPTLIB_CONFLICT`。
- `tests/prompts-store.test.ts`、`tests/prompts-http.test.mjs`：真实临时文件与真实 HTTP 测试，无数据存储替身。

接口：GET `/prompts`（q/work/character/plot/tag/archived）、`/prompts/entry/:id`、`/prompts/backups`、`/prompts/backup-preview?name=`、`/prompts/import-preview?persona=true`；POST `/prompts/check` 校验与重复提示；POST `/prompts` 接收 create/save/publish/draft/lock/archive/restore/import/rollback/copy 命令。

### 实际验收输出（2026-10-30）

`node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/prompts-store.test.ts`

```text
✔ CRUD: stable identity, published snapshots, draft isolation, locking, archive and copy history
✔ search: OR within category, AND across dimensions, exact tags and name/body substring
✔ duplicates: exact body and polarity, distinct model/LoRA constraints are preserved
✔ backups and rollback: preview, atomic restore, monotonic revision, rejected invalid backup
✔ conflicts: stale windows, external edits with unchanged revision, exclusive writer lock
✔ legacy preview: group mapping, explicit persona, idempotent import, manual edits never overwritten
✔ retention: latest 30 plus daily last snapshot within 30 days
ℹ tests 7
ℹ pass 7
ℹ fail 0
```

`node tests/prompts-http.test.mjs`

```text
PASS prompts HTTP: create/read/search; stale write=409; missing=404; malformed JSON=400; unsupported method=405
```

`npm run check:boundaries`

```text
✔ no dependency violations found (222 modules, 983 dependencies cruised)
```

`.\node_modules\.bin\tsc.cmd --noEmit --incremental false`：无输出，退出码 0。

### 已落实的边界

- D3/D5/D8：全局一份新库；现有漫画和脚本不引用模块。旧文件只读，不改动、不同步。
- D9/D13：保存已发布词条时产生草稿，保留上次发布快照；锁定阻止编辑、发布和归档，允许复制。改名保留 ID。
- D10/D18：正文与自包含快照两种复制格式，事件与正文分开保存；快照含修订号，去向只是用户登记，后续不回写副本。复制成功后 UI 才请求登记。
- D6/D12/D15：作品、角色作为第一维的两个字段，剧情独立；多分类不拆正文，不改变拼接顺序。分类人工维护，不自动从项目推断。
- D11：四组转换为 legacy 标签，negative 标记负向，scene 不猜剧情；按来源键幂等导入，冲突一律跳过，含归档和人工修改；_persona 需单独确认。
- D14：登记 LoRA 标识、版本/文件指纹、触发词及其可核对来源；已知触发词缺失警告，未知标为未验证，不自动修正或承诺画得像。
- D16：仅正文、用途与模型/LoRA/触发词/指纹一致提示重复；保留词条由用户决定，不自动合并。
- D4/D17：保存前校验并备份；最近 30 份及近 30 天每日最后一份，恢复前也备份当前库，库 revision 单调递增。
- D18：revision + SHA-256 etag 检测外部修改，排他文件锁保护跨进程写入；没有静默覆盖。异常退出的遗留锁采用明确报错和手动恢复说明。
- D7/D19/D20：仅编辑、保存、复制；没有试画、效果记录或图片扫描。

第一批没有 UI 变动，因此截图不适用。编译产物以及原工作区已有改动不纳入提交。

第一批提交：`0fb81c7` — `feat(prompts): add global library storage and conflict-safe HTTP API`。完成提交后才开始第二批。

## 第二批：固定分区「提示词」

- `workstation/packages/ui/src/tabs.ts`：在九个已有分区之后追加固定 `prompts`，路由 `/prompts`；没有改动运行态服务 tab 的生成机制。
- `workstation/packages/ui/src/app/section-route.tsx`：接入提示词页。
- `workstation/packages/ui/src/app/workstation-app.tsx`：导航加最大宽度约束，十个固定分区在窄屏内横向滚动，不撑宽文档。
- `workstation/packages/ui/src/prompts/prompts-client.ts`：带 revision/etag 的类型化 HTTP 客户端。
- `workstation/packages/ui/src/prompts/prompts-page.tsx`：左分类、右列表及编辑详情；分类/标签/正文搜索，新建、编辑、保存校验、发布/草稿、锁定、归档与恢复、两种复制格式及用户登记、旧库导入预览、备份列表/字段差异/整库回滚。复用 primitives、page-frame、page-feedback，无新依赖和 UI 库。
- `workstation/tests/tabs.test.ts`：更新固定分区初始状态预期。
- `workstation/tests/prompts-browser.test.mjs`：真实工作站壳、真实提示词页、真实 HTTP 路由与临时 JSON 库，真实 Chromium 剪贴板；仅无关概览页和服务/任务读取使用测试环境内容。
- `workstation/tests/review-evidence/prompts-*.png`：17 张逐步截图（浅色桌面、浅/深色窄屏及深色桌面）。

复制默认取保留的发布快照，没有发布版时默认复制入口禁用；草稿必须在下拉中显式选择。剪贴板写入成功之后才写复制事件，登记失败会提示「已复制但登记失败」，允许补记。复制快照自带 ID、修订号、正文、来源与约束，脱离本库仍可使用。库修改后的历史登记显示「可能已过期」，不通知或改写项目。

保存失败保留表单，409 显示明确冲突及重新载入说明，重新载入也保留当前输入供核对。切换固定分区保留编辑状态；切换词条或回滚前，对未保存输入提供放弃确认。

### 实际验收输出（2026-10-30）

`node tests/prompts-browser.test.mjs`

```text
PASS prompts browser: fixed tenth section; real list renders 2 entries without runtime service tabs
PASS prompts browser: body substring, category intersection, exact tag filtering
PASS prompts browser: readable empty-body validation; editor persists draft, published snapshot unchanged
PASS prompts browser: draft/published transitions and locking protect editor
PASS prompts browser: real clipboard text + self-contained draft snapshot; two user registrations; stale destination warning
PASS prompts browser: create, archive and restore persist without touching copied material
PASS prompts browser: backup list, difference preview, confirmed whole-library rollback; pre-restore backup preserved
PASS prompts browser: import preview and confirmation; repeated import exposes 4 conflicts; legacy source unchanged
PASS prompts browser: tab switching retains unsaved editor; mobile has no document overflow; light/dark evidence; console errors=0; screenshots=17
```

9 组浏览器行为验收全部通过，无失败；另外断言了未发布新词条的默认复制入口禁用，回滚预览包含当前正文与备份正文的字段差异。

`npm run check:boundaries`

```text
✔ no dependency violations found (224 modules, 992 dependencies cruised)
```

`.\node_modules\.bin\tsc.cmd --noEmit --incremental false`：无输出，退出码 0。

`node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/tabs.test.ts`

```text
全部通过（35 项）
```

最终重跑数据层与 HTTP：`tests/prompts-store.test.ts` 再次 `tests 7 / pass 7 / fail 0`；`tests/prompts-http.test.mjs` 再次输出 `PASS prompts HTTP: create/read/search; stale write=409; missing=404; malformed JSON=400; unsupported method=405`。

界面机械检查：`impeccable.cmd detect --json` 对新增提示词页及客户端、固定分区及页面入口输出 `[]`。已人工检查浅色桌面、窄屏和深色桌面截图，延续现有暖色主题、字体、控件与页面层级，没有改动共享样式文件。

代表截图：`prompts-01-list.png`（列表/分类/编辑）、`prompts-05-draft.png`（保存草稿）、`prompts-08-copy.png`（复制登记）、`prompts-12-backup-preview.png`（回滚差异）、`prompts-15-mobile.png`、`prompts-17-desktop-dark.png`。完整截图位于 `workstation/tests/review-evidence/`，测试每次运行会更新这些文件。

### 验证范围与限制

需求内的两批实现和指定验收均完成。没有连接生产个人词库，也没有在正在运行的 DSH 进程内安装/热重载插件；浏览器验收通过隔离 HTTP 宿主运行真实模块。原有 `dist/client.js` 和 `dist/host.js` 已有未提交修改，未覆盖或提交；实际 DSH 加载新代码需按仓库已有方式重新构建并重启插件。没有试画或检查实际出图效果，符合 D19/D20。
