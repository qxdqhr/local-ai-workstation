@echo off
cd /d "%~dp0"
title UVR5
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_uvr5.ps1" %*
if errorlevel 1 pause
