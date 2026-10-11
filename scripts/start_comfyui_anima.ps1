param([int]$Port = 8188)
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_comfyui.ps1")
Start-LocalComfyUIWorkflow -WorkflowFileName "基本图片生成.json" -Port $Port
