@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
set "NODE_OPTIONS="
set "NODE_PATH="
set "NODE_COMPILE_CACHE="
set "NODE_EXTRA_CA_CERTS="
set "TUBAN_NODE=%CD%\test-local\node.exe"
if not exist "%TUBAN_NODE%" (
  echo Can Node.js 22.13+ portable tai test-local\node.exe. Xem test-local\README.md.
  pause
  exit /b 1
)
set "TEMP=%CD%\test-local\runtime"
set "TMP=%TEMP%"
if not exist "%TEMP%" mkdir "%TEMP%"
"%TUBAN_NODE%" --preserve-symlinks-main --preserve-symlinks --permission "--allow-fs-read=%CD%" "--allow-fs-write=%TEMP%" "%CD%\test-local\run-local.mjs" "%~1" "%~2"
if errorlevel 1 (
  pause
  exit /b 1
)
