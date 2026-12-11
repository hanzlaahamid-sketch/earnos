@echo off
cd /d "%~dp0"
node scripts\send-cloudflare.mjs
pause
