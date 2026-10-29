# 重启 DSH（DeepSeek Harness 桌面版）
#
# 关键点：从 DSH 里面调这个脚本时，脚本本身是 DSH 的子进程，
# DSH 一关，脚本也被一起杀掉 —— 这就是「关了没起来」的原因。
# 所以真正干活的那一层要用 launch-restart.ps1 通过 WMI 起（脱离进程树）。
#
# 手动跑：powershell -ExecutionPolicy Bypass -File D:\Local_AI\scripts\restart-dsh.ps1
# 日志：D:\Local_AI\scripts\restart-dsh.log

param([int]$DelaySeconds = 8)

$log = Join-Path $PSScriptRoot 'restart-dsh.log'
function Log($m) {
    "$(Get-Date -Format 'HH:mm:ss')  $m" | Out-File -FilePath $log -Append -Encoding utf8
}

Log "=== 开始重启（延迟 $DelaySeconds 秒）==="
Start-Sleep -Seconds $DelaySeconds

$exe = Join-Path (Split-Path -Parent $PSScriptRoot) 'agent\DSH-Desktop\DeepSeek Harness.exe'
$name = 'DeepSeek Harness'

$procs = Get-Process -Name $name -ErrorAction SilentlyContinue
Log ("当前进程数：" + @($procs).Count)
if ($procs) {
    $procs | ForEach-Object { try { $_.CloseMainWindow() | Out-Null } catch {} }
    for ($i = 0; $i -lt 10; $i++) {
        Start-Sleep -Seconds 1
        if (-not (Get-Process -Name $name -ErrorAction SilentlyContinue)) { break }
    }
    $still = Get-Process -Name $name -ErrorAction SilentlyContinue
    if ($still) {
        Log ("还有 " + @($still).Count + " 个没退，强制结束")
        $still | Stop-Process -Force
        Start-Sleep -Seconds 3
    }
}
Log "已关闭，开始启动"

$ok = $false
for ($try = 1; $try -le 3; $try++) {
    Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe)
    Start-Sleep -Seconds 8
    $now = Get-Process -Name $name -ErrorAction SilentlyContinue
    if ($now) {
        Log ("第 $try 次启动成功，进程数 " + @($now).Count)
        $ok = $true
        break
    }
    Log "第 $try 次没起来，重试"
}

if (-not $ok) { Log "!!! 三次都没起来，需要手动开 !!!" }

# 等界面稳定，顺手清掉旧版遗留的空 work 目录
Start-Sleep -Seconds 10
$legacy = Join-Path (Split-Path -Parent $PSScriptRoot) 'work'
if (Test-Path $legacy) {
    $left = Get-ChildItem $legacy -Recurse -File -ErrorAction SilentlyContinue
    if (-not $left) {
        Remove-Item $legacy -Recurse -Force -ErrorAction SilentlyContinue
        Log "清掉废弃的 work 目录"
    }
}

Log "=== 结束 ==="
