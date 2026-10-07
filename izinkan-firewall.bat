@echo off
title Buka Akses Firewall untuk HP (Port 5000)
echo ========================================================
echo   MENGIZINKAN KONEKSI DARI HP / SMARTPHONE (PORT 5000)
echo ========================================================
echo.
echo Sedang mendaftarkan aturan Firewall Windows...

netsh advfirewall firewall add rule name="Kantin Sekolah Server (Port 5000)" dir=in action=allow protocol=TCP localport=5000 profile=any >nul 2>&1

if %errorlevel% equ 0 (
    echo [SUKSES] Port 5000 berhasil diizinkan di Windows Firewall!
    echo Sekarang HP Anda yang terhubung ke Wi-Fi bisa langsung membuka:
    echo   http://192.168.1.45:5000
) else (
    echo [INFO] Memerlukan hak Administrator.
    echo Silakan Klik Kanan file ini lalu pilih 'Run as Administrator'.
)

echo.
echo ========================================================
pause
