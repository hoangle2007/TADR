@echo off
setlocal
chcp 65001 >nul
title On Thi Tieng Anh Dau Ra — Node.js Server

cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Khong tim thay Node.js! Vui long cai dat Node.js.
    pause
    exit /b 1
)

if not exist "web\node_modules" (
    echo [INFO] Dang cai dependencies trong web\...
    call npm --prefix web install
    if errorlevel 1 (
        echo [ERROR] npm install that bai!
        pause
        exit /b 1
    )
)

if not exist "web\dist\index.html" (
    echo [INFO] Dang build ung dung bang Node.js / Vite...
    call npm run build
    if errorlevel 1 (
        echo [ERROR] Build that bai!
        pause
        exit /b 1
    )
)

node server.mjs --port 3000 --open
if errorlevel 1 pause
endlocal
