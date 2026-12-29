@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========================================================
echo       PUSH PEMBARUAN DARRIGO KE GITHUB ^& VERCEL
echo ========================================================
echo.

if not exist ".git" (
  echo [INFO] Repositori Git belum terhubung ke GitHub.
  echo Ikuti panduan singkat di PANDUAN_DEPLOY_IPHONE.md terlebih dahulu.
  pause
  exit /b 1
)

echo Menambahkan perubahan...
git add .
git commit -m "Update Darrigo: %date% %time%"

echo.
echo Mengirim pembaruan ke GitHub...
git push origin main

echo.
echo ========================================================
echo   BERHASIL DI-PUSH KE GITHUB!
echo   Vercel otomatis deploy ulang dalam ~30 detik.
echo   Buka di iPhone 11 / 11 Pro lalu tarik ke bawah untuk refresh.
echo ========================================================
pause
