@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul || (echo Node.js is required. Install Node.js 20 or later first.& pause & exit /b 1)
where npm >nul 2>nul || (echo npm is required. Install it with Node.js.& pause & exit /b 1)

if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo Created backend\.env from the example.
  echo Edit backend\.env and set MONGO_URI, JWT_SECRET and JWT_REFRESH_SECRET, then run start.bat again.
  pause
  exit /b 1
)
if not exist "frontend\.env" copy "frontend\.env.example" "frontend\.env" >nul

if not exist "backend\node_modules\express" (
  echo Installing backend packages...
  pushd backend
  call npm install
  if errorlevel 1 (popd & pause & exit /b 1)
  popd
)
if not exist "frontend\node_modules\vite" (
  echo Installing frontend packages...
  pushd frontend
  call npm install
  if errorlevel 1 (popd & pause & exit /b 1)
  popd
)

start "MeetLite API" /D "%~dp0backend" cmd /k "npm run dev"
start "MeetLite Frontend" /D "%~dp0frontend" cmd /k "npm run dev -- --host 0.0.0.0"
echo MeetLite is starting. Open http://localhost:5173 in your browser.
