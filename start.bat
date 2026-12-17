@echo off
setlocal
cd /d "%~dp0"
set "COMPOSE_PROJECT_NAME=hospital-portal"
where docker >nul 2>nul
if errorlevel 1 (
  echo Docker was not found. Install and start Docker Desktop, then run this file again.
  pause
  exit /b 1
)
docker compose up --build
if errorlevel 1 pause
