# 决策记录：投稿管理模块（v1 只做 B 站）

日期：2026-11-19。需求方：主人。强度：拷打（三轮追问）。
状态：**已定，待执行**。

## 需求原文

> 现在新增一个模块用于管理投稿，先支持 b 站投稿，我现在预想的就是，当你每天定时生成好一些视频，晚上回家校验，然后直接一键把适合投稿的视频拖入到这个模块中的一个视图中，直接自动上传到我的 b 站以及其他社媒，并完成一次投稿，使用 grillme 完善需求，另外封装通用脚本，后期质量稳定了也要做成定时任务以及投稿图文，扩张小红书等，本期先做 b 站

## 一、模块形态

- **结论**：左侧新增**一级分区「投稿」**（root `/publish`），三个区：
  - **待投稿**：拖拽视频文件进来（也能点选），自动反查所属漫画项目
  - **已提交**：本站记录 + B 站审核状态
  - **失败**：失败原因 + 重试按钮
- 右侧详情面板：标题 / 标签 / 简介 / 封面 / 可见性 / 上传按钮
- 底部：B 站稿件列表（`bili upload list`）
- **理由**：主人选 A（新一级分区）。

## 二、拖入什么

- **结论**：拖**成片 mp4**（`projects/comic/<项目>/animate/*.hot.mp4` 或任意本地视频）；一次一条（不做批量队列）。
- **理由**：主人选「拖视频文件」+ 单条（批量后续再说）。

## 三、元数据（自动预填，可改）

- 标题：来自 `script.json` 的 `title`
- 简介：`theme` + 「素材来源：<热点标题>」+ 固定一行「本片由 AI 生成」
- 标签：固定标签（`学园偶像大师` / `AI漫画` / `短漫`）+ 热点关键词（从来源标题抽 2~3 个词）
- 封面：优先项目 `pages/page_01.png`，没有就用 `--cover` 不传（让 CLI 自动截帧）
- **理由**：主人选「自动预填，可改」+「固定标签 + 热点词」。

## 四、安全闸（重点）

- **默认可见性**：两种模式都支持
  - **直接公开**（默认）：必须过**二次确认弹窗**（标题/标签/封面/可见性给你核一遍）
  - **先私密**：`--private` 上传，模块里给「去 B 站改可见性」直链（**CLI 不支持改可见性**，已实测 `bili upload edit` 只有 title/desc/tag/cover/ai-declare）
- **每日上限**：默认 5 条（可改），超了拒绝并提示
- **重试**：失败自动重试 2 次（可改）
- **AI 声明**：默认勾选「含 AI 生成内容」（平台要求）
- **分区**：交给 CLI 自动预测（按标题）
- **理由**：主人选「私密 + 手动跳转」并追加「直接公开 + 二次确认也要，可选」。

## 五、脚本封装（面向扩展）

- **结论**：两层
  1. `packages/core/src/publish/`（TS）：`providers/bilibili.ts` + `meta.ts` + `store.ts` + `jobs.ts` + `http.ts`
  2. `work/scripts/publish.py`（Python 封装）：命令行入口 `publish.py upload <video> --title --tags --visibility`，内部调工作站 API，方便以后脚本化/定时
- **扩展方式**：新增平台 = 新增一个 provider（`providers/xiaohongshu.ts`），记录里 `provider` 字段区分
- **理由**：主人选「core 模块 + python 封装」。

## 六、状态跟踪

- 投稿记录存 `data/publish/records.json`（原子写）
- 后台每 **10 分钟**拉一次 `bili upload status`，更新 `reviewing/published/rejected`
- **可关闭**（设置项 `publish.statusPoll: false`）
- **理由**：主人选「记录 + 自动轮询，可关闭」。

## 七、投稿记录字段

```json
{
  "id": "pub-<时间戳>",
  "provider": "bilibili",
  "videoPath": "...",
  "projectName": "hot-1119-xxxx",
  "title": "...",
  "tags": ["学园偶像大师", "AI漫画", "..."],
  "desc": "...",
  "coverPath": "...",
  "visibility": "public | private",
  "status": "draft | uploading | submitted | reviewing | published | rejected | failed",
  "bvid": "BV...",
  "error": "...",
  "attempts": 0,
  "createdAt": "...",
  "updatedAt": "..."
}
```

## 待定问题

1. 小红书/其它平台的 provider 接口形态（等 v1 稳定）
2. 定时自动投稿的触发条件（等质量稳定）
3. 图文投稿（专栏/动态）与视频投稿分开做

## 下一步（本次执行）

1. core `publish` 模块（provider 抽象 + bilibili 实现 + 元数据反查 + 记录 + 队列 + 重试）
2. server `/api/publish/*`
3. UI 一级分区「投稿」：拖拽区 / 已提交 / 失败 / B 站列表 / 详情表单 / 二次确认弹窗
4. `work/scripts/publish.py` 封装
5. 设置项：每日上限、重试次数、默认可见性、标签、状态轮询开关
6. 验收：**dry-run 上传**（`bili --dry-run`）跑通全链路，不真发
