# 📱 Guia de Integração SMS - MozeSMS

## ✅ Implementação Completa

A integração com o serviço **MozeSMS** foi implementada com sucesso no sistema de pedidos da Lanchonete Digital.

---

## 🔑 Credenciais Configuradas

As credenciais já estão configuradas no arquivo `backend/.env`:

```env
MOZESMS_API_KEY=mk_12cc072e7df6de14961e40b75c7fe7dc
MOZESMS_API_SECRET=sk_59d3d74bd8118423903c221f2a9d88885fa7910b3eba630f1791be41ffcb772a
MOZESMS_SENDER_ID=LanchFatima
MOZESMS_BASE_URL=https://api.mozesms.com
```

⚠️ **IMPORTANTE**: Estas credenciais são sensíveis. Nunca as exponha em código client-side ou repositórios públicos.

---

## 📂 Arquivos Criados/Modificados

### ✅ Novos Arquivos

1. **`backend/src/services/sms.js`** - Serviço completo de SMS
   - Envio de SMS simples e em massa
   - Consulta de saldo e estado de entrega
   - Notificações automáticas de pedidos
   - Modo MOCK para desenvolvimento

2. **`backend/src/routes/sms.js`** - API REST para gerenciar SMS
   - `GET /api/sms/status` - Status do serviço
   - `GET /api/sms/saldo` - Consultar saldo
   - `POST /api/sms/enviar` - Enviar SMS manual
   - `GET /api/sms/estado/:messageId` - Estado de entrega
   - `GET /api/sms/historico` - Histórico de SMS

### ✅ Arquivos Modificados

1. **`backend/.env`** - Credenciais MozeSMS adicionadas
2. **`backend/src/services/pedido.js`** - Notificações SMS integradas
3. **`backend/src/server.js`** - Rota SMS registrada
4. **`backend/prisma/schema.prisma`** - Campos de tracking adicionados

---

## 🔄 Fluxo de Notificações Automáticas

### 1️⃣ Pedido Recebido (Opcional)
```
Cliente faz pedido → Sistema envia SMS de confirmação
```
**Mensagem**: "Lanchonete da Fatima: Pedido #123 recebido! Estamos a preparar. Avisamos quando estiver pronto."

### 2️⃣ Pedido em Preparo (Opcional)
```
Funcionária marca "Em Preparo" → Sistema envia SMS
```
**Mensagem**: "Lanchonete da Fatima: Seu pedido #123 esta sendo preparado. Em breve estara pronto!"

### 3️⃣ Pedido Pronto ⭐ (Principal)
```
Funcionária marca "Pronto" → Sistema envia SMS
```
**Mensagem**: "Lanchonete da Fatima: O seu pedido #123 esta PRONTO! Venha buscar na caixa. Obrigada!"

### 4️⃣ Pedido Cancelado
```
Funcionária cancela pedido → Sistema envia SMS
```
**Mensagem**: "Lanchonete da Fatima: Pedido #123 foi cancelado. Entre em contacto para mais informacoes."

---

## 🎯 Funcionalidades Implementadas

### ✅ Serviço SMS (`backend/src/services/sms.js`)

#### Funções Básicas
- `enviarSms(telefone, mensagem, pedidoId)` - Envia SMS individual
- `enviarSmsBulk(mensagens)` - Envia até 1.000 SMS de uma vez
- `consultarEstadoSms(messageId)` - Verifica entrega
- `consultarSaldo()` - Consulta créditos disponíveis
- `formatarTelefone(telefone)` - Formata para +258XXXXXXXXX

#### Notificações de Pedidos
- `notificarPedidoRecebido(pedido)` - Confirmação de recebimento
- `notificarPedidoEmPreparo(pedido)` - Pedido em preparo
- `notificarPedidoPronto(pedido)` - **Pedido pronto para retirada**
- `notificarPedidoCancelado(pedido, motivo)` - Cancelamento

### ✅ API REST (`backend/src/routes/sms.js`)

Todas as rotas requerem autenticação (token JWT).

#### Endpoints Disponíveis

**1. Status do Serviço**
```http
GET /api/sms/status
```
Retorna se o SMS está configurado e ativo.

**2. Consultar Saldo**
```http
GET /api/sms/saldo
Authorization: Bearer {token}
```
Resposta:
```json
{
  "sucesso": true,
  "saldo": {
    "balance": 45.50,
    "currency": "MZN",
    "sms_credits": 33,
    "unit_price_mzn": 1.35
  }
}
```

**3. Enviar SMS Manual**
```http
POST /api/sms/enviar
Authorization: Bearer {token}
Content-Type: application/json

{
  "telefone": "841234567",
  "mensagem": "Teste de SMS"
}
```

**4. Consultar Estado de Entrega**
```http
GET /api/sms/estado/{messageId}
Authorization: Bearer {token}
```

**5. Histórico de SMS**
```http
GET /api/sms/historico
Authorization: Bearer {token}
```
Retorna os últimos 100 SMS enviados.

---

## 🗄️ Banco de Dados

### Campos Adicionados

#### Tabela `pedidos`
```sql
sms_enviado_em TIMESTAMP -- Data/hora do envio do SMS
```

#### Tabela `log_sms`
```sql
message_id VARCHAR(100)  -- ID do MozeSMS para tracking
custo DECIMAL(10,2)      -- Custo em MZN
segmentos INTEGER        -- Número de segmentos SMS
```

### Aplicar Mudanças no Banco

Execute manualmente no PostgreSQL (Render):

```sql
-- Adicionar campo sms_enviado_em
ALTER TABLE pedidos ADD COLUMN sms_enviado_em TIMESTAMP;

-- Adicionar campos de tracking no log_sms
ALTER TABLE log_sms 
ADD COLUMN message_id VARCHAR(100),
ADD COLUMN custo DECIMAL(10,2),
ADD COLUMN segmentos INTEGER;

-- Criar índice para busca rápida
CREATE INDEX log_sms_message_id_idx ON log_sms(message_id);
```

Ou use o Prisma:
```bash
cd backend
npx prisma db push
```

---

## 🧪 Como Testar

### 1. Verificar Status do Serviço

```bash
# Fazer login primeiro
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"dona@lanchonete.com","senha":"senha123"}'

# Copiar o token e verificar status
curl http://localhost:3000/api/sms/status \
  -H "Authorization: Bearer {SEU_TOKEN}"
```

### 2. Consultar Saldo

```bash
curl http://localhost:3000/api/sms/saldo \
  -H "Authorization: Bearer {SEU_TOKEN}"
```

### 3. Enviar SMS de Teste

```bash
curl -X POST http://localhost:3000/api/sms/enviar \
  -H "Authorization: Bearer {SEU_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "telefone": "841234567",
    "mensagem": "Teste de SMS da Lanchonete"
  }'
```

### 4. Testar Fluxo Completo de Pedido

1. Criar pedido com SMS opt-in:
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

2. Atualizar status para "pronto":
```bash
curl -X PATCH http://localhost:3000/api/painel/pedidos/{pedidoId}/status \
  -H "Authorization: Bearer {SEU_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"status": "pronto"}'
```

3. Verificar se SMS foi enviado no histórico:
```bash
curl http://localhost:3000/api/sms/historico \
  -H "Authorization: Bearer {SEU_TOKEN}"
```

---

## 💰 Custos e Limites

### Codificação de Caracteres

| Codificação | Caracteres/SMS | Quando usar |
|-------------|----------------|-------------|
| **GSM-7** | 160 chars | Texto simples sem acentos especiais |
| **Unicode** | 70 chars | Texto com ã, õ, â, ê, ô ou emojis |

⚠️ **Atenção**: Caracteres como `ã`, `õ`, `â`, `ê`, `ô` forçam Unicode e reduzem o limite para 70 caracteres.

### Mensagens Atuais

Todas as mensagens foram otimizadas para **GSM-7** (sem acentos especiais):

- ✅ "Lanchonete da Fatima" (sem acento no 'á')
- ✅ "esta" em vez de "está"
- ✅ "Obrigada" sem ponto de exclamação duplo

### Rate Limits

- **100 requisições/minuto** por conta
- **1.000 SMS/minuto** em envio bulk
- **10.000 destinatários** máximo por envio bulk

---

## 🔧 Modo MOCK (Desenvolvimento)

Se as credenciais não estiverem configuradas, o sistema opera em **modo MOCK**:

- ✅ Não envia SMS reais
- ✅ Registra logs no console
- ✅ Salva registros no banco de dados
- ✅ Permite testar o fluxo sem gastar créditos

Para ativar modo MOCK, remova ou comente as variáveis no `.env`:
```env
# MOZESMS_API_KEY=
# MOZESMS_API_SECRET=
```

---

## 📊 Monitoramento

### Logs no Console

O sistema registra todas as operações:
```
✅ MozeSMS configurado - Sender ID: LanchFatima
📤 Enviando SMS para +258841234567...
✅ SMS enviado com sucesso
```

### Logs no Banco de Dados

Todos os SMS são registrados na tabela `log_sms`:
```sql
SELECT * FROM log_sms 
ORDER BY enviado_em DESC 
LIMIT 10;
```

### Consultar via API

```bash
curl http://localhost:3000/api/sms/historico \
  -H "Authorization: Bearer {SEU_TOKEN}"
```

---

## 🚀 Deploy em Produção

### 1. Configurar Variáveis de Ambiente no Render

No painel do Render, adicione:
```
MOZESMS_API_KEY=mk_12cc072e7df6de14961e40b75c7fe7dc
MOZESMS_API_SECRET=sk_59d3d74bd8118423903c221f2a9d88885fa7910b3eba630f1791be41ffcb772a
MOZESMS_SENDER_ID=LanchFatima
MOZESMS_BASE_URL=https://api.mozesms.com
```

### 2. Aplicar Migrations

```bash
npx prisma migrate deploy
```

### 3. Testar em Produção

Use a URL do Render:
```bash
curl https://sua-api.onrender.com/api/sms/status
```

---

## 🛡️ Segurança

### ✅ Boas Práticas Implementadas

1. **Credenciais no servidor** - Nunca expostas no frontend
2. **Autenticação obrigatória** - Todas as rotas SMS requerem token
3. **Validação de telefone** - Formato internacional obrigatório
4. **Logs de auditoria** - Todos os SMS registrados
5. **Rate limiting** - Proteção contra abuso
6. **Opt-in obrigatório** - Cliente deve autorizar SMS

### ⚠️ Nunca Faça

- ❌ Expor API Key/Secret no frontend
- ❌ Enviar SMS sem opt-in do cliente
- ❌ Armazenar credenciais em repositórios públicos
- ❌ Fazer requisições diretas do frontend para MozeSMS

---

## 📞 Suporte

### Documentação MozeSMS
- Portal: https://my.mozesms.com
- API Docs: https://api.mozesms.com/docs

### Problemas Comuns

**1. SMS não está sendo enviado**
- Verifique se as credenciais estão corretas
- Consulte o saldo: `GET /api/sms/saldo`
- Verifique logs no console

**2. Erro 401 (Unauthorized)**
- Credenciais inválidas ou expiradas
- Regenere as chaves em my.mozesms.com

**3. Erro 402 (Créditos insuficientes)**
- Recarregue o saldo da conta
- Consulte: `GET /api/sms/saldo`

**4. Formato de telefone inválido**
- Use formato internacional: +258841234567
- Ou formato local: 841234567 (será convertido)

---

## ✅ Checklist de Implementação

- [x] Serviço SMS criado (`backend/src/services/sms.js`)
- [x] Rotas API criadas (`backend/src/routes/sms.js`)
- [x] Integração com pedidos (`backend/src/services/pedido.js`)
- [x] Credenciais configuradas (`backend/.env`)
- [x] Schema atualizado (`backend/prisma/schema.prisma`)
- [x] Servidor atualizado (`backend/src/server.js`)
- [ ] Migrations aplicadas no banco de dados
- [ ] Testes realizados
- [ ] Deploy em produção

---

## 🎉 Próximos Passos

1. **Aplicar migrations no banco de dados**
   ```bash
   cd backend
   npx prisma db push
   ```

2. **Testar localmente**
   - Iniciar servidor: `npm run dev`
   - Fazer pedido de teste com SMS opt-in
   - Verificar recebimento do SMS

3. **Configurar em produção**
   - Adicionar variáveis no Render
   - Aplicar migrations
   - Testar com número real

4. **Monitorar uso**
   - Consultar saldo regularmente
   - Revisar histórico de SMS
   - Ajustar mensagens se necessário

---

## 📝 Notas Finais

- Todas as mensagens foram otimizadas para **GSM-7** (160 chars)
- Sistema funciona em **modo MOCK** sem credenciais
- **Opt-in obrigatório** - cliente deve autorizar
- **Logs completos** para auditoria e troubleshooting
- **API REST** para gerenciamento manual de SMS

**Implementação concluída com sucesso! 🎉**
