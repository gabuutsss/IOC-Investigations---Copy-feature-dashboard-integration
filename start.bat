@echo off
echo ============================================
echo  IOC Investigator - Clean Start
echo ============================================

:: Kill proses lama di port 5173 (frontend) jika ada
echo [1/4] Membebaskan port 5173...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":5173 "') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: Kill proses lama di port 8000 (backend) jika ada  
echo [2/4] Membebaskan port 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8000 "') do (
    taskkill /F /PID %%a >nul 2>&1
)

:: Hapus cache Vite
echo [3/4] Membersihkan cache Vite...
if exist "frontend\node_modules\.vite" (
    rmdir /s /q "frontend\node_modules\.vite"
    echo      Cache .vite dihapus.
)
if exist "frontend\node_modules\.vite_cache" (
    rmdir /s /q "frontend\node_modules\.vite_cache"
    echo      Cache .vite_cache dihapus.
)

:: Jalankan backend di terminal baru
echo [4/4] Menjalankan Backend dan Frontend...
start "IOC Backend" cmd /k "python -m uvicorn backend.main:app --reload"

:: Tunggu backend siap
timeout /t 2 /nobreak >nul

:: Jalankan frontend di terminal baru
start "IOC Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ============================================
echo  Selesai! Buka: http://localhost:5173
echo ============================================
pause
