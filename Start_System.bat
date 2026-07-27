@echo off
chcp 65001 >nul
title Grama Niladhari Database System

echo ========================================================
echo   Grama Niladhari Data Management System (HTML5/Excel)
echo ========================================================
echo.
echo Starting local database server...

REM Start Python HTTP server in the background on port 8000
start "" /B python ../server.py

echo.
echo Launching application in browser...
timeout /t 2 /nobreak >nul

start "" "http://localhost:8000/grama_niladhari_web/index.html"

echo.
echo ========================================================
echo System loaded successfully!
echo ========================================================
echo.
echo Please DO NOT close this window while using the system.
echo Press any key to stop the database server and exit.
pause >nul

REM Stop python server running on port 8000
taskkill /f /im python.exe >nul 2>&1
exit
