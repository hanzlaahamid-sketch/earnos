@echo off
rem Starts a clean demo copy of EarnOS for showing to someone, then opens it.
cd /d D:\EarnOS
curl -s -o nul http://localhost:3217/ && goto open
echo Preparing... this takes about a minute.
call npm run build || (echo Build failed & pause & exit /b 1)
start "EarnOS demo - keep this window open" cmd /k npm run demo
:wait
timeout /t 3 /nobreak >nul
curl -s -o nul http://localhost:3217/ || goto wait
:open
start "" http://localhost:3217/
