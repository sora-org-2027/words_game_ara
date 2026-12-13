@echo off
rem Starts the game with sound allowed. No installation needed.
cd /d "%~dp0"

if not exist "%~dp0index.html" (
  echo The game files are missing. Extract the whole zip first, then run this file.
  pause
  exit /b 1
)
if not exist "%~dp0serve.exe" (
  echo The server file is missing. Extract the whole zip again.
  pause
  exit /b 1
)

del "%~dp0url.txt" >nul 2>&1
start "Game server" /min "%~dp0serve.exe" -url-file "%~dp0url.txt"
set tries=0
:wait
if exist "%~dp0url.txt" goto ready
set /a tries+=1
if %tries% geq 10 goto failed
timeout /t 1 /nobreak >nul
goto wait

:failed
echo The game server did not start. Close any old Game server window and try again.
pause
exit /b 1

:ready
set /p URL=<"%~dp0url.txt"
set "PROFILE=%~dp0browser-profile"
timeout /t 1 /nobreak >nul

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%"
  exit /b
)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%"
  exit /b
)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%"
  exit /b
)
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%"
  exit /b
)

start "" "%URL%"
