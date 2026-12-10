@echo off
rem edz bridge serve - zero pairing. Extension auto-discovers and connects.
rem Double-click to start; keep this window open (bridge lives in this process).
setlocal
set "EDZ=%~dp0..\target\release\edz.exe"
if not exist "%EDZ%" set "EDZ=%~dp0..\target\debug\edz.exe"
if not exist "%EDZ%" (
  echo edz.exe not found. Build first: cargo build -p edz-cli --release
  pause
  exit /b 1
)
echo Starting edz bridge (extension connects automatically, no pairing code)...
"%EDZ%" bridge serve
pause