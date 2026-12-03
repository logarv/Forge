@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install Node.js LTS, then run this file again.
  exit /b 1
)

rem Android Studio includes JDK 17+ at its usual Windows install path.
if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"

rem Create local.properties automatically for the standard Android Studio SDK folder.
if not exist "android\local.properties" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$sdk=Join-Path $env:LOCALAPPDATA 'Android/Sdk'; if (Test-Path $sdk) { Set-Content -Encoding ASCII -Path 'android/local.properties' -Value ('sdk.dir=' + $sdk.Replace([char]92,[char]47)) }"
)

node scripts\build.mjs
if errorlevel 1 exit /b 1
cd /d "%~dp0\android"
call gradlew.bat assembleDebug
if errorlevel 1 exit /b 1

set "APK=%~dp0\android\app\build\outputs\apk\debug\app-debug.apk"
if exist "%APK%" (
  copy /Y "%APK%" "%~dp0\FORGE_2.2.0_DEBUG.apk" >nul
  echo.
  echo APK created: %~dp0\FORGE_2.2.0_DEBUG.apk
) else (
  echo APK was not found after Gradle build.
  exit /b 1
)
