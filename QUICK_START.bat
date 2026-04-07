@echo off
REM ============================================================
REM   agriSakha AI - Quick Start & Test Runner
REM ============================================================

setlocal enabledelayedexpansion

TITLE agriSakha AI - Quick Start

echo.
echo ============================================================
echo   agriSakha AI - Quick Start Setup & Test Runner
echo ============================================================
echo.

REM Check if Python is available
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH
    echo Please install Python 3.11+ and add to PATH
    pause
    exit /b 1
)

REM Check if Node.js is available
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH
    echo Please install Node.js 18+ and add to PATH
    pause
    exit /b 1
)

REM Check if PostgreSQL is running
timeout /t 1 >nul
psql -U postgres -c "SELECT version();" >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARNING] PostgreSQL connection failed
    echo Please ensure PostgreSQL is running and credentials are correct
    echo.
    echo To start PostgreSQL on Windows:
    echo   - Open Services (services.msc)
    echo   - Find "PostgreSQL"
    echo   - Right-click and Start
    echo.
    set /p continue="Continue anyway? (y/n): "
    if /i not "!continue!"=="y" exit /b 1
)

echo.
echo [MENU] Select an option:
echo   1. Install Dependencies
echo   2. Run All Services
echo   3. Run Backend Tests
echo   4. Run Frontend Tests
echo   5. Setup Database
echo   6. Clean All & Reset
echo   7. Exit
echo.
set /p choice="Enter your choice (1-7): "

if "%choice%"=="1" goto install_deps
if "%choice%"=="2" goto run_services
if "%choice%"=="3" goto run_tests
if "%choice%"=="4" goto frontend_tests
if "%choice%"=="5" goto setup_db
if "%choice%"=="6" goto clean_all
if "%choice%"=="7" exit /b 0

echo Invalid choice. Exiting.
exit /b 1

:install_deps
echo.
echo [STEP 1/3] Installing dependencies...
cd backend
echo Installing backend (Node) dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install backend dependencies
    pause
    exit /b 1
)
cd ..

cd ai-service
echo Installing AI service dependencies...
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install AI service dependencies
    pause
    exit /b 1
)
cd ..

echo.
echo.
echo [STEP 2/3] Installing frontend dependencies...
cd frontend
echo Installing frontend dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install frontend dependencies
    pause
    exit /b 1
)
cd ..

echo.
echo [STEP 3/3] Verifying installations...
echo Python: && python --version
echo Node.js: && node --version
echo npm: && npm --version

echo.
echo [SUCCESS] All dependencies installed!
pause
exit /b 0

:run_services
echo.
echo [INFO] Starting all services...
echo This will open 3 new terminal windows for:
echo   - AI Service (port 8001)
echo   - Backend (port 5001)
echo   - Frontend (port 5173)
echo.
echo Press any key to start...
pause >nul

REM Kill existing processes on ports
echo [STEP 1] Cleaning up ports 5000, 5001, 8001, 5173...
for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":8000 "') do taskkill /PID %%A /F >nul 2>&1
for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":8001 "') do taskkill /PID %%A /F >nul 2>&1
for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":5173 "') do taskkill /PID %%A /F >nul 2>&1
for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":5001 "') do taskkill /PID %%A /F >nul 2>&1

echo [STEP 2] Starting services...

REM Start AI Service
echo Starting AI Service on port 8001...
start "agriSakha AI: AI Service" cmd /k "cd ai-service && python -m uvicorn main:app --reload --port 8001"
timeout /t 2 >nul

REM Start Backend
echo Starting Backend on port 5001...
start "agriSakha AI: Backend" cmd /k "cd backend && set DEMO_MODE=true && npm run dev"
timeout /t 3 >nul

REM Start Frontend
echo Starting Frontend on port 5173...
start "agriSakha AI: Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo [SUCCESS] All services started!
echo   - AI Service: http://127.0.0.1:8001
echo   - Backend: http://127.0.0.1:5001
echo   - Frontend: http://localhost:5173
echo.
echo Waiting for health checks...
timeout /t 5 >nul

REM Health checks
echo.
echo [HEALTH CHECK] Backend...
curl -s http://localhost:5001/health | findstr "ok" >nul && (
    echo   [OK] Backend is running
) || (
    echo   [WARN] Backend may still be starting
)

echo [HEALTH CHECK] AI Service...
curl -s http://localhost:8001/ | findstr "status" >nul && (
    echo   [OK] AI Service is running
) || (
    echo   [WARN] AI Service may still be starting
)

echo.
echo All services started. Check terminal windows for details.
pause
exit /b 0

:run_tests
echo.
echo [INFO] Running Backend E2E Tests...
timeout /t 2 >nul

REM Check if services are running
curl -s http://localhost:8000/ >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Backend is not running. Start services first with option 2.
    pause
    exit /b 1
)

echo [RUNNING] Backend E2E Test Suite...
cd tests
python test_e2e_backend.py
if %errorlevel% neq 0 (
    echo [ERROR] Tests failed. Check output above.
    pause
    exit /b 1
)
cd ..

echo.
echo [SUCCESS] Backend tests passed!
pause
exit /b 0

:frontend_tests
echo.
echo [INFO] Frontend Testing Guide
echo.
echo To test the frontend manually:
echo.
echo 1. Open: http://localhost:5173
echo 2. Test the following flows:
echo    - Crop Recommendations
echo    - Disease Detection
echo    - Voice Assistant / Chatbox
echo    - Multilingual Support
echo    - Timeline/Tasks
echo.
echo 3. Use FRONTEND_TEST_CHECKLIST.md for detailed checks
echo.
echo Check the DevTools Console (F12) for any errors.
echo.
echo For automated frontend tests, consider:
echo   - cypress run
echo   - playwright test
echo.
pause
exit /b 0

:setup_db
echo.
echo [INFO] Setting up Database...
echo.
echo Checking PostgreSQL connection...

psql -U postgres -c "SELECT 1;" >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Cannot connect to PostgreSQL
    echo Please ensure PostgreSQL is running and password is correct
    echo.
    echo Default credentials in .env:
    echo   User: postgres
    echo   Password: thilak07
    echo   Host: localhost
    echo   Port: 5432
    pause
    exit /b 1
)

echo [STEP 1/2] Creating database...
psql -U postgres -c "CREATE DATABASE IF NOT EXISTS agridb;" 2>nul
if %errorlevel% eq 0 (
    echo   [OK] Database created
) else (
    echo   [OK] Database exists
)

echo [STEP 2/2] Initializing schema...
cd backend
psql -U postgres -d agridb -f database/schema.sql >nul 2>&1
if %errorlevel% neq 0 (
    echo   [ERROR] Failed to initialize schema
    pause
    exit /b 1
)
cd ..

echo   [OK] Schema initialized

echo.
echo [SUCCESS] Database setup complete!
pause
exit /b 0

:clean_all
echo.
echo [WARNING] This will:
echo   - Kill all running services
echo   - Delete node_modules and __pycache__
echo   - Reset database (optional)
echo.
set /p confirm="Are you sure? (y/n): "
if /i not "!confirm!"=="y" (
    echo Cancelled.
    exit /b 0
)

echo [STEP 1/3] Killing services...
for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":8000 "') do taskkill /PID %%A /F >nul 2>&1
for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":8001 "') do taskkill /PID %%A /F >nul 2>&1
for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":5173 "') do taskkill /PID %%A /F >nul 2>&1
echo   [OK] Services stopped

echo [STEP 2/3] Cleaning files...
cd frontend && (
    rmdir /s /q node_modules >nul 2>&1
    del package-lock.json >nul 2>&1
) && cd ..
echo   [OK] Frontend cleaned

cd backend && (
    for /d /r . %%d in (__pycache__) do rmdir /s /q %%d >nul 2>&1
) && cd ..
echo   [OK] Backend cleaned

cd ai-service && (
    for /d /r . %%d in (__pycache__) do rmdir /s /q %%d >nul 2>&1
) && cd ..
echo   [OK] AI service cleaned

echo [STEP 3/3] Reset database? (optional)
set /p reset_db="Drop agridb and reinitialize? (y/n): "
if /i "!reset_db!"=="y" (
    psql -U postgres -c "DROP DATABASE IF EXISTS agridb;" >nul 2>&1
    psql -U postgres -c "CREATE DATABASE agridb;" >nul 2>&1
    cd backend && psql -U postgres -d agridb -f database/schema.sql >nul 2>&1 && cd ..
    echo   [OK] Database reset
)

echo.
echo [SUCCESS] Cleanup complete!
echo Run "Option 1" to reinstall dependencies
pause
exit /b 0

:end
pause
exit /b 0
