param([int]$Port = 0)
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_config.ps1")
if ($Port -le 0) { $Port = [int](Get-LocalAiConfig "services.comfyui.port" 8188) }
. (Join-Path $PSScriptRoot "_comfyui.ps1")
Start-LocalComfyUIWorkflow -WorkflowFileName "基本图片生成.json" -Port $Port
