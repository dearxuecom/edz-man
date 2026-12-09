@echo off
REM 扩展打分发 zip（bsdtar，正斜杠路径）。等价 pnpm package:ext。
cd /d "%~dp0.."
node scripts\package-extension.mjs %*
