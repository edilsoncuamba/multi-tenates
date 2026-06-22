@echo off
echo 🚀 Testando Sistema de Lanchonete Digital...
echo.

echo ✅ Testando Backend...
curl -s -o nul -w "Status HTTP: %%{http_code}\n" http://localhost:3000
if %ERRORLEVEL% neq 0 (
    echo ❌ Backend não está rodando na porta 3000
    echo Execute: cd backend && npm start
    goto :end
)

echo.
echo ✅ Testando Login...
curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\": \"admin@lanchonete.mz\", \"senha\": \"admin123\"}" -s | findstr "sucesso" >nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Login não está funcionando
    echo Verifique se a base de dados foi populada
    goto :end
) else (
    echo ✅ Login funcionando corretamente
)

echo.
echo ✅ Testando Cardápio...
curl -s http://localhost:3000/api/cardapio/lanchonete-da-fatima | findstr "produtos" >nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Cardápio não está funcionando
    goto :end
) else (
    echo ✅ Cardápio funcionando corretamente
)

echo.
echo 🎉 Backend está funcionando perfeitamente!
echo.
echo 📋 URLs para testar:
echo    Backend API: http://localhost:3000
echo    Cliente:     http://localhost:5173
echo    Painel:      http://localhost:5174
echo.
echo 🔑 Credenciais:
echo    Admin: admin@lanchonete.mz / admin123
echo    Super: super@lanchonete.mz / superadmin123

:end
pause