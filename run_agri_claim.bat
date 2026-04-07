@echo off
setlocal enabledelayedexpansion

TITLE AgriClaim AI – System Restarter

echo.
echo ============================================================
echo   AgriClaim AI – Automated System Restart
echo ============================================================
echo.

:: --- STEP 1: KILL PROCESSES ON PORTS ---
echo [1/2] Cleaning up occupied ports...

set PORTS=5000 5001 8000 8001 5173

for %%P in (%PORTS%) do (
    echo   - Checking port %%P...
    for /f "tokens=5" %%A in ('netstat -ano ^| findstr :%%P ^| findstr LISTENING') do (
        echo     ! Found process %%A on port %%P. Killing...
        taskkill /PID %%A /F >nul 2>&1
    )
)

echo.
echo [✓] Port cleanup complete.
echo.

:: --- STEP 2: START SERVICES ---
echo [2/2] Launching services in separate terminals...

set "PY_BACKEND=C:\Program Files\WindowsApps\PythonSoftwareFoundation.Python.3.11_3.11.2544.0_x64__qbz5n2kfra8p0\python.exe"
if not exist "%PY_BACKEND%" set "PY_BACKEND=python"

:: 1. Start AI Service
echo   - Starting AI Service (FastAPI) on port 8001...
start "AgriClaim AI: AI Service" cmd /k "cd ai-service && ""%PY_BACKEND%"" -m uvicorn main:app --reload --port 8001"

:: 2. Start Backend
echo   - Starting Farm OS Backend (Node/Express) on port 5001...
timeout /t 2 >nul
start "AgriClaim AI: Farm OS Backend" cmd /k "cd backend && set DEMO_MODE=true && npm run dev"

:: 3. Start Frontend
echo   - Starting Frontend (React Vite) on port 5173...
timeout /t 2 >nul
start "AgriClaim AI: Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ============================================================
echo   SUCCESS: All services are launching!
echo   Please wait a few seconds for the servers to initialize.
echo ============================================================
echo.
pause
