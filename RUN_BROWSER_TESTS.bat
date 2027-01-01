@echo off
setlocal
cd /d "%~dp0tests\browser"
title Bookly - Playwright Browser Tests
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.13 or newer is required.
  pause
  exit /b 1
)
if not exist "node_modules\@playwright\test\package.json" (
  echo Installing the official Playwright test package. Internet is needed on the first run only.
  call npm install
  if errorlevel 1 (
    echo Playwright installation failed. Check network access.
    pause
    exit /b 1
  )
)
echo Running browser tests using installed Microsoft Edge by default.
echo The test server uses a temporary database and port 4177.
call npm test
set "TEST_EXIT=%ERRORLEVEL%"
echo.
echo Test exit code: %TEST_EXIT%
echo Report: tests\browser\playwright-report\index.html
if exist playwright-report\index.html start "" "%CD%\playwright-report\index.html"
pause
exit /b %TEST_EXIT%
