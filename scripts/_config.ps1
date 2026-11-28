# 统一读取 <root>/config.json。启动脚本只消费，不再各自写路径/端口。
$ErrorActionPreference = "Stop"

$script:LocalAiRoot = if ($env:LOCAL_AI_HOME) { [IO.Path]::GetFullPath($env:LOCAL_AI_HOME) } else { Split-Path -Parent $PSScriptRoot }
$script:LocalAiConfigPath = if ($env:LOCAL_AI_CONFIG) {
    [IO.Path]::GetFullPath($env:LOCAL_AI_CONFIG)
} else {
    Join-Path $script:LocalAiRoot "config.json"
}
$script:LocalAiConfig = $null
if (Test-Path -LiteralPath $script:LocalAiConfigPath) {
    try {
        $script:LocalAiConfig = Get-Content -LiteralPath $script:LocalAiConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
    } catch {
        Write-Warning "config.json 读取失败，回退脚本默认值: $($_.Exception.Message)"
    }
}

function Get-LocalAiConfig {
    param(
        [Parameter(Mandatory = $true)][string]$Path,
        [object]$Default = $null
    )
    $node = $script:LocalAiConfig
    foreach ($part in $Path.Split('.')) {
        if ($null -eq $node) { return $Default }
        $prop = $node.PSObject.Properties[$part]
        if ($null -eq $prop) { return $Default }
        $node = $prop.Value
    }
    if ($null -eq $node) { return $Default }
    if ($node -is [string] -and [string]::IsNullOrWhiteSpace($node)) { return $Default }
    return $node
}

function Get-LocalAiRoot {
    $root = [string](Get-LocalAiConfig 'root' $script:LocalAiRoot)
    if (-not [IO.Path]::IsPathRooted($root)) {
        $root = Join-Path $script:LocalAiRoot $root
    }
    return [IO.Path]::GetFullPath($root)
}

function Get-LocalAiPython {
    param([Parameter(Mandatory = $true)][string]$Key, [string]$Default = "")
    $value = [string](Get-LocalAiConfig "python.$Key" $Default)
    if ([string]::IsNullOrWhiteSpace($value)) { return "" }
    return $value
}
