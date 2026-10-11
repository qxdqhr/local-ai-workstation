@echo off
cd /d "%~dp0"
title DeepSeek Harness
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_dsh.ps1" %*
if errorlevel 1 pause
