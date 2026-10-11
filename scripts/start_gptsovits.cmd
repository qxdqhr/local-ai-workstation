@echo off
cd /d "%~dp0"
title GPT-SoVITS
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_gptsovits.ps1" %*
if errorlevel 1 pause
