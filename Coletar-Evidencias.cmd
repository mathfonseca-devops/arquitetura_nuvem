@echo off
cd /d "%~dp0"
if not exist .run mkdir .run
set "APP_NODE=%ProgramFiles%\nodejs\node.exe"
if not exist "%APP_NODE%" set "APP_NODE=node"
"%APP_NODE%" scripts/manage.mjs up > .run/evidence-run.log 2>&1
if errorlevel 1 goto falha
"%APP_NODE%" scripts/manage.mjs diagnose >> .run/evidence-run.log 2>&1
"%APP_NODE%" scripts/manage.mjs resilience >> .run/evidence-run.log 2>&1
if errorlevel 1 goto falha
"%APP_NODE%" scripts/manage.mjs load >> .run/evidence-run.log 2>&1
"%APP_NODE%" scripts/manage.mjs evidence >> .run/evidence-run.log 2>&1
if errorlevel 1 goto falha
echo Concluido. Confira evidences.
exit /b 0
:falha
type .run/evidence-run.log
pause
exit /b 1
