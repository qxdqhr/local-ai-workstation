<#
.SYNOPSIS
  启动 RVC WebUI（翻唱换声）。

.DESCRIPTION
  conda 环境 rvc；权重经目录联接：
    tools\RVC\assets → models\rvc\assets
    assets\weights → models\rvc\weights
    assets\indices → models\rvc\indexes
  默认地址 http://127.0.0.1:7865
  角色 .pth 放到 models\rvc\weights\<角色名>.pth

.EXAMPLE
  .\start_rvc.ps1
  .\start_rvc.ps1 -Port 7865 -NoAutoOpen
#>
param(
    [int]$Port = 0,
    [switch]$NoAutoOpen
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_config.ps1")
$Root = Get-LocalAiRoot
$App = Join-Path $Root "tools\RVC"
$Py = Get-LocalAiPython "rvc"
$Assets = Join-Path $Root "models\rvc\assets"
$Weights = Join-Path $Root "models\rvc\weights"
$Indexes = Join-Path $Root "models\rvc\indexes"
if ($Port -le 0) { $Port = [int](Get-LocalAiConfig "services.rvc.port" 7865) }

if (-not $Py -or -not (Test-Path $Py)) {
    throw "找不到 RVC Python，请在 config.json 设置 python.rvc: $Py"
}
if (-not (Test-Path $App)) {
    throw "找不到 RVC 程序目录: $App"
}
if (-not (Test-Path (Join-Path $Assets "hubert_base\pytorch_model.bin"))) {
    throw "找不到 Hubert 权重: $Assets\hubert_base\pytorch_model.bin"
}
if (-not (Test-Path (Join-Path $Assets "rmvpe\rmvpe.pt"))) {
    throw "找不到 rmvpe: $Assets\rmvpe\rmvpe.pt"
}

function Ensure-Junction([string]$Link, [string]$Target) {
    if (Test-Path $Link) {
        $item = Get-Item $Link -Force
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { return }
        Remove-Item $Link -Recurse -Force
    }
    New-Item -ItemType Directory -Force -Path $Target | Out-Null
    cmd /c mklink /J "$Link" "$Target" | Out-Null
}

Ensure-Junction (Join-Path $App "assets") $Assets
Ensure-Junction (Join-Path $Assets "weights") $Weights
Ensure-Junction (Join-Path $Assets "indices") $Indexes

# ffmpeg.exe / ffprobe.exe 固定从 tools/ffmpeg/bin 拷进 RVC 根目录
$ffBin = Join-Path $Root "tools\ffmpeg\bin"
fmpegin"
if ($ffBin) {
    foreach ($exe in @("ffmpeg.exe", "ffprobe.exe")) {
        $dst = Join-Path $App $exe
        if (-not (Test-Path $dst)) {
            Copy-Item (Join-Path $ffBin $exe) $dst -Force
        }
    }
}

Remove-Item Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:http_proxy, Env:https_proxy, Env:ALL_PROXY, Env:all_proxy -ErrorAction SilentlyContinue
$env:NO_PROXY = "localhost,127.0.0.1,::1"
$env:no_proxy = "localhost,127.0.0.1,::1"
$env:HF_ENDPOINT = "https://hf-mirror.com"
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"
$env:GRADIO_ANALYTICS_ENABLED = "False"
$env:is_half = "True"
$env:PYTHONUNBUFFERED = "1"
$env:PIP_CACHE_DIR = Join-Path $Root "cache\pip"

$condaBin = Split-Path -Parent $Py
$env:PATH = "$App;$ffBin;$condaBin;$(Join-Path $condaBin 'Scripts');$(Join-Path $condaBin 'Library\bin');$env:PATH"

Write-Host "RVC port=$Port half=True"
Write-Host "URL: http://127.0.0.1:$Port"
Write-Host "Weights: $Weights"
Set-Location $App

$extra = @("--pycmd", $Py, "--port", "$Port")
if ($NoAutoOpen) { $extra += "--noautoopen" }
# 不用 -I：Python 3.12 的 -I 隐含 -P，会去掉脚本目录导致 configs 导入失败
& $Py "webui.py" @extra @args
