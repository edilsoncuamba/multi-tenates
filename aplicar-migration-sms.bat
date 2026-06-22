@echo off
chcp 65001 > nul
echo.
echo ========================================
echo 📊 APLICAR MIGRATION SMS NO BANCO
echo ========================================
echo.

cd backend

echo ⚠️  ATENÇÃO: Este script irá modificar o banco de dados!
echo.
echo Banco: PostgreSQL (Render)
echo Tabelas afetadas: pedidos, log_sms
echo.
set /p confirma="Deseja continuar? (S/N): "

if /i "%confirma%" NEQ "S" (
    echo.
    echo ❌ Operação cancelada
    pause
    exit /b
)

echo.
echo 🔄 Aplicando mudanças no schema...
call npx prisma db push --accept-data-loss

if errorlevel 1 (
    echo.
    echo ❌ Erro ao aplicar migration
    echo.
    echo 💡 Alternativa: Execute manualmente no PostgreSQL
    echo    Arquivo: database/migration_sms_tracking.sql
    pause
    exit /b 1
)

echo.
echo ✅ Migration aplicada com sucesso!
echo.
echo 🔄 Gerando Prisma Client...
call npx prisma generate

echo.
echo ========================================
echo ✅ Banco de dados atualizado
echo ========================================
echo.
pause
