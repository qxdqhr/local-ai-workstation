param([int]$Port = 8189)
$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "_comfyui.ps1")
Start-LocalComfyUIWorkflow -WorkflowFileName "图生建模-TripoSG.json" -Port $Port
