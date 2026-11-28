$ErrorActionPreference = "Stop"

function Get-ComfyRoot {
    $root = if ($env:LOCAL_AI_HOME) { [IO.Path]::GetFullPath($env:LOCAL_AI_HOME) } else { Split-Path -Parent $PSScriptRoot }
    if (Get-Command Get-LocalAiConfig -ErrorAction SilentlyContinue) {
        $root = [string](Get-LocalAiConfig "root" $root)
    }
    return [IO.Path]::GetFullPath($root)
}

function Test-ComfyPython {
    param(
        [string]$Exe,
        [string]$Code
    )
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $prevNative = $null
    if (Test-Path variable:PSNativeCommandUseErrorActionPreference) {
        $prevNative = $PSNativeCommandUseErrorActionPreference
        $PSNativeCommandUseErrorActionPreference = $false
    }
    try {
        & $Exe -c $Code *> $null
        return ($LASTEXITCODE -eq 0)
    } catch {
        return $false
    } finally {
        $ErrorActionPreference = $prevEap
        if ($null -ne $prevNative) {
            $PSNativeCommandUseErrorActionPreference = $prevNative
        }
    }
}

function Resolve-ComfyPython {
    # py.exe 在本机没有登记解释器，会直接打印 No installed Python found!
    $configured = ""
    if (Get-Command Get-LocalAiConfig -ErrorAction SilentlyContinue) {
        $configured = [string](Get-LocalAiConfig "python.comfyui" "")
    }
    if ($configured -and (Test-Path $configured) -and (Test-ComfyPython $configured "import torch")) {
        return $configured
    }
    $candidates = @()
    foreach ($cmd in @(Get-Command python -All -ErrorAction SilentlyContinue)) {
        $src = [string]$cmd.Source
        if (-not $src) { continue }
        if ($src -match "WindowsApps") { continue }
        if ($src -match "\\py\.exe$") { continue }
        if ($candidates -notcontains $src) { $candidates += $src }
    }
    foreach ($src in $candidates) {
        if (Test-ComfyPython $src "import torch") { return $src }
    }
    foreach ($src in $candidates) {
        if (Test-ComfyPython $src "import sys") { return $src }
    }
    throw "找不到带 torch 的 Python。请安装可运行 ComfyUI 的 python，并把它加入 PATH（不要用 Microsoft Store 占位符或空的 py 启动器）。"
}

function Start-LocalComfyUIWorkflow {
    param(
        [Parameter(Mandatory = $true)]
        [string]$WorkflowFileName,
        [int]$Port = 8188
    )

    $root = Get-ComfyRoot
    $comfy = Join-Path $root "tools\ComfyUI"
    $workflow = Join-Path $comfy "user\default\workflows\$WorkflowFileName"
    if (-not (Test-Path (Join-Path $comfy "main.py"))) {
        throw "找不到 ComfyUI: $comfy"
    }
    if (-not (Test-Path $workflow)) {
        throw "找不到工作流: $workflow"
    }

    $query = [uri]::EscapeDataString($WorkflowFileName)
    $url = "http://127.0.0.1:${Port}/?workflow=$query"
    $listening = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if ($listening) {
        Start-Process $url
        return
    }

    $python = Resolve-ComfyPython
    # 等页面起来后再打开浏览器。不要再开一个可见的 PowerShell 窗口。
    Start-Job -ScriptBlock {
        param($Port, $Url)
        foreach ($i in 1..180) {
            try {
                $resp = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/" -UseBasicParsing -TimeoutSec 2
                if ($resp.StatusCode -ge 200) {
                    Start-Process $Url
                    return
                }
            } catch {
                Start-Sleep -Seconds 1
            }
        }
    } -ArgumentList $Port, $url | Out-Null

    Set-Location -LiteralPath $comfy
    & $python main.py --listen 127.0.0.1 --port $Port --disable-auto-launch
    if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}
