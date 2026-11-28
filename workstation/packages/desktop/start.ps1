param([string]$RestartFrom)

$ErrorActionPreference = 'Stop'
$workstation = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
if (-not $env:LOCAL_AI_HOME) { $env:LOCAL_AI_HOME = Split-Path -Parent $workstation }
$root = (Resolve-Path -LiteralPath $env:LOCAL_AI_HOME).Path
$env:LOCAL_AI_HOME = $root
if ($env:LOCAL_AI_CONFIG) { $env:LOCAL_AI_CONFIG = (Resolve-Path -LiteralPath $env:LOCAL_AI_CONFIG).Path }
$dist = Join-Path $PSScriptRoot 'dist'
$primary = Join-Path $dist 'windows-x64'
$alternate = Join-Path $dist 'windows-x64-restart'
$primaryExe = Join-Path $primary 'LocalAIWorkstation.exe'
$port = 3000
if ($env:PORT -and (-not [int]::TryParse($env:PORT, [ref]$port) -or $port -lt 1 -or $port -gt 65535)) {
    throw 'PORT must be between 1 and 65535.'
}

function Test-BackendActive {
    $webLock = Join-Path $root '.workstation-web.lock'
    if (Test-Path -LiteralPath $webLock) {
        $ownerId = 0
        if ([int]::TryParse((Get-Content -LiteralPath $webLock -Raw), [ref]$ownerId) -and
            $ownerId -gt 0 -and (Get-Process -Id $ownerId -ErrorAction SilentlyContinue)) { return $true }
    }
    $socket = [Net.Sockets.TcpClient]::new()
    try {
        $connect = $socket.ConnectAsync('127.0.0.1', $port)
        return $connect.Wait(1000) -and $socket.Connected
    } catch { return $false }
    finally { $socket.Dispose() }
}

function Start-DesktopClient([string]$Executable) {
    $start = [System.Diagnostics.ProcessStartInfo]::new()
    $start.FileName = $Executable
    $start.WorkingDirectory = $workstation
    $start.UseShellExecute = $false
    return [System.Diagnostics.Process]::Start($start)
}

New-Item -ItemType Directory -Force -Path $dist | Out-Null
$guard = [IO.File]::Open((Join-Path $dist 'desktop-build.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
try {
    if (Test-BackendActive) {
        if ($RestartFrom -or -not (Test-Path -LiteralPath $primaryExe)) {
            throw 'The workstation backend is still running. Stop it before building.'
        }
        Start-DesktopClient $primaryExe | Out-Null
        return
    }

    $output = if ($RestartFrom -and [IO.Path]::GetFullPath($RestartFrom) -ieq $primaryExe) { $alternate } else { $primary }
    Push-Location $workstation
    try {
        $npm = (Get-Command npm.cmd -ErrorAction Stop).Source
        if (-not (Test-Path -LiteralPath 'node_modules\next\package.json')) {
            & $npm ci
            if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
        }
        & $npm run build
        if ($LASTEXITCODE -ne 0) { throw 'Workstation build failed.' }
        & (Join-Path $PSScriptRoot 'build.ps1') -OutputDirectory $output
        $client = Start-DesktopClient (Join-Path $output 'LocalAIWorkstation.exe')
        $deadline = [DateTime]::UtcNow.AddSeconds(15)
        while (-not $client.HasExited -and [DateTime]::UtcNow -lt $deadline) {
            if (Test-BackendActive) { break }
            Start-Sleep -Milliseconds 150
        }
    } finally { Pop-Location }
} finally { $guard.Dispose() }
