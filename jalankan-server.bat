@echo off
title Sistem Kantin Sekolah - Server
echo ===================================================
echo   Memulai Server Sistem Kantin Sekolah...
echo ===================================================

:: Tambahkan path umum Node.js ke PATH untuk sesi ini jika belum terbaca
set PATH=%PATH%;C:\Program Files\nodejs;C:\Program Files (x86)\nodejs;%LOCALAPPDATA%\Programs\node;%APPDATA%\npm;%USERPROFILE%\AppData\Roaming\nvm;%USERPROFILE%\.nvm

:: Pindah ke direktori server
cd /d "%~dp0server"

:: Cek dependensi
if not exist node_modules (
    echo Menginstal dependensi server (npm install)...
    call npm install
)

:: Buka browser otomatis setelah 2 detik agar server siap
start /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5000"

:: Jalankan server Node.js
echo.
echo ===================================================
echo   🚀 Server aktif di: http://localhost:5000
echo   Browser akan terbuka otomatis dalam 2 detik.
echo   PENTING: JANGAN TUTUP jendela hitam ini saat memakai aplikasi!
echo ===================================================
echo.
node server.js
if %errorlevel% neq 0 (
    echo.
    echo ⚠️ Terjadi kendala saat menjalankan server.
)
pause
