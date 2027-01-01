@echo off
setlocal
cd /d "%~dp0"
title Bookly - Chrome
set "BOOKLY_CHROME=1"
call START_BOOKLY.bat
