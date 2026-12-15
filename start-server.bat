@echo off
setlocal
title Launchpad Room Monitor Server (Port 3800)

REM Always run from the project root directory
cd /d "%~dp0"

set "PORT=3800"
set "SERVER_IP=192.168.200.15"

echo ============================================================
echo   Launchpad Coworking Room Monitor - Production Server
echo   Company URL : http://%SERVER_IP%:%PORT%
echo   Local URL   : http://localhost:%PORT%
echo ============================================================
echo.

REM Verify Node.js and npm are available
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

REM Install dependencies if node_modules is missing
if not exist "node_modules" (
    echo [1/3] Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

REM Build latest production bundle
echo [2/3] Building production bundle...
call npm run build
if errorlevel 1 (
    echo [ERROR] Production build failed.
    pause
    exit /b 1
)

REM Start production server with Calendar API middleware on port 3800
echo.
echo [3/3] Starting server on 0.0.0.0:%PORT% ...
echo       Accessible across LAN at: http://%SERVER_IP%:%PORT%
echo       Press Ctrl+C to stop the server.
echo.

call npx vite preview --host 0.0.0.0 --port %PORT% --strictPort

echo.
echo Server stopped.
pause
endlocal
