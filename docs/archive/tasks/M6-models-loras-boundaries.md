# 任务：模型清单（多版本）+ LoRA 管理 + 边界规则

> 四个阶段，**按 0 → 1 → 2 → 3 顺序做**，每阶段做完先跑一次 `build` + `tsc`，全部完成后再统一验收。
> 阶段 0/1 是「卫生与边界」，阶段 2/3 是「模型与 LoRA 的配置管理」，阶段 4 是面板。
> 结论先行：**权重文件不入库，清单 JSON 入库**（延续 D-024）。

## 阶段 0：清理残留（半小时）

```powershell
Remove-Item -Recurse -Force D:\Local_AI\workstation\.next
Remove-Item -Force D:\Local_AI\workstation\tsconfig.tsbuildinfo
Remove-Item -Recurse -Force D:\Local_AI\workstation\packages\diag
Remove-Item -Recurse -Force D:\Local_AI\workstation\scripts      # 空目录
```

再把服务层自己的 Python 助手归位：

```powershell
git mv D:\Local_AI\workstation\python D:\Local_AI\workstation\packages\core\python
```

- `packages/core/src/paths.ts` 的 `pythonDir` 改成 `path.join(包根, 'python')`——用 `import.meta.url` 或
  `new URL('../python', import.meta.url)` 解析，**不要**继续拼 `workstation/python`；
- 全文搜 `workstation/python`、`python/` 的相对引用（`runners.ts` / `live2d/python.ts` / 文档）一并改掉；
- `workstation/.gitignore` 里若有 `python/` 相关规则，删掉。

外部 Python 解释器进 Config（现在写死在引擎里）：

- `packages/core/src/config.ts` 增加 `rvcPython` / `gptsovitsPython` 两项，默认值保持现在的
  `D:\anaconda3\envs\rvc\python.exe` 与 `D:\anaconda3\envs\GPTSoVits\python.exe`；
- `paths.ts` 改为读配置；
- `packages/plugin/src/host/index.ts` 的 `Config` schema 增加这两个字段（`z.string().default('')`，空串回退默认）。

## 阶段 1：依赖边界机器化

**装依赖**：`npm install --save-dev dependency-cruiser`

**新建** `workstation/.dependency-cruiser.cjs`，规则四条：

| 规则 | 从 | 到 | 说明 |
|---|---|---|---|
| `core-not-to-view` | `packages/core/src` | `packages/ui`、`packages/plugin` | 引擎不许依赖视图/宿主 |
| `view-not-to-node` | `packages/ui/src` | `node:*` 与 Node 内建 | 视图不许碰文件系统 |
| `view-to-core-type-only` | `packages/ui/src` | `packages/core/src` | **只允许 type-only**；唯一例外是 `packages/core/src/script/logic.ts`（纯函数） |
| `no-next-anywhere` | 全仓 `packages` | `next`、`react-dom` | 外壳已退役，禁止回潮 |

实现要点：

- 用 `dependencyTypes: ['type-only']` 表达「类型可以、值不行」；
  例外规则用 `path: '^packages/core/src/script/logic\\.ts$'` + `dependencyTypesNot: ['type-only']` 放行；
- `tsConfig` 指向 `tsconfig.json`，让它认得 `@ws/*` 别名；
- 退出码非 0 即失败。

**加脚本**（`workstation/package.json`）：

```json
"check:boundaries": "depcruise packages --config .dependency-cruiser.cjs"
```

并把它加进 `npm test` 之前（或单独在验收时跑，二选一，写进 README）。

**注意**：跑一次看有没有误报。目前已知的合法跨层只有
`ui → @ws/core/script/logic`（值）与 `ui → @ws/core/{comic,dub/types}`（类型）。若出现别的，
**先报告，不要顺手改代码**。

## 阶段 2：模型清单（多版本并存）

### 2.1 清单文件

新建目录 `scripts/comic/models/`，每个底模一个 JSON：

```json
{
  "id": "anima-v1.0",
  "label": "Anima Base v1.0",
  "base": "anima",
  "checkpoint": "anima-base-v1.0.safetensors",
  "clip_name": "qwen_3_06b_base.safetensors",
  "clip_type": "pixeldit",
  "clip_device": "default",
  "vae": "qwen_image_vae.safetensors",
  "sampling": { "steps": 30, "cfg": 5, "sampler_name": "er_sde", "scheduler": "simple", "denoise": 1 },
  "canvas": { "width": 896, "height": 1152 },
  "notes": "从 promptlib 抽出的第一版；clip/vae 随底模走。"
}
```

`id` 必须与文件名一致（`anima-v1.0.json` ↔ `anima-v1.0`）。

### 2.2 promptlib 改为引用版本

`scripts/comic/promptlib.json` 的 `model` 段改成：

```json
"model": { "version": "anima-v1.0" }
```

`sampling` / `canvas` **保留在 promptlib**（它是这一份词库的默认值），但载入时若清单里有同名字段，
**以清单为准**（这样换版本连采样参数一起换）；并在 `_note` 里写明这条优先级。

### 2.3 core 新增 `packages/core/src/comic/models.ts`

导出：

- `MODELS_DIR`（`scripts/comic/models`）；
- `listModelManifests(): ModelManifest[]`——扫目录、按 id 排序；
- `readModelManifest(id: string): ModelManifest`——不存在抛 `找不到模型清单: <id>`；
- `resolveModel(lib: PromptLibrary): ResolvedModel`——`lib.model.version` → 清单；缺失时
  **回退旧的 inline `model` 写法**并给一条 warning，便于旧词库继续跑；
- `checkModels(): ModelIssue[]`——逐项校验：
  - `models/comfyui/checkpoints/<checkpoint>` 是否存在；
  - `models/comfyui/text_encoders/<clip_name>`、`models/comfyui/vae/<vae>` 是否存在；
  - `sampling` 数值范围（steps 1–100、cfg 0–20、denoise 0–1）；
  - 引用该版本、但 `baseModels` 不含它的 LoRA（和阶段 3 联动）。

`ModelIssue` 形如 `{ level: 'error' | 'warn', id, message }`。

### 2.4 类型与载入

- `packages/core/src/comic/types.ts`：`PromptLibrary.model` 改为 `{ version: string } | { checkpoint; clip_name; clip_type; clip_device; vae; lora? }`（联合类型，兼容旧档）；
- `spec.ts` 的 `loadPromptLib()`：读完 JSON 后调 `resolveModel()`，把结果写回 `lib.model` 的**规范化形态**，
  并让 `lib.sampling` / `lib.canvas` 被清单覆盖（清单缺字段则保留 promptlib 的原值）；
- `comfy.ts` **不用改**——它读的是规范化后的 `lib.model`。

### 2.5 项目钉版本

- `comic.json` 增加可选字段 `"modelVersion": "anima-v1.0"`；
- `createProject()` 写入当前默认版本；
- `runner.ts` 出图前：`const version = spec.modelVersion ?? lib.model.version`，按该版本解析清单；
  项目钉的版本在 `models/` 里不存在时 → 作业直接失败，错误文案「项目钉的模型版本 <id> 不存在」，
  **不要静默回退**；
- `validate` 增加一条 warning：项目钉的版本 ≠ 当前默认版本。

### 2.6 CLI

`packages/core/src/comic/cli.ts` 增加子命令：

```
npm run comic -- models                 # 列出所有版本，标出当前默认；打印 issues
npm run comic -- models use <id>        # 把 promptlib.model.version 写成该 id（需 writePromptLib）
npm run comic -- models migrate         # 给缺 modelVersion 的 comic.json 补上当前默认版本（幂等，打印改了哪些）
```

`spec.ts` 需要新增 `writePromptLib(lib)`（保持缩进 2、键序不变，能 round-trip）。

## 阶段 3：LoRA 清单与分组

### 3.1 清单文件

新建 `scripts/comic/loras.json`：

```json
{
  "items": {
    "anima-greg-rutkowski-style.safetensors": {
      "label": "Anima 官方 · Greg Rutkowski 画风",
      "kind": "style",
      "trigger": "",
      "baseModels": ["anima-v1.0"],
      "strengthHint": { "model": 0.8, "clip": 0.8 },
      "note": "官方 LoRA，与底模同架构。"
    }
  }
}
```

- 把 `promptlib.json` 现有的 `lora.available` 整段搬过来，逐条补 `baseModels`（不确定的写 `"*"` 表示通用）；
- `promptlib.lora` 只保留 `_note`，或整个删掉；载入时以 `loras.json` + 文件系统为准。

### 3.2 core 新增 `packages/core/src/comic/loras.ts`

- `listLoras(): LoraEntry[]`——合并 `loras.json` 与 `models/comfyui/loras/` 实际文件：
  - `present: boolean`（文件在不在）
  - `baseModels: string[]`
  - `compatibleWith(modelId): boolean`（`"*"` 或包含 modelId）
  - `usedBy: string[]`（扫 `projects/comic/*/comic.json` 的 `loras[].name`）
- `resolveLoras(lib, spec, modelVersion)`：**现有逻辑保留**，只增加一步过滤——不兼容当前版本的 LoRA 剔除，
  并返回 `dropped: { name, reason }[]`；`runner` 把它写进日志与 `validate` 的 warning。

### 3.3 CLI

```
npm run comic -- loras                  # 列表：名称 / 类型 / 触发词 / 兼容底模 / 文件是否存在 / 被哪些项目用
npm run comic -- loras --check          # 只看问题：文件缺失、兼容版本为空、被引用但不可用
```

## 阶段 4：插件路由与面板

### 4.1 路由（注意路径不能挂在 `/comic/` 下）

`GET /comic/<name>` 是项目详情，`/comic/models` 会被当成名为 `models` 的项目。
所以两条路由挂在**顶层**：

- `GET /dsh-local/ws/models` → `{ current, items: ModelManifest[], issues: ModelIssue[] }`
- `POST /dsh-local/ws/models`，body `{ action: 'use', id }` → 写 promptlib 默认版本，返回同上结构
- `GET /dsh-local/ws/loras` → `{ items: (LoraEntry & { usedBy: string[] })[] }`

实现放 `packages/core/src/comic/models-http.ts` 与 `loras-http.ts`（或合并成一个 `config-http.ts`），
插件侧在 `handleComic` 之前拦 `path === '/models'` / `'/loras'`。

### 4.2 工具

`ws_comic` 增加 action：`models`（list）/ `models-use`（切默认）/ `loras`（列出 + 问题）。
参数：`id`（models-use 必填）。

### 4.3 面板「模型」页签

`workstation-root.tsx` 加第七个页签「模型」，路径 `/models`，两段：

1. **底模**：每行显示 id、label、checkpoint/clip/vae 的文件名与存在徽标、
   sampling 摘要、`设为默认` 按钮（`POST /models`）；当前默认行高亮；
2. **LoRA**：表格显示 名称 / 类型 / 触发词 / 兼容底模 / 文件存在 / 被哪些项目引用；
   兼容性用 chip 显示，不兼容当前默认版本的整行置灰。

issues 用一条警示条列出（error 红、warn 黄），空则不显示。
全部用 `@ws/ui` 的 primitive + Tailwind；页签在 `.ws-app` 内。

**不做**：面板里编辑 LoRA 元数据。清单仍以 `loras.json` 为准（避免 UI 写坏 JSON）。

## 验收（六条）

```powershell
node packages/plugin/scripts/build.mjs
node packages/plugin/scripts/smoke.mjs
npx tsc --noEmit --incremental false
npm run check:boundaries
npm run comic -- doctor
git status --short
```

| 命令 | 期望 |
|---|---|
| build | ok；client 会因新页签变大 |
| smoke | 全过；新增断言：`/models` 200 且 items 非空、`/loras` 200 且 items 非空、`models` 的 issues 是数组 |
| tsc | **0 错误** |
| check:boundaries | 0 violations（若有误报，报告而不是改规则） |
| doctor | 路径不变；`pythonDir` 指向新位置后仍能自检通过 |
| git status | 只含本任务文件；`models/**`（权重）、`work/**`、`projects/**` 不得出现在改动里 |

另外自查：

- `npm run comic -- models` 能看到 `anima-v1.0`，且 issues 里没有 error；
- `npm run comic -- loras --check` 能报出「文件缺失 / 兼容为空」这两类问题（当前数据应无 error）；
- `npm test` 仍全绿。

## 交付格式

1. `git status --short`；
2. 六条命令完整输出；
3. `check:boundaries` 如果报了误报，贴原始输出并说明为什么；
4. 迁移命令改了哪几个 `comic.json`；
5. 偏离与未完成项。

## 不要做的事

- 不要提交权重文件（`models/comfyui/**`）、`work/**`、`projects/**`；
- 不要把 `/models` `/loras` 挂在 `/comic/` 下（会与项目名冲突）；
- 不要在面板里写 LoRA 清单（只读展示）；
- 不要为了过 `check:boundaries` 把规则放宽到 `warn`——误报要报告；
- 不要执行 `git commit`。
