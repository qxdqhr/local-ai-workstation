<#
.SYNOPSIS
  启动 IndexTTS WebUI，支持语言参数。

.DESCRIPTION
  -Language ZH/EN/JA/... 控制默认合成语言。
  日语（JA）需要 IndexTTS-2.5；指定 JA 时会自动切到 2.5 与对应权重目录。
  IndexTTS-2 无语言选择，仅适合中文为主的场景。

.EXAMPLE
  .\start_indextts.ps1
  .\start_indextts.ps1 -Language JA
  .\start_indextts.ps1 -Language ja -Port 7860
  .\start_indextts.ps1 -Version 2.5 -Language EN
#>
param(
    [ValidateSet("ZH", "EN", "JA", "AR", "ES", "zh", "en", "ja", "ar", "es", "中文", "日语", "日文", "英语", "英文")]
    [string]$Language = "ZH",

    [ValidateSet("2", "2.5", "auto")]
    [string]$Version = "auto",

    [string]$HostAddress = "127.0.0.1",
    [int]$Port = 0,
    [switch]$NoFp16,
    [switch]$QwenEmo,
    [switch]$DownloadIfMissing
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_config.ps1")
$Root = Get-LocalAiRoot
$App = Join-Path $Root "tools\IndexTTS"
$Py = Get-LocalAiPython "indextts" (Join-Path $App ".venv\Scripts\python.exe")
if ($Port -le 0) { $Port = [int](Get-LocalAiConfig "services.indextts.port" 7860) }

if (-not (Test-Path $Py)) {
    throw "找不到 IndexTTS Python，请在 config.json 设置 python.indextts: $Py"
}

function Resolve-IndexTTSLang([string]$raw) {
    switch -Regex ($raw.Trim()) {
        '^(ZH|zh|中文)$' { return "ZH" }
        '^(EN|en|英语|英文)$' { return "EN" }
        '^(JA|ja|日语|日文)$' { return "JA" }
        '^(AR|ar)$' { return "AR" }
        '^(ES|es)$' { return "ES" }
        default { throw "不支持的语言: $raw（可用 ZH/EN/JA/AR/ES）" }
    }
}

$Lang = Resolve-IndexTTSLang $Language

# 日语等多语言必须走 2.5；中文默认仍可用本地已有的 IndexTTS-2
if ($Version -eq "auto") {
    if ($Lang -in @("JA", "AR", "ES")) {
        $Version = "2.5"
    } else {
        $Version = "2"
    }
}

if ($Version -eq "2" -and $Lang -ne "ZH") {
    Write-Warning "IndexTTS-2 没有语言下拉/多语言 tokenizer；$Lang 建议改用 -Version 2.5（或 -Language JA 自动切换）。"
}

$ModelDir = Join-Path $Root ("models\indextts\IndexTTS-{0}" -f $Version)
$RequiredPrimary = Join-Path $ModelDir "gpt.pth"

if (-not (Test-Path $RequiredPrimary)) {
    if ($DownloadIfMissing) {
        Write-Host "权重目录不完整: $ModelDir"
        Write-Host "将由 webui.py 尝试下载 IndexTeam/IndexTTS-$Version（体积较大，请保持网络畅通）..."
        New-Item -ItemType Directory -Force -Path $ModelDir | Out-Null
    } else {
        throw @"
找不到 IndexTTS-$Version 权重: $RequiredPrimary

日语/多语言需要 IndexTTS-2.5。当前 models\indextts 下只有 IndexTTS-2。
可任选其一：
  1) 手动下载到 $ModelDir
     modelscope download --model IndexTeam/IndexTTS-2.5 --local_dir "$ModelDir"
  2) 首次启动自动拉取：
     .\start_indextts.ps1 -Language JA -DownloadIfMissing
"@
    }
}

# 可选：为 2.5 建目录联接，方便在 tools/IndexTTS 下用相对路径
$junctionName = if ($Version -eq "2.5") { "checkpoints_25" } else { "checkpoints_2" }
$junctionPath = Join-Path $App $junctionName
if (-not (Test-Path $junctionPath)) {
    cmd /c mklink /J "$junctionPath" "$ModelDir" | Out-Null
}

Remove-Item Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:http_proxy, Env:https_proxy, Env:ALL_PROXY, Env:all_proxy -ErrorAction SilentlyContinue
$env:NO_PROXY = "127.0.0.1,localhost"
$env:no_proxy = "127.0.0.1,localhost"
$env:HF_ENDPOINT = "https://hf-mirror.com"
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"

$pyArgs = @(
    "webui.py",
    "--version", $Version,
    "--model_dir", $ModelDir,
    "--host", $HostAddress,
    "--port", "$Port"
)
if (-not $NoFp16) {
    $pyArgs += "--fp16"
}
if ($QwenEmo) {
    $pyArgs += "--qwen_emo"
}
if ($Version -eq "2.5") {
    $pyArgs += @("--lang", $Lang)
}

Write-Host "IndexTTS version=$Version lang=$Lang model_dir=$ModelDir"
Write-Host "URL: http://${HostAddress}:$Port"
Set-Location $App
& $Py @pyArgs @args
