@echo off
chcp 65001 >nul
title Esmat Abu Aram - Installer v2026.1.4
color 0B
echo ============================================================
echo   Esmat Abu Aram Anti-Detect Browser - Installer
echo   v2026.1.4  -  Free Forever $0
echo ============================================================
echo.
set "APP_NAME=EsmatAbuAram"
set "INSTALL_DIR=%USERPROFILE%\Desktop\%APP_NAME%"
set "VERSION=v2026.1.4"

echo [1/4] Creating install folder: %INSTALL_DIR%
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

echo [2/4] Copying configuration files...
copy /Y "%~dp0EsmatAbuAram-Config-v2026.1.4.json" "%INSTALL_DIR%\config.json" >nul 2>&1
copy /Y "%~dp0EsmatAbuAram-README-v2026.1.4.txt" "%INSTALL_DIR%\README.txt" >nul 2>&1
copy /Y "%~dp0EsmatAbuAram-Launcher.html" "%INSTALL_DIR%\EsmatAbuAram-Launcher.html" >nul 2>&1

echo [3/4] Creating desktop shortcut...
set "SHORTCUT=%USERPROFILE%\Desktop\Esmat Abu Aram.lnk"
powershell -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut('%SHORTCUT%'); $s.TargetPath='%INSTALL_DIR%\EsmatAbuAram-Launcher.html'; $s.Description='Esmat Abu Aram Browser'; $s.Save()" >nul 2>&1

echo [4/4] Verifying installation...
if exist "%INSTALL_DIR%\config.json" (
  echo.
  echo   SUCCESS - Installation complete!
  echo   Folder : %INSTALL_DIR%
  echo   Files  :
  dir /B "%INSTALL_DIR%"
  echo.
  echo   Opening Esmat Abu Aram Launcher...
  start "" "%INSTALL_DIR%\EsmatAbuAram-Launcher.html"
) else (
  echo.
  echo   ERROR - Could not copy files. Check folder permissions.
  echo   Files were not copied. Please run as Administrator.
)
echo.
echo ============================================================
echo   Esmat Abu Aram (c) 2026 - Free Forever
echo   Create your free account on the platform to start.
echo ============================================================
pause
