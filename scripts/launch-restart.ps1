# 通过 WMI 起一个「不属于 DSH 进程树」的重启进程。
#
# 为什么要绕这一下：DSH（Electron）退出时会带走自己的子进程，
# 直接在 DSH 里 spawn 重启脚本 = 脚本跟着一起死，于是「关了没开」。
# Win32_Process.Create 由 WMI 服务（wmiprvse）创建进程，不受这个牵连。
#
# 注意：Windows PowerShell 5.1 在 WMI 上下文里会「拒绝访问」，实测只有 pwsh 7 能跑。
# 所以这里一律用 pwsh。

$script = Join-Path $PSScriptRoot 'restart-dsh.ps1'
$log = Join-Path $PSScriptRoot 'restart-dsh.log'

$pwsh = (Get-Command pwsh -ErrorAction SilentlyContinue).Source
if (-not $pwsh) { $pwsh = 'pwsh.exe' }

$cmd = "`"$pwsh`" -NoProfile -File `"$script`" -DelaySeconds 8"

try {
    $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd }
    "$(Get-Date -Format 'HH:mm:ss')  已投递重启任务 rc=$($r.ReturnValue) pid=$($r.ProcessId)" |
        Out-File -FilePath $log -Append -Encoding utf8
} catch {
    "$(Get-Date -Format 'HH:mm:ss')  WMI 投递失败：$($_.Exception.Message)" |
        Out-File -FilePath $log -Append -Encoding utf8
    # 兜底：让 explorer 去开（explorer 也不在我们进程树里）
    Start-Process -FilePath 'explorer.exe' -ArgumentList "`"$script`""
}
