@echo off
REM LabelForge - One-command launcher for Windows
REM Usage: run.bat

cd /d "%~dp0"

echo Starting LabelForge...
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo Error: Python not found. Install Python 3.12+ first.
    pause
    exit /b 1
)

REM Check Node
node --version >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js not found. Install Node.js 20+ first.
    pause
    exit /b 1
)

REM Backend setup
cd backend
if not exist ".venv" (
    echo Creating Python virtual environment...
    python -m venv .venv
)
call .venv\Scripts\activate.bat

echo Installing backend dependencies...
pip install -q -r requirements.txt

cd ..\frontend
if not exist "node_modules" (
    echo Installing frontend dependencies...
    npm install --silent
)

echo Building frontend...
call npm run build

cd ..\backend
echo.
echo LabelForge is starting at http://localhost:8080
echo Press Ctrl+C to stop
echo.
uvicorn app.main:app --host 0.0.0.0 --port 8080
pause