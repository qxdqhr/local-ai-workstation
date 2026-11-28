@echo off
cd /d "%~dp0"
title ComfyUI TripoSG
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_comfyui_triposg.ps1" %*
if errorlevel 1 pause
