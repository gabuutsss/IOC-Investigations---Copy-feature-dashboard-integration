' ============================================================
'  IOC Investigator — Service Stopper
'  Double-click file ini untuk menghentikan semua layanan.
' ============================================================

Dim WshShell
Set WshShell = CreateObject("WScript.Shell")

' 1. Hentikan Backend (Port 8000)
WshShell.Run "cmd /c ""for /f ""tokens=5"" %a in ('netstat -aon ^| find "":8000 ""') do taskkill /F /PID %a >nul 2>&1""", 0, True

' 2. Hentikan Dashboard (Port 3000)
WshShell.Run "cmd /c ""for /f ""tokens=5"" %a in ('netstat -aon ^| find "":3000 ""') do taskkill /F /PID %a >nul 2>&1""", 0, True

' 3. Hentikan Ollama (Opsional - Hapus komentar di bawah jika ingin mematikan Ollama juga)
' WshShell.Run "taskkill /F /IM ollama.exe /T", 0, True

MsgBox "Semua layanan IOC Investigator (Backend & Dashboard) telah dihentikan.", vbInformation, "IOC Investigator Stopper"

Set WshShell = Nothing
