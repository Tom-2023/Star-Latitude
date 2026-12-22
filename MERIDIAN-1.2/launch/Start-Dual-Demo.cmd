@rem Star Latitude 04b. No profile override. Legacy runtime only.
@echo off
setlocal
if not exist "%~dp0runtime\MERIDIAN.exe" goto missing
if not exist "%~dp0runtime\resources\app\src\main.cjs" goto missing
start "" /D "%~dp0runtime" "%~dp0runtime\MERIDIAN.exe" --right --dual --screen --demo --tour
exit /b 0
:missing
echo Missing MERIDIAN runtime. Keep the entire folder together.
pause
exit /b 1
