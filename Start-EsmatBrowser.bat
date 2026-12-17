@echo off
title EsmatBrowser - Launcher
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies for the first time...
  call npm install
)
echo Starting EsmatBrowser...
start "" "http://localhost:3000"
call npm run dev
