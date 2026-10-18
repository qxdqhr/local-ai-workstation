# 任务：恢复建模入口 + 修类型错 + 面板提交作业

> 三件事一轮做完，验收一次。A 与 C 都碰 host/UI，B 是一行测试修补。
> 顺序建议：B（最快，先让 `tsc` 干净）→ A → C。

## A. 建模（model）现在没有任何入口

**背景**：`@ws/core/create-job.ts` 一直支持两条建模路径——multipart 表单（`createModel(form)`），
以及 `createJob` 对 `multipart/form-data` 的分派；但插件 `/jobs` 只收 JSON 且显式拒绝 `model`：

```ts
if (kind === 'model') return { status: 400, body: { ok: false, error: '建模作业需要上传图片，这一版路由只接受 JSON' } };
```

当时理由是「留在 Next 路由」，Next 已删（`97d4984`），所以现在哪都进不去。

### A1. `/jobs` 支持 multipart 透传

`packages/plugin/src/host/index.ts` 的 `POST /jobs`：

- 现在：`readJson(req)` → `submitJob(body)`；
- 改成：**原样构造 Request 交给 `createJob`**（`@ws/core/create-job`），它对
  `content-type: multipart/form-data` 会走 `createFromForm`，对 JSON 走原有分支。
- 现有 `actions.ts` 里的 `submitJob(body)` 可以保留给工具用，但路由层不要再做类型白名单。

**重构建议**：`rawRequest()` 目前住在 `live2d-route.ts`、`nodeRequest()` 住在 `script-route.ts`。
把这两个函数抽到新文件 `packages/plugin/src/host/body.ts`，`live2d-route` / `script-route` / `index` 都从那里引，
避免 host 路由之间互相 import。

### A2. core 支持「按本地路径建模」（给 Agent 用）

`@ws/core/create-job.ts` 的 JSON 分支加：

```ts
if (kind === "model") return createModelFromPath(body);
```

`createModelFromPath(body)` 要求：

- `image`（或 `imagePath`）是**绝对路径**且文件存在，否则抛「找不到图片」；
- 复制到 `jobWorkDir(id)/input/<basename>`（沿用 `createModel` 的命名清洗规则）；
- `faces` 默认 16000，范围 500–20000；`seed` 原样字符串（空串表示随机）；
- 复用 `base('model', '建模', { imagePath, seed, faces }, id)` 与 `writeJob`。

### A3. `ws_job` 放开 model

`packages/plugin/src/host/tools.ts`：

- `type` 的 enum 加上 `model`；
- 参数增加 `image`（字符串，本地绝对路径）与 `faces`（数字）；
- 透传时把 `image` 同时写成 `image` 字段即可（A2 认它）。

### A4. 冒烟（两条，都不许创建真实作业）

```js
// 1) multipart 能进到 createFromForm：type=model 但没有文件 → 400「请上传图片」
const form = new FormData();
form.set('type', 'model');
const res = fakeRes();
await route.handler(
  { method: 'POST', url: '/dsh-local/ws/jobs', headers: { 'content-type': 'multipart/form-data; boundary=x' }, ... },
  res,
);
```

注意：手工构造的 boundary 不合法时 `formData()` 会抛，**用 `new Request(url, { method:'POST', body: form })`
拿到它自动生成的 boundary 与流**，再把该 Request 的 headers/async-iterator 喂给 handler 更稳。
如果这一步在冒烟里太绕，就退而求其次：直接测 A2 ——

```js
// 2) JSON 建模传一个不存在的路径 → 400，且 data/jobs 里没有新增文件
```

**硬要求**：这两条断言都不能在 `workstation/data/jobs` 里留下新作业。测试前后可以比一下目录文件数。

## B. 修掉那条一直挂着的类型错

`tests/dub-script.test.ts(85,39)`：`DubRow` 的 `tone` 是必填（`packages/core/src/dub/types.ts:80`），
但测试里的行字面量没写。

**改测试，不要改类型**：给测试里那几行 `DubRow` 补 `tone: ""`（`setBinding` 未指定语气时服务端就是空串）。
改完 `npx tsc --noEmit` 必须是 **0 错误**。

## C. 面板能提交文生图 / 念稿作业

`packages/plugin/src/client/panel.tsx` 的「服务」页签，在服务卡与作业卡之间加一张「提交作业」卡：

- 顶部两个切换按钮：`文生图` / `念稿`（用 `Button`，选中态用 `ws-btn-primary`）；
- **文生图**：`positive`（Textarea，必填）、`negative`（Input）、`seed`（Input，留空随机）、
  `width`/`height`（Input number，默认 896/1152）；
- **念稿**：`character`（Select，选项来自 `GET /voices`）、`text`（Textarea，必填）、
  `lang`（Select：ZH / JA）；
- 提交：`POST /jobs`，body 形如 `{ type:'image', ... }` 或 `{ type:'tts', ... }`；
  成功后清空表单、刷新作业列表、在卡片里显示新作业 id；
- 失败：把服务端 `error` 显示在卡片内（不要弹窗、不要整页报错）；
- 只对 `image` / `tts` 做表单；`model` / `character` 仍然走工具，不在面板里做上传；
- 全部用 `@ws/ui` 的 primitive 与 Tailwind utility；这个页签在 `.ws-scope` 下，不要用 legacy 类。

## D. 仓库卫生（不要做多余的事）

- **不要**提交 `projects/**`、`data/**`、`work/**`；
- 在 `workstation/.gitignore` 末尾加一行 `projects/comic/hanami_training_8p/`（那 266 MB 的项目保持原地、不入库）；
- 其余产物路径不动。

## 验收（五条）

```powershell
node packages/plugin/scripts/build.mjs
node packages/plugin/scripts/smoke.mjs
npx tsc --noEmit --incremental false
npm run comic -- doctor
git status --short
```

| 命令 | 期望 |
|---|---|
| build | `[build] ok` |
| smoke | 全过，含 A4 的两条新断言 |
| tsc | **0 错误**（B 修完之后那条既有错也没了） |
| doctor | 路径不变 |
| git status | 只含本任务文件；`projects/` 不出现在改动里 |

## 交付格式

1. `git status --short`；
2. 五条命令完整输出；
3. 冒烟里 A4 用的哪种写法（真实 multipart 还是退而测路径校验），以及为什么；
4. 偏离与未完成项。

## 不要做的事

- 不要为了过 `tsc` 把 `DubRow.tone` 改成可选——那是掩盖；
- 不要在面板里做文件上传（model/character 的上传不在本轮）；
- 不要手改 `dist/**`；
- 不要执行 `git commit`。
