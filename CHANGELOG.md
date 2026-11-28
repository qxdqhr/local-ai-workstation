# Changelog

## v0.3.0-preview.1（未发布）

### Added

- 单一项目配置 `config.json`：root、ffmpeg、4 个 Python、6 个服务端口/启用开关、功能开关、下载设置。
- 「设置」页与 `GET/PUT /dsh-local/ws/config`。
- 模型目录 `scripts/comic/catalog.json`：本机扫描、SHA256 校验、断点续传下载、来源/许可展示。
- 「模型」页权重卡片：已安装/缺失/进度/取消/校验。
- `GET /dsh-local/ws/doctor` 与设置页「环境检查」；`npm run doctor` CLI。
- Windows 引导脚本 `scripts/install-preview.ps1`。

### Changed

- `services.ts` 端口与 Python 全部来自配置；RVC/GPT-SoVITS conda 目录从 Python 路径推导。
- `scripts/_config.ps1` 统一读取配置，服务启动脚本不再写死个人路径/端口。
- `launcher.ts` 不再读 `launcher-ports.json`；旧文件已删除。
- 插件配置 `Config` 只作为 bootstrap；`root` 默认从插件位置推导。
- `package.json` 测试新增配置、模型目录、下载测试。

### Security

- 移除个人默认路径；发布包不包含 DSH、ComfyUI、模型权重、个人音色或公网穿透脚本。
- 下载器只接受 catalog 中的 id，目标路径限制在 `models/` 下，完成后校验 SHA256。

### Known issues

- 下载器暂不读取 `download.proxy`（Node fetch 不认 HTTP_PROXY）。
- 设置页/`/config` 是新 host 代码，更新后需重启 DSH。
- 安装器只做依赖/构建/doctor；模型权重由「模型」页下载。
