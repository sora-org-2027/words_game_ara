@echo off
rem Starts the game on this machine and opens it in a browser with sound
rem allowed. Double-click this file.
cd /d "%~dp0"

set PORT=4173
set URL=http://localhost:%PORT%

rem Start the local server in a separate window.
start "Sora game server" /min cmd /c "py -3 tools\serve.py 2>nul || python tools\serve.py"
timeout /t 2 /nobreak >nul

rem Chromium browsers can be told to allow sound without a click.
where chrome >nul 2>nul && start "" chrome --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%" && exit /b
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%" && exit /b
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%" && exit /b
where msedge >nul 2>nul && start "" msedge --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%" && exit /b
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --autoplay-policy=no-user-gesture-required --start-fullscreen "%URL%" && exit /b

rem Fall back to the default browser. Sound may wait for a click there.
start "" "%URL%"
