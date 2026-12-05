@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "PORT=3000"
set "URL=http://localhost:%PORT%"

echo ========================================
echo  VirtualFactory - install / restart
echo ========================================
echo.

REM --- kill listeners on PORT ---
echo [1/4] Stopping old process on port %PORT% ...
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":%PORT% " ^| findstr "LISTENING"') do (
  echo   killing PID %%P
  taskkill /F /PID %%P >nul 2>&1
)
timeout /t 1 /nobreak >nul

REM --- install deps ---
echo [2/4] Installing dependencies ...
where pnpm >nul 2>&1
if errorlevel 1 (
  echo   pnpm not found, using npm ...
  call npm install
  if errorlevel 1 (
    echo ERROR: npm install failed.
    pause
    exit /b 1
  )
  set "START_CMD=npm run dev -- --port %PORT%"
) else (
  call pnpm install
  REM pnpm may exit 1 on ignored build scripts; continue if node_modules exists
  if not exist "node_modules\next" (
    echo ERROR: pnpm install failed ^(node_modules\next missing^).
    pause
    exit /b 1
  )
  set "START_CMD=pnpm exec next dev --turbopack -p %PORT%"
)

REM --- open browser after short delay (avoid nested \" which cmd treats as \\) ---
echo [3/4] Will open %URL% shortly ...
start /b powershell -NoProfile -Command "Start-Sleep -Seconds 4; Start-Process '%URL%'"

REM --- start server (foreground) ---
echo [4/4] Starting dev server ...
echo.
%START_CMD%

echo.
echo Server exited.
pause
endlocal
