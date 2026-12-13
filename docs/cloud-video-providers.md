# 云端生成平台

「云端生成」下的各个页签独立提交和查询任务。远端 ComfyUI 页签继续使用原有远端地址和工作流。即梦、火山方舟、通义万相和 Runway 由工作站后端分别调用官方接口，提交后用平台任务 ID 查询进度。

| 平台 | 已接入模型 | 本页支持 | 凭据和接口 |
| --- | --- | --- | --- |
| 即梦 | 视频 3.0 Pro | 文生视频、首帧图生视频，5 或 10 秒 | 智能视觉 AK/SK。官方已标注下线中，该页签用于仍有旧接口权限的账户。 |
| 火山方舟 | Seedance 2.5 | 文生视频、首帧图生视频，4–30 秒，720P 或 1080P | 火山方舟标准按量 API Key。即梦旧接口下线后可选用此路径。 |
| 通义万相 | Wan 2.7 | 文生视频、首帧图生视频，2–15 秒，720P 或 1080P | 阿里云百炼 API Key 与工作空间 ID。北京和新加坡使用各自的区域域名。 |
| Runway | Gen-4.5 | 文生视频、首帧图生视频，2–10 秒，横版或竖版 | Runway 开发者 API Key。按文生和图生分别提交，统一查询平台任务。 |

官方文档：[即梦视频 3.0 Pro](https://docs.volcengine.com/docs/jimeng-ai/jimeng-ai-video-generation-30-pro-interface-documentation)、[即梦旧接口状态](https://docs.volcengine.com/docs/jimeng-ai/jimeng-ai-video-generation-30-pro-product-introduction)、[火山引擎签名](https://docs.volcengine.com/docs/api-signature-call-guide/signature-method)、[火山方舟视频生成](https://console.volcengine.com/ark/region:cn-beijing/docs/video-generation-tutorial)、[通义万相文生视频](https://www.alibabacloud.com/help/en/model-studio/text-to-video-api-reference)、[通义万相图生视频](https://www.alibabacloud.com/help/en/model-studio/image-to-video-general-api-reference)、[Runway API](https://docs.dev.runwayml.com/api/)。

## 本机凭据

在工作站数据目录的 `workstation/data/secrets/video-providers.json` 只填写需要使用的平台。密钥仅由后端读取，该目录已被 Git 忽略。保存后在平台页签点击「重新检查」。

```json
{
  "jimeng": { "accessKeyId": "", "secretAccessKey": "" },
  "ark": { "apiKey": "" },
  "wan": { "apiKey": "", "workspaceId": "", "region": "cn-beijing" },
  "runway": { "apiKey": "" }
}
```

也可在启动工作站前设置环境变量。对应的环境变量覆盖本机文件中的值。

- 即梦使用 `JIMENG_ACCESS_KEY_ID` 和 `JIMENG_SECRET_ACCESS_KEY`。
- 火山方舟使用 `ARK_API_KEY`。此页签使用标准按量接口，Agent Plan 密钥对应独立接口。
- 通义万相使用 `DASHSCOPE_API_KEY`、`DASHSCOPE_WORKSPACE_ID` 和可选的 `DASHSCOPE_REGION`，后者接受 `cn-beijing` 和 `ap-southeast-1`。
- Runway 使用 `RUNWAYML_API_SECRET`。

## 提交和领取结果

先在对应平台开通所选模型，再选择文生视频或首帧图生视频。首帧可选本地 JPEG/PNG（最多 4 MB）或公网 HTTPS 图片地址。提交可能产生平台费用。提交后，页签每 15 秒查询任务；关掉页签不会取消平台任务，回来可继续查询，也可输入已知的平台任务 ID。

生成成功后，在平台链接有效期内点击「打开或下载视频」，并按需保存到本地。工作站会记住各平台最后跟踪的任务 ID，结果链接由平台托管。停止跟踪仅清除工作站对该任务的跟踪，不会取消云端任务。
