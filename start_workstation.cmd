@echo off
cd /d "%~dp0"
title Local_AI 工作站
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_workstation.ps1" %*
if errorlevel 1 pause
