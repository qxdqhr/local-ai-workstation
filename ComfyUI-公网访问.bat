@echo off
chcp 65001 >nul
title ComfyUI + frpc (HTTPS)
cd /d D:\ComfyUI-master\ComfyUI-master

REM 必须用已安装 torch 的 Scoop Python；系统 PATH 里的 WindowsApps\python 会秒退
set "COMFY_PY=C:\Users\95166\scoop\apps\python\current\python.exe"
if not exist "%COMFY_PY%" (
  echo [错误] 找不到 Scoop Python: %COMFY_PY%
  pause
  exit /b 1
)

echo 正在启动 frpc 反向代理 (https://qhr062.top:8188)...
start "frpc" /min cmd /c "cd /d C:\Users\95166\frp && frpc.exe -c frpc.toml"

timeout /t 2 /nobreak >nul

echo 使用 Python: %COMFY_PY%
"%COMFY_PY%" -c "import torch; print('torch', torch.__version__)"
if errorlevel 1 (
  echo [错误] 该 Python 无法 import torch
  pause
  exit /b 1
)

echo 正在启动 ComfyUI (http://127.0.0.1:8188) ...
"%COMFY_PY%" main.py --listen 127.0.0.1 --port 8188
echo.
echo ComfyUI 已退出，退出码 %ERRORLEVEL%
pause
