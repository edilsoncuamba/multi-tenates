@echo off
chcp 65001 > nul
echo.
echo ========================================
echo 🧪 TESTE DE INTEGRAÇÃO SMS - MozeSMS
echo ========================================
echo.

cd backend

echo 📦 Verificando dependências...
call npm list dotenv 2>nul
if errorlevel 1 (
    echo ⚠️  Instalando dependências...
    call npm install
)

echo.
echo 🚀 Executando testes...
echo.
node test-sms.js

echo.
echo ========================================
echo ✅ Teste concluído
echo ========================================
echo.
pause
