@echo off
echo 📱 Configurando IP para acesso mobile...
echo.

:: Obter IP local automaticamente
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr "IPv4"') do (
    set "ip=%%a"
    goto :found
)

:found
:: Remover espaços do IP
set "ip=%ip: =%"
echo 🌐 IP Local detectado: %ip%
echo.

:: Configurar Backend
echo ⚙️  Configurando Backend...
(
echo # 🔐 CONFIGURAÇÕES DO SISTEMA
echo # Lanchonete Digital - Moçambique
echo.
echo # Servidor
echo NODE_ENV=development
echo PORT=3000
echo BASE_URL=http://%ip%:3000
echo.
echo # Base de Dados SQLite Local
echo DATABASE_URL="file:./dev.db"
echo.
echo # JWT - Autenticação
echo JWT_SECRET=lanchonete_fatima_mozambique_2026_super_secret_key_xyz123
echo JWT_EXPIRES_IN=8h
echo.
echo # MozeSMS - Notificações SMS
echo MOZESMS_API_KEY=mk_12cc072e7df6de14961e40b75c7fe7dc
echo MOZESMS_API_SECRET=sk_59d3d74bd8118423903c221f2a9d88885fa7910b3eba630f1791be41ffcb772a
echo MOZESMS_SENDER_ID=MOZESMS
echo MOZESMS_BASE_URL=https://api.mozesms.com
echo.
echo # M-Pesa ^(Vodacom MZ^) - Opcional para Fase 2
echo MPESA_API_KEY=
echo MPESA_PUBLIC_KEY=
echo MPESA_SERVICE_PROVIDER_CODE=
echo.
echo # e-Mola ^(mCel^) - Opcional para Fase 2
echo EMOLA_API_KEY=
echo EMOLA_MERCHANT_ID=
) > backend\.env

:: Configurar Frontend Cliente
echo ⚙️  Configurando Frontend Cliente...
(
echo # URL da API Backend - Configurado para IP local ^(mobile access^)
echo VITE_API_URL=http://%ip%:3000
) > frontend\cliente\.env

:: Configurar Frontend Painel
echo ⚙️  Configurando Frontend Painel...
(
echo # URL da API Backend - Configurado para IP local ^(mobile access^)
echo VITE_API_URL=http://%ip%:3000
) > frontend\painel\.env

echo.
echo ✅ Configuração concluída!
echo.
echo 📋 URLs para acesso:
echo    🖥️  Desktop Backend:  http://localhost:3000
echo    📱 Mobile Backend:   http://%ip%:3000
echo.
echo    🖥️  Desktop Cliente:  http://localhost:5173
echo    📱 Mobile Cliente:   http://%ip%:5173
echo.
echo    🖥️  Desktop Painel:   http://localhost:5174
echo    📱 Mobile Painel:    http://%ip%:5174
echo.
echo 🔗 Link direto para teste mobile:
echo    http://%ip%:5173/lanchonete-da-fatima
echo.
echo ⚠️  IMPORTANTE: Computador e telemóvel devem estar na mesma rede WiFi
echo.
pause