$ErrorActionPreference = "Stop"
if (-not $env:LOCAL_AI_HOME) { $env:LOCAL_AI_HOME = $PSScriptRoot }
$env:LOCAL_AI_HOME = (Resolve-Path -LiteralPath $env:LOCAL_AI_HOME).Path
if ($env:LOCAL_AI_CONFIG) { $env:LOCAL_AI_CONFIG = (Resolve-Path -LiteralPath $env:LOCAL_AI_CONFIG).Path }
Set-Location (Join-Path $PSScriptRoot 'workstation')
if (-not (Test-Path 'node_modules/next/package.json')) { throw '请先在 workstation 目录运行 npm ci。' }
if ($args -contains '-Dev') { npm run dev; exit $LASTEXITCODE }
if (($args -contains '-Build') -or -not (Test-Path 'packages/web/.next/BUILD_ID')) {
    npm run build
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
Write-Host '打开 http://127.0.0.1:3000，按 Ctrl+C 停止。请先停用 DSH 工作站插件，避免同时管理任务。'
npm start
exit $LASTEXITCODE
