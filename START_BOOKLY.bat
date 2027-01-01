@echo off
setlocal
cd /d "%~dp0"
title Bookly - Local Server
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.13 or newer is required. Install Node.js LTS and try again.
  pause
  exit /b 1
)
node -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
  echo Your Node.js version is too old or SQLite is unavailable.
  echo Install Node.js 22.13 or newer, then double click this file again.
  pause
  exit /b 1
)
set "BOOKLY_HOST=127.0.0.1"
set "PORT=4173"
echo.
echo Bookly is starting. Keep this window open.
echo Browser address: http://127.0.0.1:4173
echo.
set "BOOKLY_OPEN=1"
node backend\server.mjs
echo.
echo Bookly stopped. If the port is busy close the other server.
pause
