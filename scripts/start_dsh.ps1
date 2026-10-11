<#
.SYNOPSIS
  在新终端里后台启动 DeepSeek Harness Web UI。

.DESCRIPTION
  使用 agent 目录里本地安装的 @deepseek-ai/dsh。
  当前窗口只负责拉起服务，服务在单独的 cmd 窗口里运行。
  默认地址 http://127.0.0.1:3080

.EXAMPLE
  .\start_dsh.ps1
  .\start_dsh.ps1 -Port 3080 -NoAutoOpen
#>
param(
    [int]$Port = 3080,
    [switch]$NoAutoOpen
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$App = Join-Path $Root "agent"
$Dsh = Join-Path $App "node_modules\.bin\dsh.cmd"

if (-not (Test-Path $App)) {
    throw "找不到 DeepSeek Harness 目录: $App"
}
if (-not (Test-Path $Dsh)) {
    throw "找不到 dsh: $Dsh`n请先在 agent 目录执行 npm install @deepseek-ai/dsh"
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "找不到 node。DeepSeek Harness 需要 Node.js ^22.19.0 或 >=24"
}

$launch = "title `"DeepSeek Harness :$Port`" & `"$Dsh`" web --host 127.0.0.1 --port $Port"
if ($NoAutoOpen) { $launch += " --no-open" }
foreach ($extraArg in $args) {
    $safe = "$extraArg".Replace('"', '\"')
    if ($safe -match '\s') { $launch += " `"$safe`"" } else { $launch += " $safe" }
}

$proc = Start-Process -FilePath "cmd.exe" -WorkingDirectory $App -ArgumentList "/k", $launch -PassThru
Write-Host "DeepSeek Harness port=$Port"
Write-Host "URL: http://127.0.0.1:$Port"
Write-Host "后台终端 PID: $($proc.Id)"
