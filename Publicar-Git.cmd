@echo off
cd /d "%~dp0"
if not exist .run mkdir .run
set "APP_GIT=%ProgramFiles%\Git\cmd\git.exe"
if not exist "%APP_GIT%" set "APP_GIT=git"
"%APP_GIT%" push -u origin main > .run/git-push.log 2>&1
if errorlevel 1 goto falha
echo Publicacao concluida. Confira o repositorio no GitHub.
exit /b 0
:falha
type .run/git-push.log
echo Se solicitado, conclua sua autenticacao no GitHub.
pause
exit /b 1
