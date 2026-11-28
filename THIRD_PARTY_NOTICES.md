# Third-Party Notices

This repository contains **code and configuration**, not model weights or third-party binaries.
The following components are external dependencies or download targets. Check the linked upstream
terms before redistributing anything.

## Runtime / host

| Component | Role | License / terms |
|---|---|---|
| DeepSeek Harness (DSH) | Host application; not bundled | See the DSH distribution you installed |
| ComfyUI | Image generation runtime; downloaded separately, not bundled | GPL-3.0 (upstream) |
| Node.js | Runtime | MIT-style Node license |
| [Lucide](https://lucide.dev) / lucide-react | UI icons | ISC; see the dependency's bundled license and notices |

## Models / weights (downloaded, not stored in this repo)

| Component | Role | Terms |
|---|---|---|
| Anima Base v1.0 | Comic checkpoint | CircleStone Labs Non-Commercial License (see Hugging Face model card) |
| Qwen3 0.6B text encoder | Text encoder for Anima | See upstream Qwen license |
| Qwen Image VAE | VAE for Anima | See upstream license |
| Depth-Anything-V2-Small | 2.5D depth model | Apache-2.0 (upstream) |
| LoRA files | Optional styles/characters | Each Civitai/Hugging Face page's own license |

Model catalog: [`scripts/comic/catalog.json`](scripts/comic/catalog.json). Each entry carries its
source and license string. The catalog intentionally does **not** mirror weights.

## Tools (installed separately)

| Tool | Role | Upstream |
|---|---|---|
| GPT-SoVITS | Voice / UVR5 web UI | https://github.com/RVC-Boss/GPT-SoVITS |
| IndexTTS | Narration | https://github.com/index-tts/index-tts |
| RVC | Voice conversion | https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI |
| UVR5 | Vocal separation | via GPT-SoVITS distribution |
| PSD2Live / TripoSG | Live2D / 3D helpers | see their upstream projects |

## Assets

- No character art, voice models, or personal training data are licensed for redistribution by this
  repository. The `projects/` sample definitions are for local testing only; replace them with your
  own original material before publishing a release.
- The build output (`dist/`) contains only this project's code and Tailwind CSS.

If you believe a notice is missing or incorrect, open an issue with the exact component and source.

## lyric-grid-tool（词格工具）

- 上游：https://github.com/qxdqhr/lyric-grid-tool
- 本机位置：`tools/lyric-grid`，由工作站按需拉起，**未再分发**
- 许可证：上游仓库未提供 LICENSE 文件、`package.json` 未声明 license（AUDIT-008）
- 处置：仅本机自用；若要对外分发，必须先向上游作者确认许可或替换实现
