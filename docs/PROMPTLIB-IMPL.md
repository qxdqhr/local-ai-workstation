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
