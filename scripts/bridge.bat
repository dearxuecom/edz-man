@echo off
rem edz bridge daemon launcher - zero pairing, no lingering window.
rem Double-click: starts background daemon (survives this window closing),
rem shows status, then exits. Extension auto-discovers and connects.
setlocal
set "EDZ=%~dp0..\target\release\edz.exe"
if not exist "%EDZ%" set "EDZ=%~dp0..\target\debug\edz.exe"
if not exist "%EDZ%" (
  echo edz.exe not found. Build first: cargo build -p edz-cli --release
  pause
  exit /b 1
)
"%EDZ%" bridge serve --daemon
"%EDZ%" bridge status
echo.
echo Bridge runs in background (no window to keep open).
echo To stop: "%EDZ%" bridge stop
timeout /t 5 >nul
