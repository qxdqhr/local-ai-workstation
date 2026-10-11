@echo off
cd /d "%~dp0"
title ComfyUI Anima
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_comfyui_anima.ps1" %*
if errorlevel 1 pause
