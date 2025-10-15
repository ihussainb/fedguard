@echo off
TITLE FedRisk Guardian Backend System

ECHO ===================================================
ECHO Starting Backend Services for FedRisk Guardian...
ECHO This will open 4 separate terminal windows.
ECHO Please leave them running for the application to work.
ECHO ===================================================

REM Start the Central Server on port 5000
start "Central Server" cmd /k "cd backend && python server.py"

REM Wait a moment for the server to initialize before starting clients
timeout /t 4

REM Start the Local Client Workers on their designated ports
start "Bank A Worker" cmd /k "cd backend && python client.py --bank-id a --port 8081"
start "Bank B Worker" cmd /k "cd backend && python client.py --bank-id b --port 8082"
start "Bank C Worker" cmd /k "cd backend && python client.py --bank-id c --port 8083"

ECHO.
ECHO All backend services have been launched.
ECHO You can now start the frontend (e.g., 'npm run dev') and open the UI in your browser.