@echo off
cd /d "%~dp0"
set "APP_NODE=%ProgramFiles%\nodejs\node.exe"
if not exist "%APP_NODE%" set "APP_NODE=node"
"%APP_NODE%" scripts/manage.mjs up > .startup.log 2>&1
if errorlevel 1 (
 type .startup.log
 echo Consulte tambem .run\last-error.txt.
 pause
 exit /b 1
)
start "" http://localhost:8088
echo Aplicacao iniciada. Consulte ACESSOS-LOCAIS.txt.
