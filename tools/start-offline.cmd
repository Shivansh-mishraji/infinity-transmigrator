@echo off
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel% equ 0 (
  py -3 start-offline.py
) else (
  where python >nul 2>&1
  if errorlevel 1 (
    echo Python 3 is required to run this portable game.
    pause
    exit /b 1
  )
  python start-offline.py
)
if errorlevel 1 pause
