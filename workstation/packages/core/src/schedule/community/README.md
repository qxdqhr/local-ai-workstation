# 定时生图的社区词库

数据来自 [Dynamic Prompts 的 Jumbo 集合](https://github.com/adieyal/sd-dynamic-prompts/tree/de056ff8d80e4ad120e13a90cf200f3383f427c6/collections/jumbo)，保留上游 MIT LICENSE。没有引入扩展代码或远程推理服务。

目录中的六个 txt 为固定提交的原始文件。refresh.mjs 处理首尾空格、大小写、候选分支、拼写、去重和内容过滤，将可用词写成 snapshot.ts。运行时直接从构建产物读取。抽词结果写入作业的 randomPromptSources，附上提交号及组合文本，供历史和黑名单识别。

在 workstation 下运行以下命令即可用本地原文重新生成并验证。

    node packages/core/src/schedule/community/refresh.mjs --local
    npm run test:schedule
    npm run build

升级时先审核上游文件和授权，更新脚本的 revision 及同一提交的原始文本，再运行以上命令。脚本不带 --local 时从指定提交下载并生成快照，不会替换原始文本。定时任务不会自动追踪上游。

仅应用于定时生图和该页面的立即执行。普通单次生图和个人提示词库保持独立。职业词较多，地点以住宅及周边为主。随机组合没有语义校验，LoRA 的触发词也可能与抽取结果冲突。
