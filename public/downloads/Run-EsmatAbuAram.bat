@echo off
chcp 65001 >nul
title Esmat Abu Aram Website - Run Locally
color 0B
echo ============================================================
echo   Esmat Abu Aram Website - Run Locally (Visual Studio Code)
echo   v2026.1.4
echo ============================================================
echo.
echo Checking Node.js...
node -v >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found!
  echo Please install Node.js 20+ from https://nodejs.org then run again.
  pause
  exit /b 1
)
node -v
echo.
if not exist "node_modules" (
  echo [1/2] Installing dependencies - first time only, please wait...
  call npm install
) else (
  echo [1/2] Dependencies already installed - skipping npm install
)
echo.
echo [2/2] Starting website at http://localhost:3000
echo Press Ctrl + C to stop the server.
echo.
call npm run dev
pause
