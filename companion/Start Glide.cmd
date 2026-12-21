@echo off
setlocal
cd /d "%~dp0"
title Glide for Windows
echo Glide - building the local desktop helper...
set "compiler=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%compiler%" set "compiler=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%compiler%" (
  echo The Windows .NET Framework 4 compiler is unavailable on this PC.
  pause
  exit /b 1
)
"%compiler%" /nologo /target:winexe /platform:anycpu /out:Glide.exe /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Web.Extensions.dll Glide.cs
if errorlevel 1 (
  echo Close any running Glide window and extract all ZIP files to a writable folder.
  pause
  exit /b 1
)
start "" "%~dp0Glide.exe"
