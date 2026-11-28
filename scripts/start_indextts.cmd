@echo off
cd /d "%~dp0"
title IndexTTS
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_indextts.ps1" %*
if errorlevel 1 pause
