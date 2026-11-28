param([string]$DesktopExe)
$ErrorActionPreference = 'Stop'
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class DesktopWindow {
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr window, uint message, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] public static extern IntPtr GetMenu(IntPtr window);
    [DllImport("user32.dll")] public static extern IntPtr GetSubMenu(IntPtr menu, int position);
    [DllImport("user32.dll")] public static extern uint GetMenuItemID(IntPtr menu, int position);
    [DllImport("user32.dll")] public static extern IntPtr GetLastActivePopup(IntPtr window);
    [DllImport("user32.dll")] public static extern IntPtr GetDlgItem(IntPtr dialog, int id);
}
'@

function Get-FreePort {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start()
    try { $listener.LocalEndpoint.Port } finally { $listener.Stop() }
}

function Wait-Result([scriptblock]$Read, [string]$Failure, [int]$Seconds = 20) {
    $deadline = [DateTime]::UtcNow.AddSeconds($Seconds)
    do {
        $result = & $Read
        if ($result) { return $result }
        Start-Sleep -Milliseconds 150
    } while ([DateTime]::UtcNow -lt $deadline)
    throw $Failure
}

function Start-Fixture([string]$Executable, [string]$Arguments, [switch]$Backend) {
    $info = [Diagnostics.ProcessStartInfo]::new($Executable, $Arguments)
    $info.UseShellExecute = $false
    $info.WorkingDirectory = $workstation
    $info.EnvironmentVariables['LOCAL_AI_HOME'] = $testRoot
    $info.EnvironmentVariables['LOCAL_AI_CONFIG'] = Join-Path $testRoot 'config.json'
    $info.EnvironmentVariables['PORT'] = [string]$port
    if ($Backend) {
        $info.RedirectStandardInput = $true
        $info.CreateNoWindow = $true
    } else {
        $info.EnvironmentVariables['WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS'] = "--remote-debugging-port=$debugPort"
    }
    [Diagnostics.Process]::Start($info)
}

function Get-Instance {
    try { Invoke-RestMethod -Uri "$origin/api/workstation-instance" -TimeoutSec 2 } catch { $null }
}

function Invoke-DesktopExit([IntPtr]$Window) {
    $submenu = [DesktopWindow]::GetSubMenu([DesktopWindow]::GetMenu($Window), 0)
    $exitId = [DesktopWindow]::GetMenuItemID($submenu, 4)
    if ($exitId -eq [uint32]::MaxValue) { throw 'Desktop exit command is missing.' }
    if (-not [DesktopWindow]::PostMessage($Window, 0x0111, [IntPtr]$exitId, [IntPtr]::Zero)) {
        throw 'Could not invoke desktop exit.'
    }
}

function Confirm-DesktopExit([IntPtr]$Window) {
    Invoke-DesktopExit $Window
    $yes = Wait-Result {
        $dialog = [DesktopWindow]::GetLastActivePopup($Window)
        if ($dialog -ne $Window) { [DesktopWindow]::GetDlgItem($dialog, 6) }
    } 'Owned shutdown confirmation did not open.'
    [DesktopWindow]::PostMessage($yes, 0x00F5, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
}

$workstation = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$exe = if ($DesktopExe) { (Resolve-Path -LiteralPath $DesktopExe).Path } else {
    Join-Path $workstation 'packages/desktop/dist/windows-x64/LocalAIWorkstation.exe'
}
$server = Join-Path $workstation 'packages/web/server.mjs'
$temp = [IO.Path]::GetFullPath((Join-Path $workstation 'tests/review-evidence'))
$testRoot = Join-Path $temp ('ws-desktop-test-' + [Guid]::NewGuid().ToString('N'))
$packages = Join-Path $testRoot 'workstation/packages'
$fixtureWeb = Join-Path $packages 'web'
$port = Get-FreePort
$origin = "http://127.0.0.1:$port"
$debugPort = Get-FreePort
$owned = $null
$ownedPid = 0
$external = $null
$attached = $null
try {
    $webSource = Join-Path $workstation 'packages/web'
    $fixtureNext = Join-Path $fixtureWeb '.next'
    New-Item -ItemType Directory -Path $fixtureNext -Force | Out-Null
    $webFiles = 'server.mjs', 'build.mjs', 'package.json', 'next.config.mjs', '.runtime' |
        ForEach-Object { Join-Path $webSource $_ }
    Copy-Item -LiteralPath $webFiles -Destination $fixtureWeb -Recurse
    $fixtureRuntime = Join-Path $fixtureWeb '.runtime'
    Move-Item -LiteralPath (Join-Path $fixtureRuntime 'index.js') -Destination (Join-Path $fixtureRuntime 'backend.js')
    @'
import { existsSync } from 'node:fs';
import { join } from 'node:path';
export * from './backend.js';
import { currentGpuLease as actualLease } from './backend.js';
export function currentGpuLease() {
  return actualLease() ?? (existsSync(join(process.env.LOCAL_AI_HOME, 'gpu-lease-fixture')) ? { owner: 'fixture' } : null);
}
'@ | Set-Content -LiteralPath (Join-Path $fixtureRuntime 'index.js') -Encoding utf8
    $buildFiles = Get-ChildItem -LiteralPath (Join-Path $webSource '.next') -Force |
        Where-Object Name -notin 'cache','types','diagnostics'
    Copy-Item -LiteralPath $buildFiles.FullName -Destination $fixtureNext -Recurse
    $fixtureScripts = Join-Path $testRoot 'scripts'
    New-Item -ItemType Directory -Path $fixtureScripts -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $workstation '../scripts/comic') -Destination $fixtureScripts -Recurse
    $owned = Start-Fixture $exe ''
    $instance = Wait-Result {
        if ($owned.HasExited) { throw "Desktop exited with code $($owned.ExitCode)." }
        Get-Instance
    } 'Desktop did not start its backend.'
    $ownedPid = $instance.pid
    $window = Wait-Result {
        $owned.Refresh()
        if ($owned.MainWindowTitle -like '*桌面托管*') { $owned.MainWindowHandle }
    } 'Desktop ownership title is missing.'
    $menu = [DesktopWindow]::GetSubMenu([DesktopWindow]::GetMenu($window), 0)
    if ([DesktopWindow]::GetMenuItemID($menu, 5) -eq [uint32]::MaxValue) { throw 'Administrator restart command is missing.' }
    if ([DesktopWindow]::GetMenuItemID($menu, 6) -eq [uint32]::MaxValue) { throw 'Stop background workstation command is missing.' }
    Wait-Result {
        try { (Invoke-RestMethod "http://127.0.0.1:$debugPort/json/list" -TimeoutSec 2) | Where-Object url -like "$origin/*" } catch {}
    } 'WebView2 did not navigate to the workstation.' | Out-Null

    Push-Location $workstation
    try {
        @'
import { chromium } from 'playwright';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser = await chromium.connectOverCDP(process.argv[2]);
try {
  const pages = browser.contexts().flatMap(context => context.pages());
  const page = pages.find(page => new URL(page.url()).origin === process.argv[3]);
  assert.ok(page, `Missing workstation page among: ${pages.map(page => page.url()).join(', ')}`);
  const errors = [];
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText('漫画构建', { exact: true }).first().waitFor({ timeout: 10000 });
  fs.mkdirSync('tests/review-evidence/desktop', { recursive: true });
  await page.screenshot({ path: 'tests/review-evidence/desktop/main-window.png' });
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
'@ | node --input-type=module - "http://127.0.0.1:$debugPort" $origin
        if ($LASTEXITCODE -ne 0) { throw 'WebView2 browser verification failed.' }
    } finally { Pop-Location }

    [DesktopWindow]::PostMessage($window, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
    Wait-Result { -not [DesktopWindow]::IsWindowVisible($window) } 'Closing the window did not hide it.' | Out-Null
    Wait-Result {
        if ($owned.HasExited) { throw "Closing the window exited the desktop client ($($owned.ExitCode))." }
        (Get-Instance).pid -eq $ownedPid
    } "Closing the window stopped the backend ($ownedPid)." 5 | Out-Null
    $second = Start-Fixture $exe ''
    if (-not $second.WaitForExit(5000) -or $second.ExitCode -ne 0) { throw 'Duplicate client did not exit.' }
    Wait-Result { [DesktopWindow]::IsWindowVisible($window) } 'Second launch did not restore the window.' | Out-Null
    if ((Get-Instance).pid -ne $ownedPid) { throw 'Second launch replaced the backend.' }
    $leaseFixture = Join-Path $testRoot 'gpu-lease-fixture'
    New-Item -ItemType File -Path $leaseFixture | Out-Null
    Confirm-DesktopExit $window
    $busyMessage = Wait-Result {
        $dialog = [DesktopWindow]::GetLastActivePopup($window)
        if ($dialog -ne $window) { [DesktopWindow]::GetDlgItem($dialog, 1) }
    } 'Desktop did not report that a GPU operation blocked shutdown.'
    if ((Get-Instance).pid -ne $ownedPid) { throw 'Busy backend did not survive the stop request.' }
    [DesktopWindow]::PostMessage($busyMessage, 0x00F5, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
    Wait-Result { -not [DesktopWindow]::IsWindowVisible($busyMessage) } 'Busy message did not close.' | Out-Null
    Remove-Item -LiteralPath $leaseFixture
    Confirm-DesktopExit $window
    if (-not $owned.WaitForExit(20000) -or $owned.ExitCode -ne 0) { throw 'Owned client did not exit.' }
    if ((Get-Instance) -or (Test-Path (Join-Path $testRoot '.workstation-web.lock'))) { throw 'Owned backend did not shut down.' }
    Write-Host 'PASS: native WebView2 window, tray hide, single instance, GPU-busy protection, owned shutdown.'

    $external = Start-Fixture (Get-Command node.exe).Source ('"' + $server + '" --no-reconcile --desktop-stdio') -Backend
    Wait-Result { (Get-Instance).pid -eq $external.Id } 'External fixture did not start.' | Out-Null
    $attached = Start-Fixture $exe ''
    $otherWindow = Wait-Result {
        $attached.Refresh()
        if ($attached.MainWindowTitle -like '*已连接现有实例*') { $attached.MainWindowHandle }
    } 'Desktop did not recognize the external instance.'
    Invoke-DesktopExit $otherWindow
    if (-not $attached.WaitForExit(12000) -or $attached.ExitCode -ne 0) { throw 'Attached client did not exit.' }
    if ((Get-Instance).pid -ne $external.Id) { throw 'Attached client stopped the external backend.' }
    Write-Host 'PASS: attached desktop exits and preserves the existing backend.'
} finally {
    foreach ($fixture in @($attached, $owned)) {
        if ($fixture -and -not $fixture.HasExited) { $fixture.Kill(); $fixture.WaitForExit(5000) | Out-Null }
    }
    if ($external -and -not $external.HasExited) {
        $external.StandardInput.WriteLine('shutdown')
        $external.StandardInput.Flush()
        if (-not $external.WaitForExit(10000)) { $external.Kill() }
    }
    $resolved = [IO.Path]::GetFullPath($testRoot)
    if ([IO.Path]::GetDirectoryName($resolved) -eq $temp.TrimEnd('\') -and
        [IO.Path]::GetFileName($resolved) -match '^ws-desktop-test-[a-f0-9]{32}$' -and
        (Test-Path -LiteralPath $resolved)) {
        [IO.Directory]::Delete($resolved, $true)
    }
}
