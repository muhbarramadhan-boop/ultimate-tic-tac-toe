@echo off
title Ultimate Tic-Tac-Toe
cd /d "%~dp0"

cls
echo ====================================
echo    Ultimate Tic-Tac-Toe Launcher
echo ====================================
echo.

:: Check if node server is already running
tasklist /fi "windowtitle eq Game Server*" 2>nul | findstr "cmd.exe" >nul
if %ERRORLEVEL%==0 (
    echo [✓] Game server already running
) else (
    echo [1/2] Starting game server...
    start "Game Server - Ultimate TTT" cmd /c "node server.js & pause"
    timeout /t 2 /nobreak >nul
)

:: Check if tunnel is already running
tasklist /fi "windowtitle eq Tunnel*" 2>nul | findstr "cmd.exe" >nul
if %ERRORLEVEL%==0 (
    echo [✓] Tunnel already running
) else (
    echo [2/2] Starting public tunnel (for sharing with friends)...
    start "Tunnel - Ultimate TTT" cmd /c "ssh -o StrictHostKeyChecking=accept-new -R 80:localhost:3000 nokey@localhost.run & pause"
    timeout /t 5 /nobreak >nul
)

cls
echo ====================================
echo    BOTH SERVICES ARE RUNNING!
echo ====================================
echo.
echo  [1] Game Server:  http://localhost:3000
echo.
echo  [2] Public Tunnel: Look at the "Tunnel" window!
echo      Find the line that says:
echo.
echo      https://xxxxxxxxxxxx.lhr.life
echo.
echo      ^(the URL ending in .lhr.life^)
echo.
echo  Share that URL with friends so they can play!
echo.
echo  Close this window when done.
echo.
echo  Press any key to open the game in your browser...
pause >nul

:: Open the game
start http://localhost:3000