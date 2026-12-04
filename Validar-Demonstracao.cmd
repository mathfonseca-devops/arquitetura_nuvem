@echo off
cd /d "%~dp0"
if not exist .run mkdir .run
set "APP_NODE=%ProgramFiles%\nodejs\node.exe"
if not exist "%APP_NODE%" set "APP_NODE=node"
echo Importando os PDFs locais...
"%APP_NODE%" scripts/manage.mjs upload > .run/validation.log 2>&1
"%APP_NODE%" scripts/manage.mjs seed >> .run/validation.log 2>&1
if errorlevel 1 goto falha
"%APP_NODE%" scripts/manage.mjs test >> .run/validation.log 2>&1
if errorlevel 1 goto falha
"%APP_NODE%" scripts/manage.mjs load >> .run/validation.log 2>&1
if errorlevel 1 goto falha
"%APP_NODE%" scripts/manage.mjs resilience >> .run/validation.log 2>&1
if errorlevel 1 goto falha
"%APP_NODE%" scripts/manage.mjs evidence >> .run/validation.log 2>&1
if errorlevel 1 goto falha
echo Concluido: testes, carga, resiliencia e evidencias.
exit /b 0
:falha
type .run/validation.log
pause
exit /b 1
