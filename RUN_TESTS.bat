@echo off
cd /d "%~dp0"
node --test tests\api.test.mjs tests\ui-render.test.mjs tests\ui-integration.test.mjs tests\security.test.mjs tests\regression.test.mjs tests\uat.test.mjs tests\reading-space.test.mjs tests\comfort.test.mjs
set "TEST_EXIT=%ERRORLEVEL%"
echo Test exit code: %TEST_EXIT%
pause
exit /b %TEST_EXIT%
