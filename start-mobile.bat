@echo off
echo 📱 Iniciando Sistema Mobile...
echo.

echo ⚙️ Configurando IP automaticamente...
call .\configurar-ip-mobile.bat

echo.
echo 🚀 Backend já está rodando!
echo 📱 Agora inicie os frontends manualmente:

echo.
echo 📋 COMANDOS PARA EXECUTAR:
echo.
echo 1. Frontend Cliente:
echo    cd frontend\cliente
echo    npm run dev -- --host 0.0.0.0
echo.
echo 2. Frontend Painel:
echo    cd frontend\painel  
echo    npm run dev -- --host 0.0.0.0
echo.

for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr "IPv4"') do (
    set "ip=%%a"
    goto :found
)

:found
set "ip=%ip: =%"

echo 📱 URLs Mobile (mesmo WiFi):
echo    Cliente: http://%ip%:5173/lanchonete-da-fatima
echo    Painel:  http://%ip%:5174
echo.
echo 💻 URLs Desktop:
echo    Cliente: http://localhost:5173/lanchonete-da-fatima  
echo    Painel:  http://localhost:5174
echo.
echo ⚠️ IMPORTANTE: PC e telemóvel na mesma rede WiFi!
echo.

pause