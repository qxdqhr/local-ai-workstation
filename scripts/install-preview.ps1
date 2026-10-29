# Windows 预览版引导：生成配置、装依赖、构建、跑 doctor。
# 不下载权重；权重在 DSH「模型」页按 catalog 下载。
param([switch]$SkipBuild)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Workstation = Join-Path $Root "workstation"
$Config = Join-Path $Root "config.json"
$Example = Join-Path $Root "config.example.json"

Write-Host "Local_AI 预览版引导"
Write-Host "root: $Root"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "找不到 node。请安装 Node.js ^22.19 或 >=24。"
}
$nodeVersion = (& node -p "process.versions.node").Trim()
$major = [int]($nodeVersion.Split(".")[0])
if ($major -lt 22) {
    throw "Node $nodeVersion 太旧；预览版要求 ^22.19 或 >=24。"
}
Write-Host "Node: $nodeVersion"

if (-not (Test-Path $Config)) {
    if (-not (Test-Path $Example)) { throw "找不到 config.example.json" }
    $json = Get-Content -LiteralPath $Example -Raw -Encoding UTF8 | ConvertFrom-Json
    $json.root = $Root
    $json.workstation = $Workstation
    $json | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $Config -Encoding UTF8
    Write-Host "已生成 config.json（root 指向当前目录）"
} else {
    Write-Host "沿用已有 config.json"
}

if (-not (Test-Path (Join-Path $Workstation "package.json"))) {
    throw "找不到 workstation/package.json"
}

if (-not $SkipBuild) {
    Write-Host "安装依赖（npm ci）…"
    Push-Location $Workstation
    try {
        & npm ci
        if ($LASTEXITCODE) { throw "npm ci 失败（$LASTEXITCODE）" }
        Write-Host "构建插件…"
        & node packages/plugin/scripts/build.mjs
        if ($LASTEXITCODE) { throw "build 失败（$LASTEXITCODE）" }
    } finally {
        Pop-Location
    }
}

Write-Host "环境检查…"
Push-Location $Workstation
try {
    & npm run doctor
    $doctorCode = $LASTEXITCODE
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "下一步："
Write-Host "1. 安装 DSH Desktop（仓库不附带，见项目 README / 你的安装包）"
Write-Host "2. 在 DSH 里安装插件："
Write-Host "   plugin_manager install_bundle target=$Root\workstation\packages\plugin"
Write-Host "3. 重启 DSH，打开左侧「工作站」→「设置」补 Python / 端口。"
Write-Host "4. 打开「模型」页下载核心权重（约 7 GB）。"
if ($doctorCode -ne 0) {
    Write-Host ""
    Write-Host "doctor 有错误；修完再启动。" -ForegroundColor Yellow
    exit $doctorCode
}
