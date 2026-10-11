<#
.SYNOPSIS
  启动 GPT-SoVITS 自带的 UVR5 人声分离 WebUI。

.DESCRIPTION
  权重经目录联接：tools\GPT-SoVITS\tools\uvr5\uvr5_weights → models\uvr
  默认地址 http://127.0.0.1:9873

.EXAMPLE
  .\start_uvr5.ps1
  .\start_uvr5.ps1 -Port 9873 -Device cuda:0
#>
param(
    [string]$Device = "cuda:0",
    [ValidateSet("True", "False")]
    [string]$IsHalf = "True",
    [int]$Port = 9873,
    [ValidateSet("True", "False")]
    [string]$Share = "False"
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$App = Join-Path $Root "tools\GPT-SoVITS"
$Py = "D:\anaconda3\envs\GPTSoVits\python.exe"
$Models = Join-Path $Root "models\uvr"
$WeightsLink = Join-Path $App "tools\uvr5\uvr5_weights"

if (-not (Test-Path $Py)) {
    throw "找不到 GPTSoVits 环境: $Py"
}
if (-not (Test-Path $App)) {
    throw "找不到 GPT-SoVITS 程序目录: $App"
}
if (-not (Test-Path (Join-Path $Models "HP5_only_main_vocal.pth"))) {
    throw "找不到 UVR5 权重: $Models\HP5_only_main_vocal.pth"
}

# 联接兜底
if (-not (Test-Path $WeightsLink)) {
    cmd /c mklink /J "$WeightsLink" "$Models" | Out-Null
}

Remove-Item Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:http_proxy, Env:https_proxy, Env:ALL_PROXY, Env:all_proxy -ErrorAction SilentlyContinue
$env:NO_PROXY = "localhost,127.0.0.1,::1"
$env:no_proxy = "localhost,127.0.0.1,::1"
$env:HF_ENDPOINT = "https://hf-mirror.com"
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"

$condaBin = "D:\anaconda3\envs\GPTSoVits"
$ffmpegBin = "C:\Users\95166\AppData\Local\ffmpeg\ffmpeg-9.0.2-essentials_build\bin"
$env:PATH = "$App;$ffmpegBin;$condaBin;$(Join-Path $condaBin 'Library\bin');$(Join-Path $condaBin 'Scripts');$env:PATH"

Write-Host "UVR5 device=$Device half=$IsHalf"
Write-Host "URL: http://127.0.0.1:$Port"
Write-Host "Weights: $Models"
Set-Location $App
& $Py -s "tools\uvr5\webui.py" $Device $IsHalf $Port $Share @args
