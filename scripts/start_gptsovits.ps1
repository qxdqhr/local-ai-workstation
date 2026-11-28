<#
.SYNOPSIS
  启动 GPT-SoVITS 主 WebUI。

.DESCRIPTION
  使用 conda 环境 GPTSoVits；权重经目录联接指向 models\gptsovits。
  默认界面语言 zh_CN，主端口 9874。

.EXAMPLE
  .\start_gptsovits.ps1
  .\start_gptsovits.ps1 -Language en_US
#>
param(
    [ValidateSet("zh_CN", "en_US", "ja_JP", "ko_KR", "Auto")]
    [string]$Language = "zh_CN",
    [int]$Port = 0
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_config.ps1")
$Root = Get-LocalAiRoot
$App = Join-Path $Root "tools\GPT-SoVITS"
$Py = Get-LocalAiPython "gptsovits"
$Models = Join-Path $Root "models\gptsovits"
if ($Port -le 0) { $Port = [int](Get-LocalAiConfig "services.gptsovits.port" 9874) }

if (-not $Py -or -not (Test-Path $Py)) {
    throw "找不到 GPT-SoVITS Python，请在 config.json 设置 python.gptsovits: $Py"
}
if (-not (Test-Path $App)) {
    throw "找不到 GPT-SoVITS 程序目录: $App"
}
if (-not (Test-Path (Join-Path $Models "pretrained_models\sv"))) {
    throw "找不到预训练权重: $Models\pretrained_models（请先完成安装）"
}

# 联接兜底（若被删可重建）
$pm = Join-Path $App "GPT_SoVITS\pretrained_models"
$g2 = Join-Path $App "GPT_SoVITS\text\G2PWModel"
if (-not (Test-Path $pm)) {
    cmd /c mklink /J "$pm" "$Models\pretrained_models" | Out-Null
}
if (-not (Test-Path $g2)) {
    cmd /c mklink /J "$g2" "$Models\G2PWModel" | Out-Null
}

Remove-Item Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:http_proxy, Env:https_proxy, Env:ALL_PROXY, Env:all_proxy -ErrorAction SilentlyContinue
# Gradio 对系统代理敏感；清空并放行本地
$env:NO_PROXY = "*"
$env:no_proxy = "*"
$env:all_proxy = ""
$env:ALL_PROXY = ""

$env:HF_ENDPOINT = "https://hf-mirror.com"
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"
# 8GB 显存默认半精度
$env:is_half = "True"

# 优先使用项目根目录的 ffmpeg.exe / conda env Scripts
$condaBin = Split-Path -Parent $Py
$env:PATH = "$App;$condaBin;$(Join-Path $condaBin 'Library\bin');$(Join-Path $condaBin 'Scripts');$env:PATH"

$env:WEBUI_PORT_MAIN = "$Port"
Write-Host "GPT-SoVITS lang=$Language"
Write-Host "URL: http://127.0.0.1:$Port"
Write-Host "App: $App"
Set-Location $App
& $Py "webui.py" $Language @args
