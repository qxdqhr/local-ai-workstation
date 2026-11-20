# 任务：补回退役时丢掉的两条后端路由（作业产物 / 角色列表）

> 退役 Next 时，`/api/media` 与 `/api/voices` 跟着 `app/` 一起删掉了。
> 插件现在没有替代品：`ws_job` 出的图/音频/glb 落盘了，但界面上点不开，HTTP 也取不到。
> 这一步把它们补进 core + 插件，并让面板的作业行能显示产物。

## 1. `/media`（作业产物）

**原实现**（已删，语义照抄）：`workstation/app/api/media/route.ts`

- 查询参数：`job`（作业 id）、`kind`（`output` / `passed` / `rejected_pitch`）、`name`（文件名）；
- 用 `@ws/core/review` 的 `mediaFile(jobId, kind, name)` 定位文件（它自带作业存在性检查与 `safeName`）；
- 扩展名 → Content-Type：`.png image/png`、`.jpg/.jpeg image/jpeg`、`.webp image/webp`、
  `.wav audio/wav`、`.glb model/gltf-binary`，其余 `application/octet-stream`；
- 文件不存在 → 404；`mediaFile` 抛错（作业不存在 / 未知 kind）→ 400。

**怎么做**：

1. 新建 `packages/core/src/media-http.ts`，导出 `jobMediaGet(request: Request): Response`；
2. `packages/plugin/src/host/index.ts` 在 `/jobs` 之外挂一条 **exact** 路由 `/media`（GET），
   用已有的 `writeWebResponse` 写回二进制；
3. `packages/plugin/scripts/smoke.mjs` 加两条：
   - `GET /media?job=nope&kind=output&name=x` → 400（不是 500）；
   - `GET /media`（缺参数）→ 400。

## 2. `/voices`（角色列表）

**原实现**：`workstation/app/api/voices/route.ts` → `{ voices: listVoices() }`。

**怎么做**：

1. `packages/core/src/voices-http.ts` 导出 `voicesGet(): Response`，**不要**调 `queueReady()`——
   插件不负责跑队列；
2. 插件挂 exact 路由 `/voices`（GET）；
3. 冒烟加一条：`/voices` 200 且 `voices` 是数组。

## 3. 面板里能看到作业产物

`packages/plugin/src/client/panel.tsx` 的作业行目前只显示 id/type/status。改成：

- 若 `job.output?.files` 是非空数组：对每个文件名渲染一个 40px 缩略图
  `src={api('/media?job=' + job.id + '&kind=output&name=' + encodeURIComponent(name))}`；
- 若是 `job.output?.file`（单个文件）：图片同样显示缩略图，`.wav` / `.glb` 显示文件名链接
  （加 `download`）；
- 没有产物就维持现状，不要占位。
- `JobRow` 类型补上 `output?: { files?: string[]; file?: string }`。
- 缩略图加载失败不要整行报错，`onError` 里把图片换成文件名文本即可。

## 4. 文档

- `workstation/README.md`：确认已经写成「界面在 DSH 插件里 / CLI 用法不变」；若还是旧的 `npm run dev`，改掉；
- 根 `README.md`：确认没有残留「workstation 是 Next 控制台 / :3000 / app/api」的描述。

## 5. 验收（四条）

```powershell
node packages/plugin/scripts/build.mjs
node packages/plugin/scripts/smoke.mjs
npx tsc --noEmit --incremental false
npm run comic -- doctor
```

期望：

| 命令 | 期望 |
|---|---|
| build | `[build] ok`；host 体积略有增长 |
| smoke | 全过，新增三条 `/media`、`/voices` 断言为 ok |
| tsc | 只允许 `tests/dub-script.test.ts(85,39)` 那条既有错误 |
| comic doctor | 路径与之前一致 |

**不要求**重启 DSH 验证——host 改动要下一次重启才生效，实时确认由验收方来做。

## 6. 交付格式

1. `git status --short`；
2. 四条命令的完整输出；
3. 偏离与未完成项。

## 7. 不要做的事

- 不要动 `packages/core/src/{comic,dub,live2d,script}` 的既有语义；
- 不要手改 `dist/**`；
- 不要把 `queueReady()` 塞进 `/voices`；
- 不要执行 `git commit`。
