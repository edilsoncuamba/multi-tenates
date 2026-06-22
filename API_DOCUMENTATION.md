# 📡 Documentação da API - Lanchonete Digital

## Base URL
```
http://localhost:3000/api
```

---

## 🔐 Autenticação

### POST /api/auth/login
Login da dona/funcionária. Retorna token JWT.

**Request:**
```json
{
  "email": "admin@lanchonete.mz",
  "senha": "admin123"
}
```

**Response (200):**
```json
{
  "sucesso": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": 1,
    "nome": "Administrador",
    "email": "admin@lanchonete.mz",
    "role": "dona"
  }
}
```

**Erros:**
- `400` - Email/senha não fornecidos
- `401` - Credenciais inválidas
- `403` - Usuário inactivo

**Rate Limit:** 5 tentativas por 15 minutos

---

### POST /api/auth/registar
Registar novo usuário (apenas desenvolvimento).

**Request:**
```json
{
  "nome": "Maria Silva",
  "email": "maria@lanchonete.mz",
  "senha": "senha123",
  "role": "funcionaria"
}
```

**Response (201):**
```json
{
  "sucesso": true,
  "usuario": {
    "id": 2,
    "nome": "Maria Silva",
    "email": "maria@lanchonete.mz",
    "role": "funcionaria"
  }
}
```

**Nota:** Desactivado em produção (`NODE_ENV=production`)

---

## 🍔 Cardápio

### GET /api/cardapio
Lista todos os produtos disponíveis. **Público** (sem autenticação).

**Response (200):**
```json
{
  "produtos": [
    {
      "id": 1,
      "nome": "Hambúrguer Clássico",
      "descricao": "Pão, carne, queijo, alface, tomate",
      "preco": "250.00",
      "categoria": "prato",
      "emoji": "🍔",
      "imagemUrl": null
    }
  ],
  "porCategoria": {
    "prato": [...],
    "bebida": [...],
    "sobremesa": [...]
  },
  "total": 15
}
```

---

### GET /api/cardapio/:id
Busca produto específico.

**Response (200):**
```json
{
  "id": 1,
  "nome": "Hambúrguer Clássico",
  "descricao": "Pão, carne, queijo, alface, tomate",
  "preco": "250.00",
  "categoria": "prato",
  "emoji": "🍔",
  "disponivel": true,
  "ordem": 1,
  "criadoEm": "2026-05-16T10:00:00.000Z"
}
```

**Erros:**
- `404` - Produto não encontrado

---

## 🪑 Mesas

### GET /api/pedidos/mesa/:id/validar
Valida mesa pelo token do QR code. **Público**.

**Query Params:**
- `token` (required) - Token único da mesa

**Exemplo:**
```
GET /api/pedidos/mesa/1/validar?token=abc123xyz
```

**Response (200):**
```json
{
  "valida": true,
  "mesa": {
    "id": 1,
    "numero": 4
  }
}
```

**Erros:**
- `404` - Mesa não encontrada ou token inválido
- `403` - Mesa inactiva

---

## 📋 Pedidos (Cliente)

### POST /api/pedidos
Cria novo pedido. **Público**.

**Request:**
```json
{
  "mesaId": 1,
  "itens": [
    {
      "produtoId": 1,
      "quantidade": 2
    },
    {
      "produtoId": 7,
      "quantidade": 1
    }
  ],
  "formaPagamento": "mpesa",
  "smsOptIn": true,
  "telefoneSms": "+258841234567",
  "observacoes": "Sem cebola"
}
```

**Campos:**
- `mesaId` (required) - ID da mesa
- `itens` (required) - Array de produtos e quantidades
- `formaPagamento` (required) - `mpesa`, `emola` ou `dinheiro`
- `smsOptIn` (optional) - Receber SMS (default: false)
- `telefoneSms` (required se smsOptIn=true) - Formato: +258XXXXXXXXX
- `observacoes` (optional) - Notas adicionais

**Response (201):**
```json
{
  "sucesso": true,
  "pedido": {
    "id": 42,
    "ticketNum": "P-042",
    "totalMt": "550.00",
    "status": "aguardando",
    "mesaNumero": 4
  },
  "mensagem": "Pedido P-042 criado com sucesso!"
}
```

**Erros:**
- `400` - Dados inválidos
- `404` - Mesa ou produto não encontrado
- `500` - Erro ao criar pedido

**Rate Limit:** 10 pedidos por hora por IP

**Notificações:**
- Envia evento Socket.io `novo-pedido` para o painel
- Envia SMS de confirmação (se opt-in activado)

---

### GET /api/pedidos/:ticketNum
Busca pedido pelo número do ticket. **Público**.

**Exemplo:**
```
GET /api/pedidos/P-042
```

**Response (200):**
```json
{
  "ticketNum": "P-042",
  "status": "em_preparo",
  "totalMt": "550.00",
  "mesaNumero": 4,
  "criadoEm": "2026-05-16T14:30:00.000Z",
  "itens": [
    {
      "produto": "Hambúrguer Clássico",
      "quantidade": 2,
      "subtotal": "500.00"
    },
    {
      "produto": "Coca-Cola 500ml",
      "quantidade": 1,
      "subtotal": "50.00"
    }
  ]
}
```

**Erros:**
- `404` - Pedido não encontrado

---

## 👩‍💼 Painel da Dona (Autenticado)

**Todas as rotas abaixo requerem autenticação JWT.**

**Header obrigatório:**
```
Authorization: Bearer <token>
```

---

### GET /api/painel/pedidos
Lista pedidos activos (aguardando, em preparo, pronto).

**Response (200):**
```json
{
  "pedidos": [
    {
      "id": 42,
      "ticketNum": "P-042",
      "status": "aguardando",
      "totalMt": "550.00",
      "formaPagamento": "mpesa",
      "smsOptIn": true,
      "telefoneSms": "+258 84 ***-*567",
      "smsEnviado": false,
      "observacoes": "Sem cebola",
      "criadoEm": "2026-05-16T14:30:00.000Z",
      "mesa": {
        "id": 1,
        "numero": 4
      },
      "itens": [
        {
          "id": 1,
          "quantidade": 2,
          "precoUnit": "250.00",
          "subtotal": "500.00",
          "produto": {
            "id": 1,
            "nome": "Hambúrguer Clássico",
            "emoji": "🍔"
          }
        }
      ]
    }
  ],
  "total": 3
}
```

**Nota:** Números de telefone são mascarados para privacidade.

---

### PATCH /api/painel/pedidos/:id
Actualiza status do pedido.

**Request:**
```json
{
  "status": "em_preparo"
}
```

**Status válidos:**
- `aguardando` - Pedido recebido
- `em_preparo` - Em preparação
- `pronto` - Pronto para buscar
- `entregue` - Entregue ao cliente
- `cancelado` - Cancelado

**Response (200):**
```json
{
  "sucesso": true,
  "pedido": { ... },
  "mensagem": "Pedido actualizado para: em_preparo"
}
```

**Comportamento especial:**
- Ao mudar para `pronto`: envia SMS automaticamente (se opt-in)
- Emite evento Socket.io `pedido-actualizado`

**Erros:**
- `400` - Status inválido
- `404` - Pedido não encontrado
- `401` - Não autenticado

---

### POST /api/painel/pedidos/:id/notificar
Envia SMS manual para o cliente.

**Response (200):**
```json
{
  "sucesso": true,
  "mensagem": "SMS enviado com sucesso"
}
```

**Erros:**
- `400` - Cliente não fez opt-in ou SMS já enviado
- `404` - Pedido não encontrado
- `500` - Erro ao enviar SMS

**Rate Limit:** 3 SMS por minuto

---

### GET /api/painel/historico
Busca histórico de pedidos.

**Query Params (opcionais):**
- `dataInicio` - Data início (ISO 8601)
- `dataFim` - Data fim (ISO 8601)
- `status` - Filtrar por status

**Exemplo:**
```
GET /api/painel/historico?dataInicio=2026-05-16&status=entregue
```

**Response (200):**
```json
{
  "pedidos": [ ... ],
  "total": 45
}
```

---

### GET /api/painel/relatorios/dia
Gera relatório do dia.

**Query Params (opcional):**
- `data` - Data do relatório (default: hoje)

**Exemplo:**
```
GET /api/painel/relatorios/dia?data=2026-05-16
```

**Response (200):**
```json
{
  "data": "2026-05-16",
  "totalPedidos": 45,
  "pedidosEntregues": 42,
  "pedidosCancelados": 3,
  "facturacao": 12500.00,
  "ticketMedio": 297.62,
  "porFormaPagamento": {
    "mpesa": 7500.00,
    "emola": 3000.00,
    "dinheiro": 2000.00
  }
}
```

---

## 🔌 WebSocket (Socket.io)

### Conexão
```javascript
const socket = io('http://localhost:3000');
```

### Eventos do Cliente → Servidor

#### entrar-painel
Cliente entra na sala do painel para receber actualizações.

```javascript
socket.emit('entrar-painel');
```

### Eventos do Servidor → Cliente

#### novo-pedido
Novo pedido foi criado.

```javascript
socket.on('novo-pedido', (pedido) => {
  console.log('Novo pedido:', pedido);
  // Actualizar interface
  // Tocar som de notificação
});
```

**Payload:**
```json
{
  "id": 42,
  "ticketNum": "P-042",
  "status": "aguardando",
  "totalMt": "550.00",
  "mesa": { ... },
  "itens": [ ... ]
}
```

#### pedido-actualizado
Status de pedido foi actualizado.

```javascript
socket.on('pedido-actualizado', (pedido) => {
  console.log('Pedido actualizado:', pedido);
  // Actualizar interface
});
```

---

## 🧪 Testes com cURL

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@lanchonete.mz","senha":"admin123"}'
```

### Buscar Cardápio
```bash
curl http://localhost:3000/api/cardapio
```

### Criar Pedido
```bash
curl -X POST http://localhost:3000/api/pedidos \
  -H "Content-Type: application/json" \
  -d '{
    "mesaId": 1,
    "itens": [{"produtoId": 1, "quantidade": 2}],
    "formaPagamento": "dinheiro",
    "smsOptIn": false
  }'
```

### Listar Pedidos (autenticado)
```bash
curl http://localhost:3000/api/painel/pedidos \
  -H "Authorization: Bearer SEU_TOKEN_AQUI"
```

### Actualizar Status
```bash
curl -X PATCH http://localhost:3000/api/painel/pedidos/1 \
  -H "Authorization: Bearer SEU_TOKEN_AQUI" \
  -H "Content-Type: application/json" \
  -d '{"status":"pronto"}'
```

---

## 📊 Códigos de Status HTTP

| Código | Significado |
|--------|-------------|
| 200 | OK - Sucesso |
| 201 | Created - Recurso criado |
| 400 | Bad Request - Dados inválidos |
| 401 | Unauthorized - Não autenticado |
| 403 | Forbidden - Sem permissão |
| 404 | Not Found - Recurso não encontrado |
| 429 | Too Many Requests - Rate limit excedido |
| 500 | Internal Server Error - Erro do servidor |

---

## 🔒 Segurança

### Rate Limiting

| Endpoint | Limite |
|----------|--------|
| POST /api/auth/login | 5 por 15 min |
| POST /api/pedidos | 10 por hora |
| POST /api/painel/*/notificar | 3 por minuto |

### Headers de Segurança (Helmet.js)
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Strict-Transport-Security (em produção)

### Validações
- Inputs sanitizados
- Telefones validados (formato MZ)
- Status de pedido validados
- Formas de pagamento validadas

---

## 📝 Notas Importantes

1. **Tokens JWT:** Expiram em 8 horas (configurável)
2. **SMS:** Apenas enviados se cliente fez opt-in
3. **Telefones:** Mascarados após uso para privacidade
4. **WebSocket:** Actualização em tempo real para o painel
5. **CORS:** Configurado para aceitar requisições do frontend

---

## 🚀 Colecção Postman

Importa esta colecção para testar a API:

```json
{
  "info": {
    "name": "Lanchonete Digital API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Login",
          "request": {
            "method": "POST",
            "header": [],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"email\": \"admin@lanchonete.mz\",\n  \"senha\": \"admin123\"\n}",
              "options": {
                "raw": {
                  "language": "json"
                }
              }
            },
            "url": {
              "raw": "{{baseUrl}}/auth/login",
              "host": ["{{baseUrl}}"],
              "path": ["auth", "login"]
            }
          }
        }
      ]
    }
  ],
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:3000/api"
    },
    {
      "key": "token",
      "value": ""
    }
  ]
}
```

---

**Documentação gerada em:** 16 de Maio de 2026  
**Versão da API:** 1.0.0


---

## 📱 SMS (Autenticado)

**Todas as rotas SMS requerem autenticação JWT.**

**Header obrigatório:**
```
Authorization: Bearer <token>
```

---

### GET /api/sms/status
Verifica se o serviço SMS está configurado e ativo.

**Response (200):**
```json
{
  "configurado": true,
  "servico": "MozeSMS",
  "mensagem": "Serviço SMS ativo e configurado"
}
```

**Sem autenticação:** Retorna apenas status básico.

---

### GET /api/sms/saldo
Consulta saldo da conta MozeSMS.

**Response (200):**
```json
{
  "sucesso": true,
  "saldo": {
    "balance": 45.50,
    "currency": "MZN",
    "sms_credits": 33,
    "unit_price_mzn": 1.35,
    "estimated_sms_remaining": 33,
    "plan": {
      "name": "Business",
      "price_per_sms": 1.20,
      "discount_percentage": 11.1
    }
  }
}
```

**Erros:**
- `400` - Erro ao consultar saldo
- `401` - Não autenticado

**Uso:** Consulte diariamente para monitorar créditos.

---

### POST /api/sms/enviar
Envia SMS manual (para testes ou notificações especiais).

**Request:**
```json
{
  "telefone": "841234567",
  "mensagem": "Teste de SMS da Lanchonete"
}
```

**Formatos de telefone aceitos:**
- `841234567` (local)
- `258841234567` (com código do país)
- `+258841234567` (internacional)
- `84 123 4567` (com espaços)

**Response (200):**
```json
{
  "sucesso": true,
  "mensagem": "SMS enviado com sucesso",
  "dados": {
    "messageId": "MTIzfDE3MDAwMDAwMDB8Nw==",
    "custo": 1.35,
    "segmentos": 1
  }
}
```

**Erros:**
- `400` - Telefone ou mensagem ausente/inválido
- `401` - Não autenticado
- `402` - Créditos insuficientes
- `429` - Rate limit excedido

**Rate Limit:** 10 SMS por minuto

**Nota:** Mensagens com mais de 160 caracteres (GSM-7) ou 70 caracteres (Unicode) são divididas em múltiplos segmentos.

---

### GET /api/sms/estado/:messageId
Consulta estado de entrega de um SMS específico.

**Exemplo:**
```
GET /api/sms/estado/MTIzfDE3MDAwMDAwMDB8Nw==
```

**Response (200):**
```json
{
  "sucesso": true,
  "estado": {
    "id": "MTIzfDE3MDAwMDAwMDB8Nw==",
    "phone": "258841234567",
    "message": "Olá, a sua encomenda foi enviada.",
    "status": "entregue",
    "parts": 1,
    "cost": 1.35,
    "created_at": "2025-01-15 10:30:00",
    "sent_at": "2025-01-15 10:30:01"
  }
}
```

**Estados possíveis:**
- `queued` - Na fila de envio
- `sent` - Enviada para a operadora
- `delivered` - Entregue ao destinatário ✅
- `failed` - Falhou no envio ❌
- `expired` - Expirou sem entrega

**Erros:**
- `400` - Erro ao consultar estado
- `404` - Mensagem não encontrada

---

### GET /api/sms/historico
Lista histórico de SMS enviados (últimos 100).

**Response (200):**
```json
{
  "sucesso": true,
  "total": 42,
  "logs": [
    {
      "id": 123,
      "pedidoId": 42,
      "telefone": "+258841234567",
      "mensagem": "Lanchonete da Fatima: O seu pedido #P-042 esta PRONTO!",
      "status": "enviado",
      "messageId": "MTIzfDE3MDAwMDAwMDB8Nw==",
      "custo": "1.35",
      "segmentos": 1,
      "enviadoEm": "2026-05-16T14:35:00.000Z"
    }
  ]
}
```

**Filtros (query params):**
- `limite` - Número de resultados (default: 100, max: 500)
- `status` - Filtrar por status: `enviado`, `falhou`, `mock`
- `pedidoId` - Filtrar por pedido específico

**Exemplo:**
```
GET /api/sms/historico?limite=50&status=enviado
```

---

## 📱 Notificações SMS Automáticas

O sistema envia SMS automaticamente nos seguintes eventos:

### 1. Pedido Recebido (Opcional)
**Trigger:** Cliente cria pedido com `smsOptIn: true`

**Mensagem:**
```
Lanchonete da Fatima: Pedido #P-042 recebido! Estamos a preparar. Avisamos quando estiver pronto.
```

**Comprimento:** 107 caracteres (1 segmento GSM-7)  
**Custo:** ~1.35 MZN

---

### 2. Pedido em Preparo (Opcional)
**Trigger:** Status muda para `em_preparo`

**Mensagem:**
```
Lanchonete da Fatima: Seu pedido #P-042 esta sendo preparado. Em breve estara pronto!
```

**Comprimento:** 91 caracteres (1 segmento GSM-7)  
**Custo:** ~1.35 MZN

---

### 3. Pedido Pronto ⭐ (Principal)
**Trigger:** Status muda para `pronto`

**Mensagem:**
```
Lanchonete da Fatima: O seu pedido #P-042 esta PRONTO! Venha buscar na caixa. Obrigada!
```

**Comprimento:** 95 caracteres (1 segmento GSM-7)  
**Custo:** ~1.35 MZN

**Comportamento:**
- Envia apenas uma vez (flag `smsEnviado` previne duplicatas)
- Registra timestamp em `smsEnviadoEm`
- Registra log completo na tabela `log_sms`

---

### 4. Pedido Cancelado
**Trigger:** Status muda para `cancelado`

**Mensagem:**
```
Lanchonete da Fatima: Pedido #P-042 foi cancelado. Entre em contacto para mais informacoes.
```

**Comprimento:** 99 caracteres (1 segmento GSM-7)  
**Custo:** ~1.35 MZN

---

## 💰 Custos e Segmentos SMS

### Codificação de Caracteres

| Codificação | 1º Segmento | Segmentos seguintes | Quando usar |
|-------------|-------------|---------------------|-------------|
| **GSM-7** | 160 chars | 153 chars | Texto simples sem acentos especiais |
| **Unicode** | 70 chars | 67 chars | Texto com ã, õ, â, ê, ô ou emojis |

### Caracteres que forçam Unicode
⚠️ **Evite estes caracteres para economizar:**
- Acentos: `ã`, `õ`, `â`, `ê`, `ô`, `Ã`, `Õ`, `Â`, `Ê`, `Ô`
- Emojis: 😊, 🍔, 📱, etc.
- Caracteres especiais: €, ™, ©, etc.

### Cálculo de Custo

**Exemplo 1 - Mensagem curta (GSM-7):**
```
Mensagem: "Seu pedido esta pronto!" (24 chars)
Segmentos: 1
Custo: 1.35 MZN
```

**Exemplo 2 - Mensagem longa (GSM-7):**
```
Mensagem: 200 caracteres sem acentos especiais
Segmentos: 2 (160 + 40)
Custo: 2.70 MZN
```

**Exemplo 3 - Mensagem com emoji (Unicode):**
```
Mensagem: "Seu pedido está pronto! 😊" (28 chars)
Segmentos: 1 (mas Unicode = 70 chars max)
Custo: 1.35 MZN
```

**Exemplo 4 - Mensagem longa com acentos (Unicode):**
```
Mensagem: 100 caracteres com ã, õ, etc.
Segmentos: 2 (70 + 30)
Custo: 2.70 MZN
```

---

## 🧪 Testes SMS com cURL

### 1. Verificar Status
```bash
curl http://localhost:3000/api/sms/status \
  -H "Authorization: Bearer SEU_TOKEN"
```

### 2. Consultar Saldo
```bash
curl http://localhost:3000/api/sms/saldo \
  -H "Authorization: Bearer SEU_TOKEN"
```

### 3. Enviar SMS de Teste
```bash
curl -X POST http://localhost:3000/api/sms/enviar \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "telefone": "841234567",
    "mensagem": "Teste de SMS da Lanchonete"
  }'
```

### 4. Consultar Estado de Entrega
```bash
curl http://localhost:3000/api/sms/estado/MTIzfDE3MDAwMDAwMDB8Nw== \
  -H "Authorization: Bearer SEU_TOKEN"
```

### 5. Ver Histórico
```bash
curl http://localhost:3000/api/sms/historico \
  -H "Authorization: Bearer SEU_TOKEN"
```

### 6. Testar Fluxo Completo
```bash
# 1. Criar pedido com SMS
curl -X POST http://localhost:3000/api/pedidos \
  -H "Content-Type: application/json" \
  -d '{
    "mesaId": 1,
    "itens": [{"produtoId": 1, "quantidade": 2}],
    "formaPagamento": "dinheiro",
    "smsOptIn": true,
    "telefoneSms": "841234567"
  }'

# 2. Marcar como pronto (envia SMS automaticamente)
curl -X PATCH http://localhost:3000/api/painel/pedidos/42 \
  -H "Authorization: Bearer SEU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"pronto"}'

# 3. Verificar histórico
curl http://localhost:3000/api/sms/historico \
  -H "Authorization: Bearer SEU_TOKEN"
```

---

## 🔐 Segurança SMS

### ✅ Boas Práticas Implementadas

1. **Credenciais no servidor** - Nunca expostas no frontend
2. **Autenticação obrigatória** - Todas as rotas SMS requerem token JWT
3. **Validação de telefone** - Formato internacional obrigatório
4. **Logs de auditoria** - Todos os SMS registrados com timestamp
5. **Rate limiting** - Proteção contra abuso (10 SMS/min)
6. **Opt-in obrigatório** - Cliente deve autorizar explicitamente
7. **Prevenção de duplicatas** - Flag `smsEnviado` evita reenvios
8. **Mascaramento de dados** - Telefones mascarados nas respostas da API

### ⚠️ Nunca Faça

- ❌ Expor API Key/Secret no frontend
- ❌ Enviar SMS sem opt-in do cliente
- ❌ Armazenar credenciais em repositórios públicos
- ❌ Fazer requisições diretas do frontend para MozeSMS
- ❌ Ignorar rate limits
- ❌ Enviar SMS com dados sensíveis (senhas, tokens, etc.)

---

## 📊 Monitoramento SMS

### Métricas Importantes

1. **Saldo disponível** - Consulte diariamente
2. **Taxa de entrega** - % de SMS entregues vs enviados
3. **Custo médio por SMS** - Monitore segmentação
4. **Volume diário** - Quantos SMS por dia
5. **Falhas** - Investigue SMS que falharam

### Consultas SQL Úteis

**SMS enviados hoje:**
```sql
SELECT COUNT(*), SUM(custo), SUM(segmentos)
FROM log_sms
WHERE DATE(enviado_em) = CURRENT_DATE
  AND status = 'enviado';
```

**Taxa de entrega:**
```sql
SELECT 
  status,
  COUNT(*) as total,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentual
FROM log_sms
WHERE DATE(enviado_em) = CURRENT_DATE
GROUP BY status;
```

**Custo por pedido:**
```sql
SELECT 
  p.ticket_num,
  p.total_mt,
  COALESCE(SUM(l.custo), 0) as custo_sms,
  ROUND(COALESCE(SUM(l.custo), 0) * 100.0 / p.total_mt, 2) as percentual_custo
FROM pedidos p
LEFT JOIN log_sms l ON l.pedido_id = p.id
WHERE DATE(p.criado_em) = CURRENT_DATE
GROUP BY p.id, p.ticket_num, p.total_mt
ORDER BY p.criado_em DESC;
```

---

## 🚨 Troubleshooting SMS

### Problema: SMS não está sendo enviado

**1. Verificar configuração:**
```bash
curl http://localhost:3000/api/sms/status
```

**2. Verificar saldo:**
```bash
curl http://localhost:3000/api/sms/saldo \
  -H "Authorization: Bearer TOKEN"
```

**3. Verificar logs do servidor:**
```bash
# Procure por mensagens como:
# ✅ MozeSMS configurado
# 📤 Enviando SMS para...
# ❌ Erro ao enviar SMS
```

**4. Verificar logs no banco:**
```sql
SELECT * FROM log_sms 
WHERE status = 'falhou'
ORDER BY enviado_em DESC
LIMIT 10;
```

### Problema: Erro 401 (Unauthorized)

**Causa:** Credenciais MozeSMS inválidas ou expiradas

**Solução:**
1. Acesse https://my.mozesms.com
2. Navegue para "Gestão de APIs"
3. Regenere as credenciais
4. Atualize o arquivo `.env`
5. Reinicie o servidor

### Problema: Erro 402 (Créditos insuficientes)

**Causa:** Saldo da conta MozeSMS esgotado

**Solução:**
1. Acesse https://my.mozesms.com
2. Recarregue o saldo
3. Verifique: `GET /api/sms/saldo`

### Problema: SMS em modo MOCK

**Causa:** Credenciais não configuradas

**Solução:**
1. Verifique o arquivo `backend/.env`
2. Certifique-se que as variáveis estão definidas:
   ```env
   MOZESMS_API_KEY=mk_...
   MOZESMS_API_SECRET=sk_...
   ```
3. Reinicie o servidor

### Problema: Formato de telefone inválido

**Causa:** Número não está no formato correto

**Solução:** Use um destes formatos:
- `841234567` (local - será convertido para +258841234567)
- `258841234567` (com código)
- `+258841234567` (internacional)

---

**Documentação SMS atualizada em:** 18 de Maio de 2026  
**Versão da API:** 1.0.0  
**Serviço SMS:** MozeSMS API v1.0
