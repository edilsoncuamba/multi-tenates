@echo off
title Lanchonete Digital - Iniciar Mobile
color 0A

echo.
echo  ██╗      █████╗ ███╗   ██╗ ██████╗██╗  ██╗ ██████╗ ███╗   ██╗███████╗████████╗███████╗
echo  ██║     ██╔══██╗████╗  ██║██╔════╝██║  ██║██╔═══██╗████╗  ██║██╔════╝╚══██╔══╝██╔════╝
echo  ██║     ███████║██╔██╗ ██║██║     ███████║██║   ██║██╔██╗ ██║█████╗     ██║   █████╗  
echo  ██║     ██╔══██║██║╚██╗██║██║     ██╔══██║██║   ██║██║╚██╗██║██╔══╝     ██║   ██╔══╝  
echo  ███████╗██║  ██║██║ ╚████║╚██████╗██║  ██║╚██████╔╝██║ ╚████║███████╗   ██║   ███████╗
echo  ╚══════╝╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═══╝╚══════╝   ╚═╝   ╚══════╝
echo.
echo                           🍔 DIGITAL - ACESSO MOBILE 📱
echo.

echo 📱 Configurando sistema para acesso mobile...
echo.

:: 1. Configurar IPs
echo ⚙️  [1/4] Configurando IPs...
call configurar-ip-mobile.bat

echo.
echo ⚙️  [2/4] Gerando QR Codes...
cd backend
call npm run mobile:qr

echo.
echo 🚀 [3/4] Iniciando Backend...
start "Backend API" powershell -NoExit -Command "cd '$PWD'; npm start"

timeout /t 5 /nobreak > nul

echo.
echo 🚀 [4/4] Iniciando Frontends...
cd ../frontend/cliente
start "Frontend Cliente" powershell -NoExit -Command "cd '$PWD'; npm run dev -- --host 0.0.0.0"

timeout /t 3 /nobreak > nul

cd ../painel
start "Frontend Painel" powershell -NoExit -Command "cd '$PWD'; npm run dev -- --host 0.0.0.0"

timeout /t 3 /nobreak > nul

echo.
echo ✅ Sistema iniciado com sucesso!
echo.

:: Obter IP atual
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr "IPv4"') do (
    set "ip=%%a"
    goto :found
)

:found
set "ip=%ip: =%"

echo 📋 RESUMO - ACESSO MOBILE:
echo ═══════════════════════════════════════════════════════════
echo.
echo 🌐 IP Local: %ip%
echo.
echo 📱 URLs Mobile (mesmo WiFi):
echo    Cliente:  http://%ip%:5173/lanchonete-da-fatima
echo    Painel:   http://%ip%:5174
echo    API:      http://%ip%:3000
echo.
echo 💻 URLs Desktop:
echo    Cliente:  http://localhost:5173/lanchonete-da-fatima
echo    Painel:   http://localhost:5174
echo    API:      http://localhost:3000
echo.
echo 🔑 Login Painel:
echo    Email:    admin@lanchonete.mz
echo    Senha:    admin123
echo.
echo 📱 QR Codes: 
echo    Abrir: %~dp0qr_codes_mobile\qr_mobile_access.html
echo.
echo ⚠️  IMPORTANTE: PC e telemóvel na MESMA REDE WiFi
echo.
echo 🧪 TESTE MOBILE:
echo 1. Abrir QR Codes no PC
echo 2. Escanear com câmera do telemóvel
echo 3. Fazer pedido completo
echo 4. Verificar tempo real no painel
echo.

echo Pressione qualquer tecla para abrir QR Codes...
pause > nul

:: Abrir página de QR Codes
start "" "%~dp0qr_codes_mobile\qr_mobile_access.html"

echo.
echo 🎉 SISTEMA MOBILE PRONTO PARA USO!
echo.
pause