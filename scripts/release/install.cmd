@echo off
rem edz installer (Windows).
rem
rem Does three things and nothing else:
rem   1. copies edz.exe into %LOCALAPPDATA%\edz\bin
rem   2. adds that directory to your user PATH
rem   3. installs the agent skill stub (edz skills install)
rem
rem It never touches your browser, never logs in anywhere, never deletes anything.
rem ASCII-only on purpose: cmd.exe reads .cmd in the ANSI codepage, so non-ASCII
rem text here would be garbled on a Chinese Windows install.
setlocal
set "SRC=%~dp0"
set "DEST=%LOCALAPPDATA%\edz\bin"

if not exist "%SRC%edz.exe" (
  echo ERROR: edz.exe not found next to this script ^(%SRC%edz.exe^)
  exit /b 1
)

rem --- 1. copy the binary ----------------------------------------------------
if not exist "%DEST%" mkdir "%DEST%"
copy /Y "%SRC%edz.exe" "%DEST%\edz.exe" >nul
if errorlevel 1 (
  echo ERROR: could not write "%DEST%\edz.exe"
  echo        If a bridge is running from that path, stop it first:
  echo          "%DEST%\edz.exe" bridge stop
  exit /b 1
)
echo ok  installed to "%DEST%\edz.exe"

rem --- 2. add to user PATH ---------------------------------------------------
rem Passed through an env var so a username containing spaces cannot break quoting.
set "EDZ_DEST=%DEST%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=$env:EDZ_DEST; $p=[Environment]::GetEnvironmentVariable('Path','User'); if($p -notlike ('*'+$d+'*')){ [Environment]::SetEnvironmentVariable('Path',$p+';'+$d,'User'); Write-Host 'ok  PATH updated (open a NEW terminal to pick it up)' } else { Write-Host 'ok  PATH already contains it' }"
if errorlevel 1 (
  echo WARN: could not update PATH automatically. Add this manually:
  echo       "%DEST%"
)

rem --- 3. install the agent skill stub ---------------------------------------
"%DEST%\edz.exe" skills install
if errorlevel 1 (
  echo WARN: skill stub install failed ^(non-fatal^). Retry later:
  echo       "%DEST%\edz.exe" skills install
)

rem --- next steps ------------------------------------------------------------
echo.
echo Done. Remaining manual steps:
echo.
echo   1. Install the Chrome extension -- PREFERRED: Chrome Web Store.
echo      Search "EDZ" on the Chrome Web Store, or open the link given by your
echo      eleace contact. Store installs auto-update and need no Developer mode.
echo.
echo      FALLBACK (offline / no store access): load it unpacked instead --
echo      unzip the edz-ads-extension-*.zip in this folder, open chrome://extensions,
echo      enable Developer mode, click "Load unpacked", pick the unzipped folder.
echo      NOTE: Chrome does NOT hot-reload unpacked extensions. After any rebuild
echo      you must click the reload icon on chrome://extensions.
echo.
echo   2. Start the local bridge ^(needed for the import popup^):
echo      "%DEST%\edz.exe" bridge serve --daemon
echo.
echo   3. Check everything:
echo      "%DEST%\edz.exe" doctor --json
echo.
echo The bridge and the extension authenticate by Origin only, so a store-installed
echo extension works with this CLI unchanged. They are versioned independently;
echo run "%DEST%\edz.exe" doctor --json if behaviour looks off.
echo.
echo Stop the bridge any time with: "%DEST%\edz.exe" bridge stop
endlocal
