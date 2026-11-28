@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0workstation\packages\desktop\start.ps1"
if errorlevel 1 (
  echo Desktop build or launch failed. Check the output above.
  pause
  exit /b 1
)
