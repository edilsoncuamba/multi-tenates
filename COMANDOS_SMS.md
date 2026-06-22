# 📱 Comandos Rápidos - SMS MozeSMS

## 🚀 Inicialização

### 1. Aplicar Migration no Banco de Dados

**Windows:**
```bash
aplicar-migration-sms.bat
```

**Manual (qualquer SO):**
```bash
cd backend
npx prisma db push
npx prisma generate
```

**Ou execute o SQL manualmente:**
- Arquivo: `database/migration_sms_tracking.sql`
- Execute no painel do Render (PostgreSQL)

---

## 🧪 Testes

### 1. Testar Integração Completa

**Windows:**
```bash
testar-sms.bat
```

**Manual:**
```bash
cd backend
node test-sms.js
```

### 2. Iniciar Servidor e Testar API

```bash
cd backend
npm run dev
```

Em outro terminal:
```bash
# 1. Fazer login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"dona@lanchonete.com\",\"senha\":\"senha123\"}"

# 2. Copiar o token e verificar status SMS
curl http://localhost:3000/api/sms/status \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"

# 3. Consultar saldo
curl http://localhost:3000/api/sms/saldo \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```

---

## 📊 Consultas Úteis no Banco

### Ver últimos SMS enviados
```sql
SELECT 
  id,
  pedido_id,
  telefone,
  LEFT(mensagem, 50) as preview,
  status,
  custo,
  segmentos,
  enviado_em
FROM log_sms
ORDER BY enviado_em DESC
LIMIT 10;
```

### Ver pedidos com SMS
```sql
SELECT 
  ticket_num,
  telefone_sms,
  sms_enviado,
  sms_enviado_em,
  status
FROM pedidos
WHERE sms_opt_in = true
ORDER BY criado_em DESC
LIMIT 10;
```

### Estatísticas de SMS
```sql
SELECT 
  status,
  COUNT(*) as total,
  SUM(custo) as custo_total,
  SUM(segmentos) as segmentos_totais
FROM log_sms
GROUP BY status;
```

### Custo total de SMS hoje
```sql
SELECT 
  COUNT(*) as total_sms,
  SUM(custo) as custo_total_mzn,
  SUM(segmentos) as segmentos_totais
FROM log_sms
WHERE DATE(enviado_em) = CURRENT_DATE
  AND status = 'enviado';
```

---

## 🔧 Comandos de Manutenção

### Limpar logs antigos (mais de 30 dias)
```sql
DELETE FROM log_sms
WHERE enviado_em < NOW() - INTERVAL '30 days';
```

### Resetar flag de SMS enviado (para reenviar)
```sql
UPDATE pedidos
SET sms_enviado = false,
    sms_enviado_em = NULL
WHERE id = 123; -- ID do pedido
```

### Ver pedidos que falharam no envio de SMS
```sql
SELECT p.*, l.mensagem, l.resposta
FROM pedidos p
LEFT JOIN log_sms l ON l.pedido_id = p.id
WHERE p.sms_opt_in = true
  AND p.sms_enviado = false
  AND l.status = 'falhou';
```

---

## 🌐 Testes com cURL

### Enviar SMS Manual
```bash
curl -X POST http://localhost:3000/api/sms/enviar \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "telefone": "841234567",
    "mensagem": "Teste de SMS"
  }'
```

### Consultar Estado de Entrega
```bash
curl http://localhost:3000/api/sms/estado/MESSAGE_ID_AQUI \
  -H "Authorization: Bearer SEU_TOKEN"
```

### Ver Histórico
```bash
curl http://localhost:3000/api/sms/historico \
  -H "Authorization: Bearer SEU_TOKEN"
```

---

## 🔐 Variáveis de Ambiente

### Verificar configuração atual
```bash
cd backend
cat .env | grep MOZESMS
```

### Configuração necessária
```env
MOZESMS_API_KEY=mk_12cc072e7df6de14961e40b75c7fe7dc
MOZESMS_API_SECRET=sk_59d3d74bd8118423903c221f2a9d88885fa7910b3eba630f1791be41ffcb772a
MOZESMS_SENDER_ID=LanchFatima
MOZESMS_BASE_URL=https://api.mozesms.com
```

---

## 🚨 Troubleshooting

### Problema: SMS não está sendo enviado

**1. Verificar configuração:**
```bash
curl http://localhost:3000/api/sms/status
```

**2. Verificar saldo:**
```bash
curl http://localhost:3000/api/sms/saldo \
  -H "Authorization: Bearer SEU_TOKEN"
```

**3. Verificar logs:**
```bash
cd backend
npm run dev
# Observe o console para mensagens de erro
```

### Problema: Erro 401 (Unauthorized)

- Credenciais inválidas
- Regenere em: https://my.mozesms.com

### Problema: Erro 402 (Créditos insuficientes)

- Recarregue o saldo em: https://my.mozesms.com

### Problema: Migration não aplica

**Opção 1 - Forçar push:**
```bash
cd backend
npx prisma db push --accept-data-loss --skip-generate
npx prisma generate
```

**Opção 2 - SQL manual:**
1. Acesse o painel do Render
2. Abra o PostgreSQL
3. Execute: `database/migration_sms_tracking.sql`

---

## 📈 Monitoramento em Produção

### Verificar status do serviço
```bash
curl https://sua-api.onrender.com/api/sms/status
```

### Consultar saldo (diariamente)
```bash
curl https://sua-api.onrender.com/api/sms/saldo \
  -H "Authorization: Bearer SEU_TOKEN"
```

### Ver logs recentes
```bash
curl https://sua-api.onrender.com/api/sms/historico \
  -H "Authorization: Bearer SEU_TOKEN" \
  | json_pp
```

---

## 💡 Dicas

1. **Teste em modo MOCK primeiro**
   - Remova as credenciais do .env
   - Teste o fluxo completo
   - Adicione credenciais quando estiver pronto

2. **Monitore o saldo**
   - Configure alerta quando saldo < 50 MZN
   - Consulte diariamente em produção

3. **Otimize mensagens**
   - Use GSM-7 (sem acentos especiais)
   - Mantenha abaixo de 160 caracteres
   - Evite emojis (forçam Unicode = 70 chars)

4. **Logs são seus amigos**
   - Todos os SMS são registrados
   - Use para auditoria e troubleshooting
   - Limpe logs antigos periodicamente

---

## 📞 Suporte

- **Portal MozeSMS**: https://my.mozesms.com
- **Documentação API**: https://api.mozesms.com/docs
- **Guia completo**: `GUIA_INTEGRACAO_SMS.md`
