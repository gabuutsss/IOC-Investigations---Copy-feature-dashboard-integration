' ============================================================
'  IOC Investigator + Dashboard App — Unified Launcher
'  Double-click file ini untuk menjalankan semua layanan.
' ============================================================

Dim WshShell, fso, projectRoot

Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Tentukan folder root proyek (lokasi file .vbs ini berada)
projectRoot = fso.GetParentFolderName(WScript.ScriptFullName)

Dim backendDir, dashboardDir
backendDir = projectRoot
dashboardDir = projectRoot & "\Projek-latsar-cpns-main\dashboard-app"

' ============================================================
' LANGKAH 1: Bebaskan port yang mungkin masih dipakai
' ============================================================
WshShell.Run "cmd /c ""for /f ""tokens=5"" %a in ('netstat -aon ^| find "":8000 ""') do taskkill /F /PID %a >nul 2>&1""", 0, True
WshShell.Run "cmd /c ""for /f ""tokens=5"" %a in ('netstat -aon ^| find "":3000 ""') do taskkill /F /PID %a >nul 2>&1""", 0, True

' Tunggu sebentar supaya port benar-benar bebas
WScript.Sleep 1000

' ============================================================
' LANGKAH 2: Pastikan Ollama Berjalan (Port 11434)
' ============================================================
Dim ollamaRunning
ollamaRunning = (WshShell.Run("cmd /c netstat -aon | find "":11434 """, 0, True) = 0)

If Not ollamaRunning Then
    ' Jalankan Ollama jika belum aktif
    WshShell.Run "cmd /c start /min ollama serve", 0, False
    ' Tunggu Ollama inisialisasi
    WScript.Sleep 2000
End If

' ============================================================
' LANGKAH 3: Jalankan Backend Python (Port 8000)
' ============================================================
WshShell.Run "cmd /k ""title [IOC] Backend - Port 8000 && cd /d " & backendDir & " && python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000""", 1, False

' Tunggu backend siap sebelum menjalankan frontend
WScript.Sleep 3000

' ============================================================
' LANGKAH 4: Jalankan Dashboard App / Next.js (Port 3000)
' ============================================================
WshShell.Run "cmd /k ""title [IOC] Dashboard - Port 3000 && cd /d " & dashboardDir & " && npm run dev -- -p 3000""", 1, False

' Tunggu Next.js compile
WScript.Sleep 5000

' ============================================================
' LANGKAH 5: Buka browser ke halaman IOC Investigator
' ============================================================
WshShell.Run "cmd /c start http://localhost:3000/ioc", 0, False

' ============================================================
' SELESAI — Tampilkan notifikasi
' ============================================================
MsgBox "IOC Investigator berhasil dijalankan!" & vbCrLf & vbCrLf & _
       "Ollama   : Port 11434 (AI Ready)" & vbCrLf & _
       "Backend  : http://localhost:8000" & vbCrLf & _
       "Dashboard: http://localhost:3000/ioc" & vbCrLf & vbCrLf & _
       "Tutup jendela CMD untuk menghentikan layanan.", _
       vbInformation, "IOC Investigator Launcher"

Set WshShell = Nothing
Set fso = Nothing
