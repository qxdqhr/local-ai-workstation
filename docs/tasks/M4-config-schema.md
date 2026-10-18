# 任务：把插件根目录做成 Config 可配

> 现在 `apply` 里写的是 `config?.root ?? 'D:\\Local_AI'`，等于硬编码。
> 这一步加上 `Config` schema，让 `cordis.patch.yml` 的 `config:` 能改根目录与 ffmpeg 路径。

## 1. 加校验依赖

```powershell
cd D:\Local_AI\workstation
npm install --save-dev schemastery
```

用上游包 `schemastery`（`@deepseek-ai/schemastery` 也行，二者 API 相同；已装插件里
`dsh-routing-suite` 用前者、`git-code` 用后者）。它会被 esbuild 打进 `dist/host.js`，
所以放 `devDependencies` 就够，不用进 `files`。

## 2. 导出 Config 并真正使用它

`packages/plugin/src/host/index.ts`：

```ts
import z from 'schemastery';

export const Config = z.object({
  root: z.string().default('D:\\Local_AI')
    .description('Local_AI 根目录（含 models/、tools/、projects/）'),
  workstation: z.string().default('')
    .description('workstation 目录，留空表示 root/workstation'),
  ffmpegDir: z.string().default('')
    .description('ffmpeg 所在目录，留空用内置默认值'),
  manageProcesses: z.boolean().default(true)
    .description('是否在启动/卸载时对账并回收本插件拉起过的进程'),
});
```

`apply` 里改成：

```ts
configureCore({
  root: config.root,
  workstation: config.workstation || undefined,
  ffmpegDir: config.ffmpegDir || undefined,
});

if (config.manageProcesses !== false) void startupReconcile();
```

**注意**：`configureCore` 的语义是「后写覆盖，空串也算值」，所以空串必须转成 `undefined`，
否则会把 `workstation` 覆盖成 `''`。

## 3. 文档与示例

- `packages/plugin/cordis.patch.yml`：保持现状（不加 `config`，用默认值即可），
  但在文件顶部补一段**注释掉的**示例：

```yaml
# 可选配置（改完需要 remove_bundle → install_bundle 再重启）：
#      config:
#        root: 'D:\Local_AI'
#        ffmpegDir: 'C:\Users\<你>\AppData\Local\ffmpeg\ffmpeg-9.0.2-essentials_build\bin'
```

- `packages/plugin/README.md`：加一节「配置」，列出四个字段、默认值、以及
  「改配置要走 remove_bundle → install_bundle，然后重启宿主」。

## 4. 冒烟

`packages/plugin/scripts/smoke.mjs` 里加三条（`host` 就是 `dist/host.js` 的导出）：

```js
check('导出 Config', typeof host.Config === 'function');
check('Config 默认 root', host.Config({}).root === 'D:\\Local_AI');
check('Config 接受覆盖', host.Config({ root: 'D:\\elsewhere' }).root === 'D:\\elsewhere');
```

如果 schemastery 的 schema 不是「可直接调用」的形式，就换成它对应的校验入口
（例如 `Config.resolve?.(...)` 或 `schema.parse`），**以实际 API 为准**，别硬套。

## 5. 顺手确认（不改进代码，只报告）

跑一次：

```powershell
node -e "const {apply}=require('./packages/plugin/dist/host.js')" 2>$null
```

不需要真的执行；改为在 README 的「配置」一节里写清楚：
`GET /dsh-local/ws/ping` 返回的 `root` 就是当前生效的根目录，改完配置可以用它核对。

## 6. 验收（四条）

```powershell
node packages/plugin/scripts/build.mjs
node packages/plugin/scripts/smoke.mjs
npx tsc --noEmit --incremental false
npm run comic -- doctor
```

期望：

| 命令 | 期望 |
|---|---|
| build | `[build] ok`；host 会因打进 schemastery 涨 30–60 KB |
| smoke | 全过，新增三条 Config 断言 ok |
| tsc | 只允许 `tests/dub-script.test.ts(85,39)` 那条既有错误 |
| comic doctor | 路径不变 |

实时确认（改配置 → 生效）由验收方在重启后做，不在本任务范围。

## 7. 交付格式

1. `git status --short`；
2. 四条命令完整输出；
3. `Config` 实际的校验 API 是什么形态（贴一行用法）；
4. 偏离与未完成项。

## 8. 不要做的事

- 不要把这个包的 `dsh.client` / 客户端代码改成依赖 Config（配置只在 host 侧生效）；
- 不要在默认 patch 里真的写入 `config`（避免安装到别人机器上时锁死盘符）；
- 不要手改 `dist/**`；
- 不要执行 `git commit`。
