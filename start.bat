@echo off
rem Deadlock Math Wiki - double-click to run the site locally.
rem Opens http://localhost:4321 in your browser. Close this window to stop the server.
title Deadlock Math Wiki
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download it from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo Installing dependencies, first run only...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

echo Starting the site at http://localhost:4321 ...
echo Close this window to stop the server.
call npx astro dev --port 4321 --open
pause
