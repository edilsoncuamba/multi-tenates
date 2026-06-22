@echo off
chcp 65001 > nul
echo ========================================
echo 🚀 INICIANDO SERVIDORES
echo ========================================
echo.

echo 📦 Iniciando Backend...
start "Backend API" cmd /k "cd backend && npm run dev"
timeout /t 3 /nobreak > nul

echo 👤 Iniciando Frontend Cliente...
start "Frontend Cliente" cmd /k "cd frontend\cliente && npm run dev"
timeout /t 2 /nobreak > nul

echo 🖥️  Iniciando Frontend Painel...
start "Frontend Painel" cmd /k "cd frontend\painel && npm run dev"

echo.
echo ========================================
echo ✅ SERVIDORES INICIADOS!
echo ========================================
echo.
echo 📡 Backend:  http://localhost:3000
echo 👤 Cliente:  http://localhost:5173
echo 🖥️  Painel:   http://localhost:5174
echo.
echo Pressione qualquer tecla para fechar esta janela...
pause > nul
