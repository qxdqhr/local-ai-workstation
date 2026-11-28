@echo off
cd /d "%~dp0"
title RVC
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_rvc.ps1" %*
if errorlevel 1 pause
