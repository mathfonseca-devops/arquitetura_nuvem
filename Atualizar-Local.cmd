@echo off
cd /d "%~dp0"
if not exist .run mkdir .run
set "APP_NODE=%ProgramFiles%\nodejs\node.exe"
if not exist "%APP_NODE%" set "APP_NODE=node"
"%APP_NODE%" scripts/manage.mjs up > .run/refresh.log 2>&1
if errorlevel 1 goto falha
"%APP_NODE%" scripts/manage.mjs diagnose >> .run/refresh.log 2>&1
exit /b 0
:falha
type .run/refresh.log
pause
exit /b 1
