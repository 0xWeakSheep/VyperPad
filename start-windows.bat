@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "PATH=%PATH%;%USERPROFILE%\.foundry\bin"
set "VERSION=v24.24.0"
set "FOLDER=node-%VERSION%-win-x64"
set "SHA=97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc"
set "ARCHIVE=.runtime\%FOLDER%.zip"
call :check_node
if not errorlevel 1 goto launch
set "PATH=%CD%\.runtime\%FOLDER%;%PATH%"
call :check_node
if not errorlevel 1 goto launch

echo Downloading portable Node.js for Windows x64 into this project...
if not exist ".runtime" mkdir ".runtime"
if not exist ".runtime" goto failed
curl.exe --fail --location --retry 3 --connect-timeout 15 --output "%ARCHIVE%" "https://nodejs.org/dist/%VERSION%/%FOLDER%.zip"
if errorlevel 1 goto failed
certutil.exe -hashfile "%ARCHIVE%" SHA256 | findstr.exe /I /X /C:"%SHA%" >nul
if errorlevel 1 goto checksum_failed
tar.exe -xf "%ARCHIVE%" -C ".runtime"
if errorlevel 1 goto failed
del /Q "%ARCHIVE%"
call :check_node
if errorlevel 1 goto failed

:launch
node.exe scripts\launch.mjs
if errorlevel 1 goto failed
popd
exit /b 0

:check_node
where.exe npm.cmd >nul 2>&1
if errorlevel 1 exit /b 1
node.exe -e "process.exit(process.arch==='x64' && Number(process.versions.node.split('.')[0])>=22 ? 0 : 1)" >nul 2>&1
exit /b %errorlevel%

:checksum_failed
echo SHA-256 verification failed. The archive was not extracted.
:failed
echo Startup failed. Extract the project to a writable folder and check your network.
echo You can also install Node.js 22 or later ^(x64^) from https://nodejs.org/ and retry.
popd
pause
exit /b 1
