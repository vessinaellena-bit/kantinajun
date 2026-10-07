@echo off
title Sistem Kantin Sekolah - Cloudflare Tunnel Online
echo ========================================================
echo   MEMULAI KANTIN SEKOLAH DENGAN CLOUDFLARE TUNNEL ONLINE
echo ========================================================
echo.

:: Tambahkan path umum Node.js
set PATH=%PATH%;C:\Program Files\nodejs;C:\Program Files (x86)\nodejs;%LOCALAPPDATA%\Programs\node;%APPDATA%\npm;%USERPROFILE%\AppData\Roaming\nvm;%USERPROFILE%\.nvm

:: Pindah ke folder project
cd /d "%~dp0"

:: Cek dependensi server
if not exist "server\node_modules" (
    echo Menginstal dependensi server...
    cd server
    call npm install
    cd ..
)

:: Jalankan Cloudflare Tunnel Online Runner
node server/start_cloudflare_tunnel.js

pause
