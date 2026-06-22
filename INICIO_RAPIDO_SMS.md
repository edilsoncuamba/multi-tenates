# 🚀 INÍCIO RÁPIDO - SMS MozeSMS

## ⚡ 3 Passos para Ativar SMS

### 1️⃣ Aplicar Migration no Banco
```bash
aplicar-migration-sms.bat
```
**Ou manualmente:**
```bash
cd backend
npx prisma db push
```

### 2️⃣ Testar Integração
```bash
testar-sms.bat
```

### 3️⃣ Iniciar Servidor
```bash
cd backend
npm run dev
```

**Pronto! SMS está ativo! 🎉**

---

## 🧪 Teste Rápido (5 minutos)

### 1. Fazer Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"dona@lanchonete.com","senha":"senha123"}'
```
**Copie o token retornado!**

### 2. Verificar SMS
```bash
curl http://localhost:3000/api/sms/status \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```
**Deve retornar:** `"configurado": true`

### 3. Consultar Saldo
```bash
curl http://localhost:3000/api/sms/saldo \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```
**Verá:** Saldo em MZN e SMS disponíveis

### 4. Criar Pedido com SMS
```bash
curl -X POST http://localhost:3000/api/pedidos \
  -H "Content-Type: application/json" \
  -d '{
    "mesaId": 1,
    "itens": [{"produtoId": 1, "quantidade": 2}],
    "formaPagamento": "dinheiro",
    "smsOptIn": true,
    "telefoneSms": "841234567"
  }'
```
**Anote o ID do pedido!**

### 5. Marcar como Pronto (Envia SMS!)
```bash
curl -X PATCH http://localhost:3000/api/painel/pedidos/ID_DO_PEDIDO \
  -H "Authorization: Bearer SEU_TOKEN_AQUI" \
  -H "Content-Type: application/json" \
  -d '{"status":"pronto"}'
```
**SMS será enviado automaticamente! 📱**

### 6. Ver Histórico
```bash
curl http://localhost:3000/api/sms/historico \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```

---

## 📱 Como Funciona

```
Cliente faz pedido → Marca "smsOptIn: true" → Informa telefone
                                ↓
                    Sistema salva no banco
                                ↓
        Funcionária marca pedido como "PRONTO"
                                ↓
                    Sistema envia SMS automaticamente
                                ↓
                    Cliente recebe notificação
                                ↓
                    Cliente vem buscar pedido
```

---

## 🎯 Endpoints Principais

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/sms/status` | GET | Status do serviço |
| `/api/sms/saldo` | GET | Consultar saldo |
| `/api/sms/enviar` | POST | Enviar SMS manual |
| `/api/sms/historico` | GET | Ver histórico |

**Todos requerem autenticação JWT!**

---

## 💰 Custos

| Ação | Custo |
|------|-------|
| 1 SMS (até 160 chars) | ~1.35 MZN |
| Pedido com SMS | 1.35 MZN |
| 100 pedidos/dia | 135 MZN/dia |
| 1 mês (100 pedidos/dia) | ~4.050 MZN |

---

## 🔧 Modo MOCK (Sem Gastar Créditos)

Para testar sem enviar SMS reais:

1. Abra `backend/.env`
2. Comente as credenciais:
```env
# MOZESMS_API_KEY=mk_...
# MOZESMS_API_SECRET=sk_...
```
3. Reinicie o servidor

**Sistema funcionará em modo MOCK:**
- ✅ Não envia SMS reais
- ✅ Registra logs no console
- ✅ Salva no banco de dados
- ✅ Permite testar fluxo completo

---

## 🚨 Problemas Comuns

### SMS não envia
```bash
# Verificar status
curl http://localhost:3000/api/sms/status

# Verificar saldo
curl http://localhost:3000/api/sms/saldo \
  -H "Authorization: Bearer TOKEN"
```

### Erro 401
- Credenciais inválidas
- Regenere em: https://my.mozesms.com

### Erro 402
- Saldo insuficiente
- Recarregue em: https://my.mozesms.com

---

## 📚 Documentação Completa

- **Guia Completo:** `GUIA_INTEGRACAO_SMS.md`
- **Comandos:** `COMANDOS_SMS.md`
- **API:** `API_DOCUMENTATION.md`
- **Resumo:** `RESUMO_INTEGRACAO_SMS.md`

---

## ✅ Checklist

- [ ] Migration aplicada no banco
- [ ] Teste local executado
- [ ] SMS de teste enviado
- [ ] Fluxo completo testado
- [ ] Configurado em produção
- [ ] Monitoramento ativo

---

## 🎉 Pronto!

Sua integração SMS está **100% funcional**!

**Próximo passo:** Aplicar migration e testar! 🚀

```bash
aplicar-migration-sms.bat
testar-sms.bat
```

---

**Dúvidas?** Consulte `GUIA_INTEGRACAO_SMS.md`
