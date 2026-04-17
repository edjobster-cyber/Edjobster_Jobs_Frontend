@echo off
:: ======================================
:: Build Frontend and Run Backend (with logs + show path + clean build)
:: ======================================

:: Create logs folder if not exists
if not exist "%~dp0logs" mkdir "%~dp0logs"

:: Step 1: Go to frontend folder
cd /d "%~dp0Edjobster_Jobs_Frontend"
echo.
echo === Current Directory: %cd% ===
echo Installing frontend dependencies... (see logs\frontend_install.log)
npm install > "%~dp0logs\frontend_install.log" 2>&1

:: Clean old build folder if exists
if exist build (
    echo Removing old frontend build folder...
    rmdir /s /q build
)

echo.
echo Building frontend... (see logs\frontend_build.log)
npm run build > "%~dp0logs\frontend_build.log" 2>&1

:: Step 2: Copy build folder to backend
echo.
echo === Copying new build to backend ===
echo Current Directory: %cd%
:: Clean old backend build folder if exists
if exist "..\Edjobster_Node_Server\build" (
    echo Removing old backend build folder...
    rmdir /s /q "..\Edjobster_Node_Server\build"
)

xcopy /E /I /Y build "..\Edjobster_Node_Server\build" > "%~dp0logs\copy_build.log" 2>&1

:: Step 3: Go to backend folder
cd /d "%~dp0Edjobster_Node_Server"
echo.
echo === Current Directory: %cd% ===
echo Installing backend dependencies... (see logs\backend_install.log)
npm install > "%~dp0logs\backend_install.log" 2>&1

echo.
echo Starting backend server... (logs\backend_server.log)
node server.js > "%~dp0logs\backend_server.log" 2>&1
