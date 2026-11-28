param(
    [Parameter(Mandatory = $true)][string]$Name,
    [Parameter(Mandatory = $true)][string]$Dataset,
    [Parameter(Mandatory = $true)][string]$LocalRoot
)

$ErrorActionPreference = "Stop"
if ($Name -match '[\\/:*?"<>|]') { throw "bad character name" }

$py = "D:\anaconda3\envs\rvc\python.exe"
$root = Join-Path $LocalRoot "tools\RVC"
$exp = $Name
$env:PYTHONUNBUFFERED = "1"
$env:HF_ENDPOINT = "https://hf-mirror.com"
$env:is_half = "True"
$env:PYTHONPATH = $root
$env:PYTHONUTF8 = "1"
Set-Location $root

Remove-Item "logs\$exp" -Recurse -Force -EA SilentlyContinue
New-Item -ItemType Directory -Force -Path "logs\$exp" | Out-Null
Get-ChildItem "assets\weights" -Filter "${exp}_e*.pth" -EA SilentlyContinue | Remove-Item -Force -EA SilentlyContinue

Write-Host "=== 1) preprocess ==="
& $py -m train.preprocess $Dataset 40000 1 "logs\$exp" True 3.0
if ($LASTEXITCODE -ne 0) { throw "preprocess failed $LASTEXITCODE" }
$gt = @(Get-ChildItem "logs\$exp\0_gt_wavs" -EA SilentlyContinue)
Write-Host "preprocess done gt=$($gt.Count)"
if ($gt.Count -lt 1) { throw "too few clips: $($gt.Count)" }

Write-Host "=== 2) extract f0 ==="
& $py -m train.dataset.extract_f0 cuda 1 0 0 "logs\$exp" true
if ($LASTEXITCODE -ne 0) { throw "extract_f0 failed" }

Write-Host "=== 3) extract hubert ==="
& $py -m train.dataset.extract_hubert_feature cuda:0 1 0 0 "logs\$exp" v2 true
if ($LASTEXITCODE -ne 0) { throw "extract_hubert failed" }

Write-Host "=== 4) filelist ==="
& $py -c @"
import os, json, random, sys
now_dir = r'$root'
exp = r'$exp'
exp_dir = os.path.join(now_dir, 'logs', exp)
sr2, spk_id5 = '40k', 0
gt = os.path.join(exp_dir, '0_gt_wavs')
fea = os.path.join(exp_dir, '3_feature768')
f0 = os.path.join(exp_dir, '2a_f0')
f0n = os.path.join(exp_dir, '2b-f0nsf')
def names(folder, suffix):
    return set(n[:-len(suffix)] for n in os.listdir(folder) if n.endswith(suffix))
common = names(gt, '.wav') & names(fea, '.npy') & names(f0, '.wav.npy') & names(f0n, '.wav.npy')
print('valid_clips', len(common), flush=True)
if len(common) < 1:
    sys.exit(2)
def esc(p): return p.replace('\\','\\\\')
opt=[]
for name in sorted(common):
    opt.append('%s/%s.wav|%s/%s.npy|%s/%s.wav.npy|%s/%s.wav.npy|%s'%(esc(gt),name,esc(fea),name,esc(f0),name,esc(f0n),name,spk_id5))
for _ in range(2):
    opt.append('%s/logs/mute/0_gt_wavs/mute%s.wav|%s/logs/mute/3_feature768/mute.npy|%s/logs/mute/2a_f0/mute.wav.npy|%s/logs/mute/2b-f0nsf/mute.wav.npy|%s'%(esc(now_dir),sr2,esc(now_dir),esc(now_dir),esc(now_dir),spk_id5))
random.shuffle(opt)
open(os.path.join(exp_dir,'filelist.txt'),'w',encoding='utf8').write('\n'.join(opt))
cfg=json.load(open(os.path.join(now_dir,'configs','v1','40k.json'),encoding='utf8'))
cfg.pop('speaker_info', None)
json.dump(cfg, open(os.path.join(exp_dir,'config.json'),'w',encoding='utf8'), indent=2)
print('filelist_lines', len(opt), flush=True)
"@
if ($LASTEXITCODE -ne 0) { throw "filelist failed" }

Write-Host "=== 5) train (200 epoch, bs4) ==="
& $py -m train.train -e $exp -sr 40k -f0 1 -bs 4 -g 0 -te 200 -se 25 -pg "assets\pretrained_v2\f0G40k.pth" -pd "assets\pretrained_v2\f0D40k.pth" -l 1 -c 0 -sw 1 -v v2
if ($LASTEXITCODE -ne 0) { throw "train failed $LASTEXITCODE" }

Write-Host "=== 6) index ==="
& $py -m train.train_index $exp v2 "assets\indices" 4 single
if ($LASTEXITCODE -ne 0) { throw "index failed" }

$weightsDir = Join-Path $LocalRoot "models\rvc\weights"
$idxDir = Join-Path $LocalRoot "models\rvc\indexes"
New-Item -ItemType Directory -Force -Path $weightsDir, $idxDir | Out-Null

$pth = @(Get-ChildItem "$root\assets\weights" -Filter "${exp}_e*.pth" -EA SilentlyContinue | Sort-Object {
    if ($_.Name -match '_e(\d+)_') { [int]$Matches[1] } else { 0 }
} -Descending)
if ($pth.Count -eq 0) { throw "no epoch pth found" }
Copy-Item $pth[0].FullName (Join-Path $weightsDir "$exp.pth") -Force
Write-Host "PTH $($pth[0].Name) -> $exp.pth"

$idx = @(Get-ChildItem "$root\assets\indices","$root\logs\$exp" -Filter "*${exp}*.index" -Recurse -EA SilentlyContinue | Sort-Object LastWriteTime -Descending)
if ($idx.Count -eq 0) {
    $idx = @(Get-ChildItem "$root\logs\$exp","$root\assets\indices" -Filter "added_*.index" -Recurse -EA SilentlyContinue | Sort-Object LastWriteTime -Descending)
}
if ($idx.Count -gt 0) {
    Copy-Item $idx[0].FullName (Join-Path $idxDir "$exp.index") -Force
    Write-Host "INDEX $($idx[0].Name)"
} else {
    Write-Host "WARN no index"
}

Write-Host "ALL_DONE"
